const API_BASE_URL = "https://shopease-ecommerce-5cme.onrender.com";

const API_URL = `${API_BASE_URL}/api/products`;
const ORDER_API_URL = `${API_BASE_URL}/api/orders`;
const REGISTER_API_URL = `${API_BASE_URL}/api/customer/register`;
const LOGIN_API_URL = `${API_BASE_URL}/api/customer/login`;
const MY_ORDERS_API_URL = `${API_BASE_URL}/api/my-orders`;

let cart = [];
let products = [];

let customerToken = sessionStorage.getItem("customerToken");
let loggedInCustomer = JSON.parse(
    sessionStorage.getItem("customerInfo") || "null"
);

// =====================================
// CUSTOMER AUTHENTICATION
// =====================================

// Update Customer Profile UI
function updateCustomerUI() {
    const authForms = document.getElementById("auth-forms");
    const customerProfile = document.getElementById("customer-profile");
    const authStatus = document.getElementById("auth-status");

    if (customerToken && loggedInCustomer) {
        authForms.hidden = true;
        customerProfile.hidden = false;

        document.getElementById("customer-name-display").textContent =
            loggedInCustomer.name || "";

        document.getElementById("customer-email-display").textContent =
            loggedInCustomer.email || "";

        authStatus.textContent = "You are logged in.";

        document.getElementById("customer-name").value =
            loggedInCustomer.name || "";

        document.getElementById("customer-email").value =
            loggedInCustomer.email || "";

        loadOrders();

    } else {
        authForms.hidden = false;
        customerProfile.hidden = true;

        authStatus.textContent =
            "Login or create an account to manage your orders.";

        const ordersList = document.getElementById("orders-list");
        ordersList.textContent = "Please login to view your orders.";
    }
}

// Customer Registration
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
                data.message || "Registration successful! Please login.";

            document.getElementById("register-form").reset();

        } catch (error) {
            message.style.color = "#d32f2f";
            message.textContent = error.message;

        } finally {
            button.disabled = false;
            button.textContent = "Register";
        }
    });

// Customer Login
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
                throw new Error("Login token was not received from server.");
            }

            customerToken = data.token;

            loggedInCustomer = data.customer || {
                name: loginData.email,
                email: loginData.email
            };

            sessionStorage.setItem("customerToken", customerToken);
            sessionStorage.setItem(
                "customerInfo",
                JSON.stringify(loggedInCustomer)
            );

            message.style.color = "#16803c";
            message.textContent = "Login successful!";

            document.getElementById("customer-login-form").reset();

            updateCustomerUI();

        } catch (error) {
            message.style.color = "#d32f2f";
            message.textContent = error.message;

        } finally {
            button.disabled = false;
            button.textContent = "Login";
        }
    });

// Customer Logout
document.getElementById("customer-logout-btn")
    .addEventListener("click", () => {

        customerToken = null;
        loggedInCustomer = null;

        sessionStorage.removeItem("customerToken");
        sessionStorage.removeItem("customerInfo");

        document.getElementById("customer-name").value = "";
        document.getElementById("customer-email").value = "";

        document.getElementById("login-message").textContent = "";
        document.getElementById("register-message").textContent = "";

        updateCustomerUI();

        alert("Logged out successfully!");
    });

// =====================================
// PRODUCT ICONS
// =====================================

function getProductIcon(name) {
    const product = name.toLowerCase();

    if (product.includes("headphone")) return "🎧";
    if (product.includes("watch")) return "⌚";
    if (product.includes("shoes")) return "👟";
    if (product.includes("backpack")) return "🎒";
    if (product.includes("speaker")) return "🔊";

    return "🛍️";
}

// =====================================
// LOAD PRODUCTS
// =====================================

async function loadProducts() {
    const productList = document.getElementById("product-list");

    try {
        const response = await fetch(API_URL);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load products");
        }

        products = data.products;
        productList.innerHTML = "";

        products.forEach(product => {
            const card = document.createElement("div");
            card.className = "product-card";

            card.innerHTML = `
                <div class="product-image">
                    ${getProductIcon(product.name)}
                </div>

                <h3></h3>
                <p class="description"></p>

                <p class="price">
                    ₹${Number(product.price).toFixed(2)}
                </p>

                <p>Stock: ${product.stock}</p>

                <button class="add-cart-btn">
                    Add to Cart
                </button>
            `;

            card.querySelector("h3").textContent = product.name;

            card.querySelector(".description").textContent =
                product.description || "";

            const button = card.querySelector(".add-cart-btn");

            button.disabled = Number(product.stock) <= 0;

            if (button.disabled) {
                button.textContent = "Out of Stock";
            }

            button.addEventListener("click", () => {
                addToCart(product.id);
            });

            productList.appendChild(card);
        });

    } catch (error) {
        productList.textContent =
            "Unable to load products. Check your backend server.";

        console.error(error);
    }
}

