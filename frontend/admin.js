const API_URL = "http://localhost:5000";

// Admin Login Form
const loginForm = document.getElementById("adminLoginForm");
const message = document.getElementById("message");
const loginBtn = document.getElementById("loginBtn");

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    message.textContent = "Logging in...";
    message.style.color = "#555";
    loginBtn.disabled = true;

    try {
        const response = await fetch(`${API_URL}/api/admin/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Login failed");
        }

        // Save admin session in sessionStorage
        sessionStorage.setItem("adminToken", data.token);
        sessionStorage.setItem("adminName", data.admin.name);

        message.textContent = "Login successful! Redirecting...";
        message.style.color = "green";

        setTimeout(() => {
            window.location.href = "admin-dashboard.html";
        }, 1000);

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";

    } finally {
        loginBtn.disabled = false;
    }
});