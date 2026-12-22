const API_URL = "http://localhost:5000";

const token = sessionStorage.getItem("adminToken");
const adminName = sessionStorage.getItem("adminName");

if (!token) {
    window.location.href = "admin.html";
}

document.getElementById("adminName").textContent =
    adminName || "Admin";

const ordersContainer = document.getElementById("ordersContainer");

const statuses = [
    "Pending",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled"
];

async function loadOrders() {
    ordersContainer.innerHTML =
        '<p class="loading">Loading orders...</p>';

    try {
        const response = await fetch(`${API_URL}/api/orders`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load orders");
        }

        const orders = data.orders || [];

        document.getElementById("totalOrders").textContent =
            orders.length;

        document.getElementById("pendingOrders").textContent =
            orders.filter(order => order.status === "Pending").length;

        document.getElementById("processingOrders").textContent =
            orders.filter(order => order.status === "Processing").length;

        if (orders.length === 0) {
            ordersContainer.innerHTML =
                '<p class="empty">No orders available.</p>';
            return;
        }

        ordersContainer.innerHTML = "";

        orders.forEach(order => {
            const card = document.createElement("div");
            card.className = "order-card";

            const itemsHTML = (order.items || []).map(item => `
                <div>
                    ${escapeHTML(item.product_name || item.name || "Product")}
                    - Qty: ${Number(item.quantity) || 0}
                    - ₹${Number(item.subtotal || (
                        (Number(item.price) || 0) *
                        (Number(item.quantity) || 0)
                    )).toFixed(2)}
                </div>
            `).join("");

            const date = order.created_at
                ? new Date(order.created_at).toLocaleString()
                : "Not available";

            card.innerHTML = `
                <div class="order-top">
                    <h3>Order #${Number(order.order_id)}</h3>
                    <strong>Status: ${escapeHTML(order.status || "")}</strong>
                </div>

                <div class="order-info">
                    <div>Customer: ${escapeHTML(order.customer_name || "")}</div>
                    <div>Email: ${escapeHTML(order.customer_email || "")}</div>
                    <div>Phone: ${escapeHTML(order.phone || "")}</div>
                    <div>Address: ${escapeHTML(order.delivery_address || "")}</div>
                    <div>Date: ${escapeHTML(date)}</div>
                </div>

                <div class="order-items">
                    <strong>Ordered Products</strong>
                    ${itemsHTML || "<div>No item details available.</div>"}
                </div>

                <p class="order-total">
                    Total: ₹${Number(order.total_amount || 0).toFixed(2)}
                </p>

                <div class="status-control">
                    <select class="status-select">
                        ${statuses.map(status => `
                            <option value="${status}"
                                ${order.status === status ? "selected" : ""}>
                                ${status}
                            </option>
                        `).join("")}
                    </select>

                    <button class="update-status-btn">
                        Update Status
                    </button>
                </div>
            `;

            const select = card.querySelector(".status-select");
            const updateButton = card.querySelector(".update-status-btn");

            updateButton.addEventListener("click", () => {
                updateOrderStatus(order.order_id, select.value, updateButton);
            });

            ordersContainer.appendChild(card);
        });

    } catch (error) {
        ordersContainer.innerHTML =
            `<p class="error">${escapeHTML(error.message)}</p>`;

        if (error.message.toLowerCase().includes("token") ||
            error.message.toLowerCase().includes("unauthorized")) {
            sessionStorage.removeItem("adminToken");
            sessionStorage.removeItem("adminName");
            window.location.href = "admin.html";
        }
    }
}

async function updateOrderStatus(orderId, status, button) {
    button.disabled = true;
    button.textContent = "Updating...";

    try {
        const response = await fetch(
            `${API_URL}/api/orders/${orderId}/status`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ status })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Status update failed");
        }

        alert("Order status updated successfully!");
        await loadOrders();

    } catch (error) {
        alert(error.message);
    } finally {
        button.disabled = false;
        button.textContent = "Update Status";
    }
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

document.getElementById("refreshBtn")
    .addEventListener("click", loadOrders);

document.getElementById("logoutBtn")
    .addEventListener("click", () => {
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminName");
        window.location.href = "admin.html";
    });

loadOrders();