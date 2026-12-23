let cart = JSON.parse(sessionStorage.getItem("shopEaseCart") || "[]");

const cartItems = document.getElementById("cart-items");
const cartTotal = document.getElementById("cart-total");

function saveCart() {
    sessionStorage.setItem("shopEaseCart", JSON.stringify(cart));
    displayCart();
}

function displayCart() {
    cartItems.innerHTML = "";

    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-message">
                <h3>Your cart is empty!</h3>
                <p>Add some products to continue shopping.</p>
                <a href="products.html">Explore Products</a>
            </div>
        `;

        cartTotal.textContent = "Total: ₹0.00";
        return;
    }

    let total = 0;

    cart.forEach((item, index) => {
        const subtotal = Number(item.price) * item.quantity;
        total += subtotal;

        const div = document.createElement("div");
        div.className = "cart-item";

        const details = document.createElement("div");
        const name = document.createElement("h3");
        name.textContent = item.name;

        const price = document.createElement("p");
        price.textContent = `Price: ₹${Number(item.price).toFixed(2)}`;

        const quantity = document.createElement("p");
        quantity.textContent = `Quantity: ${item.quantity}`;

        const subtotalText = document.createElement("p");
        subtotalText.textContent = `Subtotal: ₹${subtotal.toFixed(2)}`;

        details.append(name, price, quantity, subtotalText);

        const controls = document.createElement("div");

        const decrease = document.createElement("button");
        decrease.textContent = "-";
        decrease.addEventListener("click", () => {
            if (item.quantity > 1) {
                item.quantity--;
                saveCart();
            } else {
                alert("Minimum quantity is 1. Use Remove to delete.");
            }
        });

        const increase = document.createElement("button");
        increase.textContent = "+";
        increase.addEventListener("click", () => {
            item.quantity++;
            saveCart();
        });

        const remove = document.createElement("button");
        remove.textContent = "Remove";
        remove.className = "remove-btn";
        remove.addEventListener("click", () => {
            cart.splice(index, 1);
            saveCart();
        });

        controls.append(decrease, increase, remove);
        div.append(details, controls);
        cartItems.appendChild(div);
    });

    cartTotal.textContent = `Total: ₹${total.toFixed(2)}`;
}

document.getElementById("clear-cart-btn")
    .addEventListener("click", () => {
        if (cart.length === 0) return;

        if (confirm("Are you sure you want to clear your cart?")) {
            cart = [];
            saveCart();
        }
    });

document.getElementById("checkout-btn")
    .addEventListener("click", () => {
        if (cart.length === 0) {
            alert("Your cart is empty!");
            return;
        }

        window.location.href = "checkout.html";
    });

displayCart();