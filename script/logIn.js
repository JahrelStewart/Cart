(function () {
    const form = document.querySelector(".SignUpForm");
    const logInfo = document.querySelectorAll(".SignUpForm input");
    const logIn = document.querySelector(".SignUpForm .row3 .LogIn");

    let matchedUser = null;

    async function validateLogin() {
        const store = window.GroceryStore;
        const users = await store.getUsers();
        const email = logInfo[0].value;
        const password = logInfo[1].value;

        matchedUser = users.find((user) => user.Email === email && user.Password === password) || null;

        if (email || password) {
            logIn.style.pointerEvents = matchedUser ? "auto" : "none";
            logIn.style.backgroundColor = matchedUser
                ? "rgba(104, 176, 171, 0.50)"
                : "rgba(208, 83, 83, 0.35)";
        } else {
            logIn.style.pointerEvents = "none";
            logIn.style.backgroundColor = "transparent";
        }
    }

    function submitLogin(event) {
        event.preventDefault();

        if (!matchedUser) {
            validateLogin();
            return;
        }

        window.GroceryStore.setLoggedIn(true, matchedUser);
        window.location.href = window.GroceryStore.appUrl("index.html");
    }

    logIn.style.pointerEvents = "none";
    logInfo.forEach((info) => {
        info.addEventListener("input", validateLogin);
    });
    form.addEventListener("submit", submitLogin);
})();
