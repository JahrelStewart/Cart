(function () {
    function ready(callback) {
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", callback);
        } else {
            callback();
        }
    }

    ready(() => {
        const store = window.GroceryStore;
        if (!store) return;

        const loggedIn = store.isLoggedIn();
        document.querySelectorAll(".backEnd").forEach((link) => {
            link.style.display = loggedIn ? "" : "none";
        });

        document.querySelectorAll("#logout").forEach((button) => {
            button.style.display = loggedIn ? "" : "none";
            button.addEventListener("click", () => {
                store.setLoggedIn(false);
                window.location.href = store.appUrl("index.html");
            });
        });
    });
})();