// =====================================
// ADD TO CART
// =====================================

function addToCart(productId) {
    const product = products.find(
        p => Number(p.id) === Number(productId)
    );

    if (!product) return;

    const existingItem = cart.find(
        item => Number(item.id) === Number(productId)
    );

    if (existingItem) {
        if (existingItem.quantity >= Number(product.stock)) {
            alert("Maximum available stock reached!");
            return;
        }

        existingItem.quantity++;

    } else {
        if (Number(product.stock) <= 0) {
            alert("Product is out of stock!");
            return;
        }

        cart.push({
            id: Number(product.id),
            name: product.name,
            price: Number(product.price),
            quantity: 1
        });
    }

    updateCart();
}

// =====================================
// CHANGE QUANTITY
// =====================================

function changeQuantity(productId, change) {
    const item = cart.find(
        item => Number(item.id) === Number(productId)
    );

    if (!item) return;

    const product = products.find(
        p => Number(p.id) === Number(productId)
    );

    if (!product) return;

    if (
        change > 0 &&
        item.quantity >= Number(product.stock)
    ) {
        alert("Maximum available stock reached!");
        return;
    }

    item.quantity += change;

    if (item.quantity <= 0) {
        removeFromCart(productId);
        return;
    }

    updateCart();
}

// =====================================
// REMOVE FROM CART
// =====================================

function removeFromCart(productId) {
    cart = cart.filter(
        item => Number(item.id) !== Number(productId)
    );

    updateCart();
}

// =====================================
// UPDATE CART
// =====================================

function updateCart() {
    const cartItems = document.getElementById("cart-items");
    const cartCount = document.getElementById("cart-count");
    const cartTotal = document.getElementById("cart-total");

    const totalQuantity = cart.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    const totalAmount = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    cartCount.textContent = totalQuantity;
    cartTotal.textContent = totalAmount.toFixed(2);

    if (cart.length === 0) {
        cartItems.textContent = "Your cart is empty.";
        return;
    }

    cartItems.innerHTML = "";

    cart.forEach(item => {
        const cartItem = document.createElement("div");
        cartItem.className = "cart-item";

        cartItem.innerHTML = `
            <div>
                <h4></h4>
                <p>₹${item.price.toFixed(2)} each</p>
                <p>Subtotal: ₹${(
                    item.price * item.quantity
                ).toFixed(2)}</p>
            </div>

            <div class="quantity-controls">
                <button class="decrease">−</button>
                <span>${item.quantity}</span>
                <button class="increase">+</button>
                <button class="remove-btn">Remove</button>
            </div>
        `;

        cartItem.querySelector("h4").textContent = item.name;

        cartItem.querySelector(".decrease")
            .addEventListener("click", () => {
                changeQuantity(item.id, -1);
            });

        cartItem.querySelector(".increase")
            .addEventListener("click", () => {
                changeQuantity(item.id, 1);
            });

        cartItem.querySelector(".remove-btn")
            .addEventListener("click", () => {
                removeFromCart(item.id);
            });

        cartItems.appendChild(cartItem);
    });
}

// =====================================
// LOAD CUSTOMER ORDERS
// =====================================

