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

        document.querySelectorAll(".dropbutton").forEach((button) => {
            button.setAttribute("role", "button");
            button.setAttribute("tabindex", "0");
            button.setAttribute("aria-haspopup", "true");

            button.addEventListener("keydown", (event) => {
                if (event.key === "Escape") {
                    button.blur();
                }
            });
        });

        document.querySelectorAll(".header img, .footer img").forEach((image) => {
            if (!image.hasAttribute("alt")) image.setAttribute("alt", "");
        });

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
