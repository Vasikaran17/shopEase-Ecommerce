const API_URL = "https://shopease-ecommerce-5cme.onrender.com/api/orders";

let cart = JSON.parse(sessionStorage.getItem("shopEaseCart") || "[]");

const customerToken = sessionStorage.getItem("customerToken");
const customerInfo = JSON.parse(
    sessionStorage.getItem("customerInfo") || "{}"
);

const form = document.getElementById("checkout-form");
const message = document.getElementById("checkout-message");
const summary = document.getElementById("checkout-summary");
const placeOrderBtn = document.getElementById("place-order-btn");

// Check login
if (!customerToken) {
    window.location.href = "login.html";
}

// Check cart
if (cart.length === 0) {
    alert("Your cart is empty!");
    window.location.href = "products.html";
}

// Display customer details
document.getElementById("customer-name").value =
    customerInfo.name || "";

document.getElementById("customer-email").value =
    customerInfo.email || "";

// Display order summary
let total = 0;

cart.forEach(item => {
    const subtotal = Number(item.price) * item.quantity;
    total += subtotal;

    const p = document.createElement("p");
    p.textContent =
        `${item.name} × ${item.quantity} = ₹${subtotal.toFixed(2)}`;

    summary.appendChild(p);
});

const totalText = document.createElement("h3");
totalText.textContent = `Order Total: ₹${total.toFixed(2)}`;
summary.appendChild(totalText);

// Place order
form.addEventListener("submit", async event => {
    event.preventDefault();

    if (cart.length === 0) {
        message.textContent = "Your cart is empty!";
        return;
    }

    const orderData = {
        customer_name: document.getElementById("customer-name").value.trim(),
        customer_email: document.getElementById("customer-email").value.trim(),
        phone: document.getElementById("customer-phone").value.trim(),
        delivery_address: document.getElementById("delivery-address").value.trim(),
        items: cart.map(item => ({
            product_id: Number(item.id),
            quantity: Number(item.quantity)
        }))
    };

    placeOrderBtn.disabled = true;
    placeOrderBtn.textContent = "Placing Order...";
    message.textContent = "";

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${customerToken}`
            },
            body: JSON.stringify(orderData)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Order placement failed");
        }

        sessionStorage.removeItem("shopEaseCart");

        message.style.color = "green";
        message.textContent =
            "Order placed successfully! Thank you for shopping.";

        form.reset();
        summary.innerHTML = "<h3>Order Confirmed!</h3>";

        placeOrderBtn.textContent = "Order Placed";
        placeOrderBtn.disabled = true;

        setTimeout(() => {
            window.location.href = "orders.html";
        }, 2000);

    } catch (error) {
        message.style.color = "red";
        message.textContent = error.message;

        placeOrderBtn.disabled = false;
        placeOrderBtn.textContent = "Place Order";
    }
});