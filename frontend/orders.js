const API_URL = "https://shopease-ecommerce-5cme.onrender.com/api/my-orders";

const token = sessionStorage.getItem("customerToken");

const ordersList = document.getElementById("orders-list");
const ordersMessage = document.getElementById("orders-message");

if (!token) {
    window.location.href = "login.html";
}

async function loadOrders() {
    try {
        const response = await fetch(API_URL, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load orders");
        }

        ordersList.innerHTML = "";

        if (!data.orders || data.orders.length === 0) {
            ordersMessage.textContent = "You have not placed any orders yet.";
            return;
        }

        ordersMessage.textContent = "";

        data.orders.forEach(order => {
            const card = document.createElement("div");
            card.className = "order-card";

            const heading = document.createElement("h3");
            heading.textContent = `Order #${order.order_id}`;

            const status = document.createElement("p");
            status.className = "order-status";
            status.textContent = `Status: ${order.status}`;

            const amount = document.createElement("p");
            amount.textContent =
                `Total Amount: ₹${Number(order.total_amount).toFixed(2)}`;

            const date = document.createElement("p");
            date.textContent =
                `Order Date: ${new Date(order.created_at).toLocaleString()}`;

            card.append(heading, status, amount, date);

            if (Array.isArray(order.items)) {
                const itemsHeading = document.createElement("h4");
                itemsHeading.textContent = "Products";
                card.appendChild(itemsHeading);

                order.items.forEach(item => {
                    const itemText = document.createElement("p");
                    itemText.className = "order-item";

                    itemText.textContent =
                        `${item.product_name || item.name || "Product"} × ${item.quantity} — ₹${Number(item.subtotal || item.price || 0).toFixed(2)}`;

                    card.appendChild(itemText);
                });
            }

            ordersList.appendChild(card);
        });

    } catch (error) {
        ordersMessage.textContent = error.message;
        console.error("Orders Error:", error);
    }
}

loadOrders();