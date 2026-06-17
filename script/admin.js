(function () {
    function escapeHtml(value) {
        return String(value)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#039;");
    }

    function selectedValue(selector) {
        const selected = document.querySelector(`${selector} input[name="select"]:checked`);
        return selected ? selected.value : null;
    }

    function setActionEnabled(anchor, enabled) {
        if (!anchor) return;
        anchor.style.pointerEvents = enabled ? "auto" : "none";
        anchor.style.opacity = enabled ? "1" : "0.45";
        anchor.classList.toggle("is-disabled", !enabled);
        anchor.setAttribute("aria-disabled", String(!enabled));
    }

    async function renderProducts(store) {
        const table = document.querySelector(".tableList .tableBody");
        const editButton = document.querySelector('[data-action="edit-product"]');
        const deleteButton = document.querySelector('[data-action="delete-product"]');
        if (!table) return;

        const products = await store.getProducts();
        table.innerHTML = products.map((product) => `
            <tr>
                <td>${escapeHtml(product.id)}</td>
                <td><img style="max-width: 75px" src="${store.assetUrl(product.image)}" alt="${escapeHtml(product.name)}" /></td>
                <td>${escapeHtml(product.name)}</td>
                <td>${escapeHtml(product.weight)}</td>
                <td>$${escapeHtml(product.price)}</td>
                <th><input type="radio" name="select" value="${escapeHtml(product.id)}"></th>
            </tr>
        `).join("");

        function updateActions() {
            const enabled = Boolean(selectedValue(".tableList .tableBody"));
            setActionEnabled(editButton, enabled);
            setActionEnabled(deleteButton, enabled);
        }

        updateActions();
        table.addEventListener("input", updateActions);

        editButton.addEventListener("click", (event) => {
            event.preventDefault();
            const id = selectedValue(".tableList .tableBody");
            if (!id) return;
            store.setEditing("product", id);
            window.location.href = store.appUrl("BackEnd/backEnd8.html");
        });

        deleteButton.addEventListener("click", (event) => {
            event.preventDefault();
            const id = selectedValue(".tableList .tableBody");
            if (!id) return;
            store.saveProducts(products.filter((product) => product.id !== id));
            renderProducts(store);
        });
    }

    async function bindProductForm(store) {
        const form = document.querySelector('[data-admin-form="product"]');
        if (!form) return;

        const products = await store.getProducts();
        const editId = store.getEditing("product");
        const product = products.find((item) => item.id === editId);

        if (product) {
            form.productAisle.value = product.aisle;
            form.productImage.value = product.image;
            form.productName.value = product.name;
            form.productWeight.value = product.weight;
            form.productPrice.value = product.price;
        }

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            const savedProduct = store.normalizeProduct({
                aisle: form.productAisle.value,
                slug: product ? product.slug : store.slugify(form.productName.value),
                id: product ? product.id : store.nextId(products, "id"),
                image: form.productImage.value,
                name: form.productName.value,
                weight: form.productWeight.value,
                price: form.productPrice.value,
            });

            const nextProducts = product
                ? products.map((item) => item.id === product.id ? savedProduct : item)
                : [...products, savedProduct];

            store.saveProducts(nextProducts);
            store.clearEditing("product");
            window.location.href = store.appUrl("BackEnd/backEnd7.html");
        });
    }

    function userMarkup(user) {
        return `
            <li class="list-item">
                <div>
                    <img src="../images/other/blank-profile.png" class="list-item-image" alt="">
                </div>
                <div class="list-item-content">
                    <div class="list-item-content-form">
                        <h4>${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</h4>
                        <p>ID: ${escapeHtml(user.userID)}</p>
                        <input type="hidden" id="getUserID" value="${escapeHtml(user.userID)}"/>
                        <button class="deleteEditUser p9but" data-action="edit-user" data-id="${escapeHtml(user.userID)}" type="button">Edit User</button>
                        <button class="deleteEditUser p9but" data-action="delete-user" data-id="${escapeHtml(user.userID)}" type="button">Delete User</button>
                    </div>
                </div>
            </li>
        `;
    }

    async function renderUsers(store) {
        const list = document.querySelector(".UserList .list");
        const sort = document.querySelector("#sortUsers");
        if (!list) return;

        let users = await store.getUsers();

        function sortedUsers() {
            const sorted = [...users];
            if (sort.value === "First Name") {
                sorted.sort((a, b) => String(a.firstName).localeCompare(String(b.firstName)));
            } else if (sort.value === "Last Name") {
                sorted.sort((a, b) => String(a.lastName).localeCompare(String(b.lastName)));
            } else {
                sorted.sort((a, b) => Number(a.userID) - Number(b.userID));
            }
            return sorted;
        }

        function paint() {
            list.innerHTML = sortedUsers().length
                ? sortedUsers().map(userMarkup).join("")
                : '<li class="list-item"><div class="list-item-content"><div class="list-item-content-form"><h4>No users yet</h4><p>Create one from Sign Up or Add User.</p></div></div></li>';
        }

        paint();
        sort.addEventListener("input", paint);

        list.addEventListener("click", (event) => {
            const action = event.target.dataset.action;
            const id = event.target.dataset.id;
            if (!action || !id) return;

            if (action === "delete-user") {
                users = users.filter((user) => user.userID !== id);
                store.saveUsers(users);
                paint();
            }

            if (action === "edit-user") {
                store.setEditing("user", id);
                window.location.href = store.appUrl("BackEnd/backEnd10.html");
            }
        });
    }

    async function bindUserForm(store) {
        const form = document.querySelector('[data-admin-form="user"]');
        if (!form) return;

        const users = await store.getUsers();
        const editId = store.getEditing("user");
        const user = users.find((item) => item.userID === editId);

        if (user) {
            form.fName.value = user.firstName;
            form.lName.value = user.lastName;
            form.eMail.value = user.Email;
            form.userPassword.value = user.Password;
        }

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            const savedUser = {
                userID: user ? user.userID : store.nextId(users, "userID"),
                firstName: form.fName.value,
                lastName: form.lName.value,
                Email: form.eMail.value,
                Password: form.userPassword.value,
            };

            const nextUsers = user
                ? users.map((item) => item.userID === user.userID ? savedUser : item)
                : [...users, savedUser];

            store.saveUsers(nextUsers);
            store.clearEditing("user");
            window.location.href = store.appUrl("BackEnd/backEnd9.html");
        });
    }

    async function renderOrders(store) {
        const table = document.querySelector(".tableOrderList .tableOrderBody");
        const editButton = document.querySelector('[data-action="edit-order"]');
        const deleteButton = document.querySelector('[data-action="delete-order"]');
        if (!table) return;

        const orders = await store.getOrders();
        table.innerHTML = orders.map((order) => `
            <tr>
                <td>${escapeHtml(order.orderID)}</td>
                <td>${escapeHtml(order.customerID)}</td>
                <td>${escapeHtml(order.orderCustomerName)}</td>
                <td>${escapeHtml(order.orderDate)}</td>
                <td>${escapeHtml(order.orderNumberItems)}</td>
                <td>${escapeHtml(order.orderStatus)}</td>
                <th><input type="radio" name="select" value="${escapeHtml(order.orderID)}"></th>
            </tr>
        `).join("");

        function updateActions() {
            const enabled = Boolean(selectedValue(".tableOrderList .tableOrderBody"));
            setActionEnabled(editButton, enabled);
            setActionEnabled(deleteButton, enabled);
        }

        updateActions();
        table.addEventListener("input", updateActions);

        editButton.addEventListener("click", (event) => {
            event.preventDefault();
            const id = selectedValue(".tableOrderList .tableOrderBody");
            if (!id) return;
            store.setEditing("order", id);
            window.location.href = store.appUrl("BackEnd/backend12.html");
        });

        deleteButton.addEventListener("click", (event) => {
            event.preventDefault();
            const id = selectedValue(".tableOrderList .tableOrderBody");
            if (!id) return;
            store.saveOrders(orders.filter((order) => order.orderID !== id));
            renderOrders(store);
        });
    }

    async function bindOrderForm(store) {
        const form = document.querySelector('[data-admin-form="order"]');
        if (!form) return;

        const orders = await store.getOrders();
        const editId = store.getEditing("order");
        const order = orders.find((item) => item.orderID === editId);

        if (order) {
            form.customerName.value = order.orderCustomerName;
            form.orderDate.value = order.orderDate;
            form.numberItems.value = order.orderNumberItems;
            form.orderStatus.value = order.orderStatus;
        }

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            const savedOrder = {
                orderID: order ? order.orderID : store.nextId(orders, "orderID"),
                customerID: order ? order.customerID : "0",
                orderCustomerName: form.customerName.value,
                orderDate: form.orderDate.value,
                orderNumberItems: form.numberItems.value,
                orderStatus: form.orderStatus.value,
            };

            const nextOrders = order
                ? orders.map((item) => item.orderID === order.orderID ? savedOrder : item)
                : [...orders, savedOrder];

            store.saveOrders(nextOrders);
            store.clearEditing("order");
            window.location.href = store.appUrl("BackEnd/backend11.html");
        });
    }

    document.addEventListener("DOMContentLoaded", async () => {
        const store = window.GroceryStore;
        const page = document.body.dataset.adminPage;
        if (!store || !page) return;

        if (page === "products") await renderProducts(store);
        if (page === "product-form") await bindProductForm(store);
        if (page === "users") await renderUsers(store);
        if (page === "user-form") await bindUserForm(store);
        if (page === "orders") await renderOrders(store);
        if (page === "order-form") await bindOrderForm(store);
    });
})();
