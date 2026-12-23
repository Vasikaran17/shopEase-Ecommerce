const API_URL = "https://shopease-ecommerce-5cme.onrender.com/api/products";

let products = [];

let cart = JSON.parse(sessionStorage.getItem("shopEaseCart") || "[]");

// =====================================
// CHECK CUSTOMER LOGIN
// =====================================

const customerToken = sessionStorage.getItem("customerToken");

if (!customerToken) {
    window.location.href = "login.html";
}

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
// SAVE CART
// =====================================

function saveCart() {
    sessionStorage.setItem("shopEaseCart", JSON.stringify(cart));
    updateCartCount();
}

// =====================================
// UPDATE CART COUNT
// =====================================

function updateCartCount() {
    const count = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

    document.getElementById("cart-count").textContent = count;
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
        displayProducts(products);

    } catch (error) {
        productList.textContent =
            "Unable to load products. Please try again.";

        console.error("Product Error:", error);
    }
}

// =====================================
// DISPLAY PRODUCTS
// =====================================

function displayProducts(productData) {
    const productList = document.getElementById("product-list");

    productList.innerHTML = "";

    if (productData.length === 0) {
        productList.textContent = "No products found.";
        return;
    }

    productData.forEach(product => {
        const card = document.createElement("div");

        card.className = "product-card";

        card.innerHTML = `
            <div class="product-image">
                ${getProductIcon(product.name)}
            </div>

            <h3></h3>

            <p class="description"></p>

            <h3>₹${Number(product.price).toFixed(2)}</h3>

            <p>Stock: ${Number(product.stock)}</p>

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
            addToCart(product);
        });

        productList.appendChild(card);
    });
}

// =====================================
// ADD TO CART
// =====================================

function addToCart(product) {
    const existingItem = cart.find(
        item => Number(item.id) === Number(product.id)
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

    saveCart();

    document.getElementById("product-message").textContent =
        product.name + " added to cart!";
}

// =====================================
// SEARCH PRODUCTS
// =====================================

document.getElementById("search-products")
    .addEventListener("input", event => {

        const searchText = event.target.value.toLowerCase();

        const filteredProducts = products.filter(product =>
            product.name.toLowerCase().includes(searchText)
        );

        displayProducts(filteredProducts);
    });

// =====================================
// LOGOUT
// =====================================

document.getElementById("logout-btn")
    .addEventListener("click", event => {

        event.preventDefault();

        sessionStorage.removeItem("customerToken");
        sessionStorage.removeItem("customerInfo");
        sessionStorage.removeItem("shopEaseCart");

        window.location.href = "login.html";
    });

// =====================================
// INITIALIZE
// =====================================

updateCartCount();
loadProducts(); 