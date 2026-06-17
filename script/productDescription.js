(function () {
    function escapeHtml(value) {
        return String(value)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#039;");
    }

    function renderProduct(store, product, description) {
        const aisle = store.aisleMeta[product.aisle] || { label: "GROCERY" };
        return `
            <div class="middle">
                <div class="directory">
                    <div class="message">${escapeHtml(product.name)}</div>
                    <div class="innerAisle">${escapeHtml(aisle.label)}</div>
                </div>
                <div class="product_and_description">
                    <div class="box picture-container">
                        <div class="picture" data-image="${escapeHtml(product.image)}" style="background-image: url('${store.assetUrl(product.image)}')"></div>
                    </div>
                    <div class="box description">
                        <div class="align">
                            <div class="descriptionRow" data-value="${escapeHtml(product.weight)}" data-measure="g"><span>WEIGHT</span> ${escapeHtml(product.weight)}g</div>
                            <div class="descriptionRow" data-value="${escapeHtml(product.price)}"><span>PRICE</span> $${escapeHtml(product.price)}</div>
                            <div class="descriptionRow">
                                <button type="button" class="plusMinus" aria-label="Decrease quantity">-</button>
                                <input class="input-quantity" type="number" min="1" value="1" aria-label="Quantity">
                                <button type="button" class="plusMinus" aria-label="Increase quantity">+</button>
                            </div>
                            <button class="descriptionRow" type="button">Add to Cart</button>
                            <button class="descriptionRow" type="button" id="moreDescription">Product details</button>
                        </div>
                        <div class="smallCarousel">
                            <button class="goBack" type="button" aria-label="Back to product controls" style="background-image: url(${store.assetUrl("icons/right-arrow.svg")})"></button>
                            <div class="detail">${escapeHtml(description || "An excellent source of nutrition packed with flavour!")}</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function productIdFromUrl() {
        const params = new URLSearchParams(window.location.search);
        return params.get("id");
    }

    function bindProductControls(store, product) {
        const smallCarousel = document.querySelector(".smallCarousel");
        const moreDescription = document.querySelector("#moreDescription");
        const goBack = document.querySelector(".smallCarousel .goBack");
        const inputQuantity = document.querySelector(".descriptionRow:nth-child(3) .input-quantity");
        const weight = document.querySelector(".descriptionRow:nth-child(1)");
        const price = document.querySelector(".descriptionRow:nth-child(2)");
        const minus = document.querySelector(".descriptionRow:nth-child(3) .plusMinus:nth-child(1)");
        const plus = document.querySelector(".descriptionRow:nth-child(3) .plusMinus:last-child");
        const addCart = document.querySelector(".descriptionRow:nth-child(4)");

        if (!inputQuantity || !weight || !price || !minus || !plus || !addCart) return;

        inputQuantity.value = store.getQuantity(product.id);

        function quantityValue() {
            return Math.max(Number(inputQuantity.value || 1), 1);
        }

        function updateQuantity() {
            const quantity = quantityValue();
            inputQuantity.value = quantity;
            price.childNodes[1].nodeValue = ` $${(Number(price.dataset.value) * quantity).toFixed(2)}`;
            weight.childNodes[1].nodeValue = ` ${Number(weight.dataset.value) * quantity}${weight.dataset.measure}`;
            store.setQuantity(product.id, quantity);
        }

        inputQuantity.addEventListener("input", updateQuantity);
        minus.addEventListener("click", () => {
            inputQuantity.value = Math.max(quantityValue() - 1, 1);
            updateQuantity();
        });
        plus.addEventListener("click", () => {
            inputQuantity.value = Math.max(quantityValue() + 1, 1);
            updateQuantity();
        });

        moreDescription.addEventListener("click", () => {
            smallCarousel.style.marginLeft = "0px";
        });

        goBack.addEventListener("click", () => {
            smallCarousel.style.marginLeft = "800px";
        });

        addCart.addEventListener("click", () => {
            store.addCartItem({
                key: product.id,
                name: product.name,
                image: product.image,
                link: store.productUrl(product),
                quantity: quantityValue(),
                price: product.price,
            });

            addCart.innerHTML = "Item Added";
            addCart.disabled = true;

            setTimeout(() => {
                addCart.disabled = false;
                addCart.innerHTML = "Add to Cart";
            }, 1000);
        });

        updateQuantity();
    }

    document.addEventListener("DOMContentLoaded", async () => {
        const store = window.GroceryStore;
        const shell = document.querySelector("[data-product-shell]");
        if (!store || !shell) return;

        const id = productIdFromUrl();
        const products = await store.getProducts();
        const product = products.find((item) => item.id === String(id));

        if (!product) {
            shell.innerHTML = `
                <div class="middle">
                    <div class="directory">
                        <div class="message">Product not found</div>
                        <div class="innerAisle">GROCERY</div>
                    </div>
                </div>
            `;
            return;
        }

        const descriptions = await store.getProductDescriptions();
        document.title = product.name;
        shell.innerHTML = renderProduct(store, product, descriptions[product.id]);
        bindProductControls(store, product);
    });
})();
