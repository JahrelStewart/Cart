(function () {
    function escapeHtml(value) {
        return String(value)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#039;");
    }

    function renderItem(store, item) {
        const quantity = Math.max(Number(item.quantity || 1), 1);
        const price = Number(item.price || 0);

        return `
            <div class="item" data-key="${escapeHtml(item.key)}">
                <div class="column">
                    <div class="delete-btn">
                        <button class="delete-image" type="button" aria-label="Remove ${escapeHtml(item.name)}" style="background-image: url(${store.assetUrl("images/other/cross.png")})"></button>
                    </div>
                </div>
                <div class="column">
                    <div style="background-image:url('${store.assetUrl(item.image)}')"></div>
                </div>
                <div class="column">
                    <a href="${escapeHtml(item.link)}">${escapeHtml(item.name)}</a>
                </div>
                <div class="column">
                    <button type="button" class="plusMinus" aria-label="Decrease quantity">-</button>
                    <input class="input-quantity" type="number" min="1" value="${quantity}" aria-label="Quantity for ${escapeHtml(item.name)}">
                    <button type="button" class="plusMinus" aria-label="Increase quantity">+</button>
                </div>
                <div class="column" data-value="${price}">$${(price * quantity).toFixed(2)}</div>
            </div>
        `;
    }

    function updateSummary() {
        const itemRows = document.querySelectorAll(".itemList .item");
        const summaryPrice = document.querySelector(".summary .totalPrice .price:nth-child(1)");
        const summaryNumber = document.querySelector(".summary .totalPrice .price:nth-child(2)");

        let totalPrice = 0;
        let amountOfItems = 0;

        itemRows.forEach((row) => {
            const quantity = Math.max(Number(row.querySelector(".input-quantity").value || 1), 1);
            const unitPrice = Number(row.querySelector(".column:nth-child(5)").dataset.value || 0);
            totalPrice += unitPrice * quantity;
            amountOfItems += quantity;
        });

        const taxedTotal = totalPrice + (0.05 * totalPrice) + (0.0998 * totalPrice);
        summaryNumber.childNodes[1].nodeValue = ` ${amountOfItems}`;
        summaryPrice.childNodes[1].nodeValue = ` $${taxedTotal.toFixed(2)}`;
    }

    function renderCart(store) {
        const itemList = document.querySelector(".itemList");
        const cart = store.getCart();

        if (!cart.length) {
            itemList.innerHTML = '<div class="empty-cart">Your cart is empty.</div>';
            updateSummary();
            return;
        }

        itemList.innerHTML = cart.map((item) => renderItem(store, item)).join("");
        updateSummary();
    }

    function updateRowQuantity(store, row, quantity) {
        const normalizedQuantity = Math.max(Number(quantity || 1), 1);
        const input = row.querySelector(".input-quantity");
        const priceCell = row.querySelector(".column:nth-child(5)");
        const unitPrice = Number(priceCell.dataset.value || 0);

        input.value = normalizedQuantity;
        priceCell.innerHTML = `$${(unitPrice * normalizedQuantity).toFixed(2)}`;
        store.updateCartQuantity(row.dataset.key, normalizedQuantity);
        updateSummary();
    }

    document.addEventListener("DOMContentLoaded", () => {
        const store = window.GroceryStore;
        const itemList = document.querySelector(".itemList");
        const checkout = document.querySelector(".checkout-button");
        if (!store || !itemList) return;

        renderCart(store);

        itemList.addEventListener("click", (event) => {
            const row = event.target.closest(".item");
            if (!row) return;

            if (event.target.matches(".delete-image")) {
                store.removeCartItem(row.dataset.key);
                renderCart(store);
                return;
            }

            if (event.target.matches(".plusMinus:first-child")) {
                const input = row.querySelector(".input-quantity");
                updateRowQuantity(store, row, Number(input.value) - 1);
            }

            if (event.target.matches(".plusMinus:last-child")) {
                const input = row.querySelector(".input-quantity");
                updateRowQuantity(store, row, Number(input.value) + 1);
            }
        });

        itemList.addEventListener("input", (event) => {
            if (!event.target.matches(".input-quantity")) return;
            const row = event.target.closest(".item");
            updateRowQuantity(store, row, event.target.value);
        });

        checkout.addEventListener("click", async () => {
            const order = await store.createOrderFromCart();
            if (!order) {
                alert("Your cart is empty.");
                return;
            }

            renderCart(store);
            alert(`Order ${order.orderID} was created.`);
        });
    });
})();
