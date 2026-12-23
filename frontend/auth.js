const API_BASE_URL = "https://shopease-ecommerce-5cme.onrender.com";

const LOGIN_API_URL = `${API_BASE_URL}/api/customer/login`;
const REGISTER_API_URL = `${API_BASE_URL}/api/customer/register`;

// =====================================
// LOGIN
// =====================================

document.getElementById("customer-login-form")
    .addEventListener("submit", async event => {

        event.preventDefault();

        const button = document.getElementById("customer-login-btn");
        const message = document.getElementById("login-message");

        message.textContent = "";

        const loginData = {
            email: document.getElementById("login-email").value.trim(),
            password: document.getElementById("login-password").value
        };

        button.disabled = true;
        button.textContent = "Logging in...";

        try {
            const response = await fetch(LOGIN_API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(loginData)
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Login failed");
            }

            if (!data.token) {
                throw new Error("Login token was not received.");
            }

            const customer = data.customer || {
                name: loginData.email,
                email: loginData.email
            };

            sessionStorage.setItem("customerToken", data.token);

            sessionStorage.setItem(
                "customerInfo",
                JSON.stringify(customer)
            );

            message.style.color = "#16803c";
            message.textContent = "Login successful!";

            setTimeout(() => {
                window.location.href = "products.html";
            }, 800);

        } catch (error) {
            message.style.color = "#d32f2f";
            message.textContent = error.message;

        } finally {
            button.disabled = false;
            button.textContent = "Login";
        }
    });


// =====================================
// CUSTOMER REGISTRATION
// =====================================

document.getElementById("register-form")
    .addEventListener("submit", async event => {

        event.preventDefault();

        const button = document.getElementById("register-btn");
        const message = document.getElementById("register-message");

        message.textContent = "";

        const customerData = {
            name: document.getElementById("register-name").value.trim(),
            email: document.getElementById("register-email").value.trim(),
            password: document.getElementById("register-password").value
        };

        button.disabled = true;
        button.textContent = "Registering...";

        try {
            const response = await fetch(REGISTER_API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(customerData)
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Registration failed");
            }

            message.style.color = "#16803c";

            message.textContent =
                data.message || "Account created successfully! Please login.";

            document.getElementById("register-form").reset();

            // Switch to Login tab
            document.getElementById("login-tab").click();

            document.getElementById("login-message").style.color = "#16803c";
            document.getElementById("login-message").textContent =
                "Account created! Please login.";

        } catch (error) {
            message.style.color = "#d32f2f";
            message.textContent = error.message;

        } finally {
            button.disabled = false;
            button.textContent = "Create Account";
        }
    });