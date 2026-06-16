(function () {
    const scriptUrl = document.currentScript ? document.currentScript.src : window.location.href;
    const siteRoot = new URL("../", scriptUrl);

    const keys = {
        cart: "grocery.cart",
        quantities: "grocery.quantities",
        loggedIn: "grocery.isLoggedIn",
        currentUser: "grocery.currentUser",
        products: "grocery.products",
        users: "grocery.users",
        orders: "grocery.orders",
        editing: "grocery.editing",
    };

    const aisleMeta = {
        fruits: { label: "FRUITS AND VEGETABLES", title: "Fruits and Vegetables" },
        dairy: { label: "DAIRY", title: "Dairy" },
        pasta: { label: "PASTA", title: "Pasta" },
        meats: { label: "MEATS", title: "Meats" },
        seafood: { label: "SEAFOOD", title: "Seafood" },
        candy: { label: "CANDY", title: "Candy" },
    };

    function isExternalPath(value) {
        return /^(https?:|data:|blob:)/i.test(String(value || ""));
    }

    function cleanPath(value) {
        return String(value || "")
            .trim()
            .replace(/^\.\/+/, "")
            .replace(/^(\.\.\/)+/, "");
    }

    function appUrl(value) {
        if (isExternalPath(value)) return value;
        return new URL(cleanPath(value), siteRoot).href;
    }

    function assetUrl(value) {
        const cleaned = cleanPath(value);
        if (!cleaned) return appUrl("images/other/toast-crunch.jpg");
        return appUrl(cleaned);
    }

    function readJson(key, fallback) {
        try {
            const value = localStorage.getItem(key);
            return value ? JSON.parse(value) : fallback;
        } catch {
            return fallback;
        }
    }

    function writeJson(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }

    async function fetchXml(relativePath) {
        const response = await fetch(appUrl(relativePath), { cache: "no-cache" });
        if (!response.ok) {
            throw new Error(`Unable to load ${relativePath}`);
        }

        const xmlText = await response.text();
        return new DOMParser().parseFromString(xmlText, "application/xml");
    }

    async function fetchJson(relativePath, fallback) {
        try {
            const response = await fetch(appUrl(relativePath), { cache: "no-cache" });
            if (!response.ok) return fallback;
            return await response.json();
        } catch {
            return fallback;
        }
    }

    function xmlText(node, tagName) {
        const item = node.getElementsByTagName(tagName)[0];
        return item ? item.textContent.trim() : "";
    }

    function slugify(value) {
        return String(value || "product")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "") || "product";
    }

    function normalizeProduct(product) {
        return {
            aisle: product.aisle || "fruits",
            slug: product.slug || slugify(product.name),
            id: String(product.id ?? product.productID ?? Date.now()),
            name: product.name || "Product",
            image: cleanPath(product.image),
            weight: String(product.weight || "1"),
            price: String(product.price || "0"),
        };
    }

    function parseProducts(doc) {
        const products = [];

        Object.keys(aisleMeta).forEach((aisle) => {
            const section = doc.getElementsByTagName(aisle)[0];
            if (!section) return;

            Array.from(section.children).forEach((productNode) => {
                products.push(normalizeProduct({
                    aisle,
                    slug: productNode.tagName,
                    id: xmlText(productNode, "productID"),
                    name: xmlText(productNode, "name"),
                    image: xmlText(productNode, "image"),
                    weight: xmlText(productNode, "weight"),
                    price: xmlText(productNode, "price"),
                }));
            });
        });

        return products;
    }

    function parseUsers(doc) {
        return Array.from(doc.getElementsByTagName("user")).map((user) => ({
            userID: xmlText(user, "userID"),
            firstName: xmlText(user, "firstName"),
            lastName: xmlText(user, "lastName"),
            Email: xmlText(user, "Email"),
            Password: xmlText(user, "Password"),
        }));
    }

    function parseOrders(doc) {
        return Array.from(doc.getElementsByTagName("order")).map((order) => ({
            orderID: xmlText(order, "orderID"),
            customerID: xmlText(order, "customerID"),
            orderCustomerName: xmlText(order, "orderCustomerName"),
            orderDate: xmlText(order, "orderDate"),
            orderNumberItems: xmlText(order, "orderNumberItems"),
            orderStatus: xmlText(order, "orderStatus"),
        }));
    }

    async function getProducts() {
        const stored = readJson(keys.products, null);
        if (Array.isArray(stored)) return stored.map(normalizeProduct);

        const doc = await fetchXml("xml/products.xml");
        return parseProducts(doc);
    }

    function saveProducts(products) {
        writeJson(keys.products, products.map(normalizeProduct));
    }

    async function getUsers() {
        const stored = readJson(keys.users, null);
        if (Array.isArray(stored)) return stored;

        const doc = await fetchXml("xml/users.xml");
        return parseUsers(doc);
    }

    function saveUsers(users) {
        writeJson(keys.users, users);
    }

    async function getOrders() {
        const stored = readJson(keys.orders, null);
        if (Array.isArray(stored)) return stored;

        const doc = await fetchXml("xml/orders.xml");
        return parseOrders(doc);
    }

    function saveOrders(orders) {
        writeJson(keys.orders, orders);
    }

    function getCart() {
        return readJson(keys.cart, []);
    }

    function saveCart(cart) {
        writeJson(keys.cart, cart);
    }

    function getQuantity(key) {
        const quantities = readJson(keys.quantities, {});
        return Math.max(Number(quantities[key] || 1), 1);
    }

    function setQuantity(key, value) {
        const quantities = readJson(keys.quantities, {});
        quantities[key] = Math.max(Number(value || 1), 1);
        writeJson(keys.quantities, quantities);
    }

    function addCartItem(item) {
        const cart = getCart();
        const nextItem = {
            key: String(item.key),
            name: item.name,
            image: cleanPath(item.image),
            link: item.link,
            quantity: Math.max(Number(item.quantity || 1), 1),
            price: Number(item.price || 0),
        };

        const existing = cart.find((cartItem) => cartItem.key === nextItem.key);
        if (existing) {
            Object.assign(existing, nextItem);
        } else {
            cart.push(nextItem);
        }

        saveCart(cart);
    }

    function removeCartItem(key) {
        saveCart(getCart().filter((item) => item.key !== key));
    }

    function updateCartQuantity(key, quantity) {
        const cart = getCart();
        const item = cart.find((cartItem) => cartItem.key === key);
        if (item) {
            item.quantity = Math.max(Number(quantity || 1), 1);
            saveCart(cart);
        }
    }

    function clearCart() {
        saveCart([]);
    }

    function isLoggedIn() {
        return localStorage.getItem(keys.loggedIn) === "true";
    }

    function setLoggedIn(value, user) {
        localStorage.setItem(keys.loggedIn, value ? "true" : "false");
        if (user) writeJson(keys.currentUser, user);
        if (!value) localStorage.removeItem(keys.currentUser);
    }

    function getCurrentUser() {
        return readJson(keys.currentUser, null);
    }

    function setEditing(type, id) {
        const editing = readJson(keys.editing, {});
        editing[type] = String(id);
        writeJson(keys.editing, editing);
    }

    function getEditing(type) {
        const editing = readJson(keys.editing, {});
        return editing[type] || null;
    }

    function clearEditing(type) {
        const editing = readJson(keys.editing, {});
        delete editing[type];
        writeJson(keys.editing, editing);
    }

    function nextId(items, fieldName) {
        const maxId = items.reduce((max, item) => Math.max(max, Number(item[fieldName] || item.id || 0)), -1);
        return String(maxId + 1);
    }

    async function createOrderFromCart() {
        const cart = getCart();
        if (!cart.length) return null;

        const orders = await getOrders();
        const user = getCurrentUser();
        const quantity = cart.reduce((total, item) => total + Math.max(Number(item.quantity || 1), 1), 0);
        const order = {
            orderID: nextId(orders, "orderID"),
            customerID: user ? String(user.userID || "0") : "0",
            orderCustomerName: user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Customer" : "Guest",
            orderDate: new Date().toISOString().slice(0, 10),
            orderNumberItems: String(quantity),
            orderStatus: "processed",
        };

        orders.push(order);
        saveOrders(orders);
        clearCart();
        return order;
    }

    async function getProductDescriptions() {
        return fetchJson("data/product-descriptions.json", {});
    }

    function productUrl(product) {
        return appUrl(`ProductDescriptions/product.html?id=${encodeURIComponent(product.id)}`);
    }

    window.GroceryStore = {
        aisleMeta,
        appUrl,
        assetUrl,
        cleanPath,
        slugify,
        normalizeProduct,
        getProducts,
        saveProducts,
        getUsers,
        saveUsers,
        getOrders,
        saveOrders,
        getCart,
        saveCart,
        addCartItem,
        removeCartItem,
        updateCartQuantity,
        clearCart,
        getQuantity,
        setQuantity,
        isLoggedIn,
        setLoggedIn,
        getCurrentUser,
        setEditing,
        getEditing,
        clearEditing,
        nextId,
        createOrderFromCart,
        getProductDescriptions,
        productUrl,
    };
})();
