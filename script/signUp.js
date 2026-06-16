(function () {
    const form = document.querySelector(".SignUpForm");
    const inputs = document.querySelectorAll(".SignUpForm .col1 input");
    const fName = inputs[0];
    const lName = inputs[1];
    const eMail = inputs[2];
    const password = inputs[3];
    const cPassword = inputs[4];
    const submit = inputs[5];

    function checkEmail(email) {
        const filter = /^(([a-zA-Z0-9_.-])+@([a-zA-Z0-9-])+\.[a-zA-Z0-9]{2,4})$/;
        return filter.test(email);
    }

    function validate() {
        const inputData = Array.from(inputs).map((input) => input.value);
        const passwordsMatch = cPassword.value === password.value;

        if (cPassword.value || password.value) {
            cPassword.style.backgroundColor = passwordsMatch
                ? "rgba(104, 176, 171, 0.50)"
                : "rgba(208, 83, 83, 0.35)";
        } else {
            cPassword.style.backgroundColor = "transparent";
        }

        submit.disabled = inputData.includes("") || !passwordsMatch || !checkEmail(eMail.value);
    }

    async function createUser(event) {
        event.preventDefault();
        validate();
        if (submit.disabled) return;

        const store = window.GroceryStore;
        const users = await store.getUsers();
        const user = {
            userID: store.nextId(users, "userID"),
            firstName: fName.value,
            lastName: lName.value,
            Email: eMail.value,
            Password: password.value,
        };

        users.push(user);
        store.saveUsers(users);
        store.setLoggedIn(true, user);
        window.location.href = store.appUrl("index.html");
    }

    submit.disabled = true;
    inputs.forEach((input) => {
        input.addEventListener("input", validate);
    });
    form.addEventListener("submit", createUser);
})();