async function loadOrders() {
    const ordersList = document.getElementById("orders-list");

    if (!customerToken) {
        ordersList.textContent = "Please login to view your orders.";
        return;
    }

    ordersList.textContent = "Loading orders...";

    try {
        const response = await fetch(MY_ORDERS_API_URL, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${customerToken}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            if (response.status === 401 || response.status === 403) {
                customerToken = null;
                loggedInCustomer = null;

                sessionStorage.removeItem("customerToken");
                sessionStorage.removeItem("customerInfo");

                updateCustomerUI();
            }

            throw new Error(data.message || "Unable to load orders");
        }

        ordersList.innerHTML = "";

        if (!data.orders || data.orders.length === 0) {
            ordersList.textContent = "No orders found.";
            return;
        }

        data.orders.forEach(order => {
            const card = document.createElement("div");
            card.className = "order-card";

            const statusClass = String(order.status)
                .toLowerCase()
                .replace(/\s+/g, "-");

            const orderDate = new Date(order.created_at)
                .toLocaleString("en-IN");

            const itemsHTML = (order.items || []).map(item => `
                <div class="order-product">
                    <div>
                        <h4>${escapeHTML(item.product_name)}</h4>
                        <p>Quantity: ${Number(item.quantity)}</p>
                    </div>

                    <strong>
                        ₹${Number(item.subtotal).toFixed(2)}
                    </strong>
                </div>
            `).join("");

            card.innerHTML = `
                <div class="order-top">
                    <div>
                        <h3>Order #${Number(order.order_id)}</h3>
                        <p class="order-date">${escapeHTML(orderDate)}</p>
                    </div>

                    <span class="status status-${statusClass}">
                        ${escapeHTML(order.status)}
                    </span>
                </div>

                <div class="order-items">
                    ${itemsHTML}
                </div>

                <div class="order-total">
                    Total: ₹${Number(order.total_amount).toFixed(2)}
                </div>

                <button class="details-btn">
                    View Order Details
                </button>

                <div class="order-details" hidden>
                    <p><strong>Customer:</strong> ${escapeHTML(order.customer_name)}</p>
                    <p><strong>Email:</strong> ${escapeHTML(order.customer_email)}</p>
                    <p><strong>Phone:</strong> ${escapeHTML(order.phone)}</p>
                    <p><strong>Delivery Address:</strong> ${escapeHTML(order.delivery_address)}</p>
                </div>
            `;

            const detailsButton = card.querySelector(".details-btn");
            const details = card.querySelector(".order-details");

            detailsButton.addEventListener("click", () => {
                details.hidden = !details.hidden;

                detailsButton.textContent = details.hidden
                    ? "View Order Details"
                    : "Hide Order Details";
            });

            ordersList.appendChild(card);
        });

    } catch (error) {
        if (customerToken) {
            ordersList.textContent =
                "Unable to load order history. Please try again.";
        }

        console.error("Order History Error:", error);
    }
}

// =====================================
// HTML ESCAPING
// =====================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// =====================================
// VIEW CART
// =====================================

document.getElementById("view-cart")
    .addEventListener("click", () => {
        document.getElementById("cart-section")
            .scrollIntoView({
                behavior: "smooth"
            });
    });

// =====================================
// CLEAR CART
// =====================================

document.getElementById("clear-cart")
    .addEventListener("click", () => {
        cart = [];
        updateCart();

        document.getElementById("order-message").textContent = "";
    });

// =====================================
// REFRESH ORDERS
// =====================================

document.getElementById("refresh-orders")
    .addEventListener("click", loadOrders);

// =====================================
// PLACE ORDER
// =====================================

document.getElementById("checkout-form")
    .addEventListener("submit", async event =>{

        event.preventDefault();

        const message = document.getElementById("order-message");
        const button = document.getElementById("place-order-btn");

        message.textContent = "";

        if (cart.length === 0) {
            message.style.color = "#d32f2f";
            message.textContent =
                "Please add products to your cart first.";
            return;
        }

        const orderData = {
            customer_name:
                document.getElementById("customer-name").value.trim(),

            customer_email:
                document.getElementById("customer-email").value.trim(),

            phone:
                document.getElementById("customer-phone").value.trim(),

            delivery_address:
                document.getElementById("delivery-address").value.trim(),

            items: cart.map(item => ({
                product_id: item.id,
                quantity: item.quantity
            }))
        };

        button.disabled = true;
        button.textContent = "Processing Order...";

        try {
            const headers = {
                "Content-Type": "application/json"
            };

            if (customerToken) {
                headers.Authorization = `Bearer ${customerToken}`;
            }

            const response = await fetch(ORDER_API_URL, {
                method: "POST",
                headers,
                body: JSON.stringify(orderData)
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to place order"
                );
            }

            message.style.color = "#16803c";

            message.textContent =
                `Order placed successfully! Order ID: ${data.order_id}`;

            cart = [];
            updateCart();

            document.getElementById("checkout-form").reset();

            if (loggedInCustomer) {
                document.getElementById("customer-name").value =
                    loggedInCustomer.name || "";

                document.getElementById("customer-email").value =
                    loggedInCustomer.email || "";
            }

            await loadProducts();
            await loadOrders();

        } catch (error) {
            message.style.color = "#d32f2f";
            message.textContent = error.message;

            console.error("Checkout Error:", error);

        } finally {
            button.disabled = false;
            button.textContent = "Place Order";
        }
    });

// =====================================
// INITIAL LOADING
// =====================================

loadProducts();
updateCart();
updateCustomerUI(); 