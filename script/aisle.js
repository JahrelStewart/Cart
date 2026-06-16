(function () {
    function escapeHtml(value) {
        return String(value)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#039;");
    }

    function renderProduct(store, product) {
        return `
            <a href="${store.productUrl(product)}">
                <div class="item">
                    <div class="image" style="background-image: url('${store.assetUrl(product.image)}')"></div>
                    <h1>${escapeHtml(product.name)}</h1>
                    <h2>${escapeHtml(product.weight)}g</h2>
                </div>
            </a>
        `;
    }

    document.addEventListener("DOMContentLoaded", async () => {
        const store = window.GroceryStore;
        const productList = document.querySelector("[data-product-list]");
        const aisle = document.body.dataset.aisle;
        if (!store || !productList || !aisle) return;

        try {
            const products = (await store.getProducts()).filter((product) => product.aisle === aisle);
            productList.innerHTML = products.length
                ? products.map((product) => renderProduct(store, product)).join("")
                : '<div class="item loading-item"><h1>No products yet</h1></div>';
        } catch (error) {
            productList.innerHTML = '<div class="item loading-item"><h1>Unable to load products</h1></div>';
            console.error(error);
        }
    });
})();
