

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const db = require("./config/db");
const app = express();

app.use(cors());
app.use(express.json());

if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing in .env");
    process.exit(1);
}

const PORT = process.env.PORT || 5000;

// =====================================
// HOME & TEST
// =====================================

app.get("/", (req, res) => {
    res.send("E-Commerce Backend is Running!");
});

app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "API working!"
    });
});

// =====================================
// AUTHENTICATION MIDDLEWARE
// =====================================

function authenticate(role) {
    return (req, res, next) => {
        const header = req.headers.authorization;

        if (!header || !header.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Please login"
            });
        }

        try {
            const token = header.split(" ")[1];
            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET
            );

            if (
                decoded.role !== role ||
                !Number.isSafeInteger(decoded.id)
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Access denied"
                });
            }

            if (role === "admin") {
                req.admin = decoded;
            } else {
                req.customer = decoded;
            }

            next();

        } catch (error) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token"
            });
        }
    };
}

const verifyAdmin = authenticate("admin");
const verifyCustomer = authenticate("user");

function optionalCustomer(req, res, next) {
    const header = req.headers.authorization;

    if (!header) {
        req.customer = null;
        return next();
    }

    return verifyCustomer(req, res, next);
}

// =====================================
// CUSTOMER REGISTER
// =====================================

app.post("/api/customer/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (cleanName.length > 100 || cleanEmail.length > 150) {
            return res.status(400).json({
                success: false,
                message: "Name or email is too long"
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: "Invalid email address"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must have at least 8 characters"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const sql = `
            INSERT INTO users (name, email, password, role)
            VALUES (?, ?, ?, 'user')
        `;

        db.query(
            sql,
            [cleanName, cleanEmail, hashedPassword],
            (err, result) => {

                if (err) {
                    if (err.code === "ER_DUP_ENTRY") {
                        return res.status(409).json({
                            success: false,
                            message: "Email already registered"
                        });
                    }

                    console.error(err.message);

                    return res.status(500).json({
                        success: false,
                        message: "Registration failed"
                    });
                }

                res.status(201).json({
                    success: true,
                    message: "Registration successful!",
                    customer: {
                        id: result.insertId,
                        name: cleanName,
                        email: cleanEmail,
                        role: "user"
                    }
                });
            }
        );

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Registration failed"
        });
    }
});

// =====================================
// CUSTOMER LOGIN
// =====================================

app.post("/api/customer/login", (req, res) => {
    const { email, password } = req.body;

    if (
        typeof email !== "string" ||
        typeof password !== "string" ||
        !email.trim() ||
        !password
    ) {
        return res.status(400).json({
            success: false,
            message: "Email and password required"
        });
    }

    const sql = `
        SELECT id, name, email, password, role
        FROM users
        WHERE email = ?
        LIMIT 1
    `;

    db.query(
        sql,
        [email.trim().toLowerCase()],
        async (err, results) => {

            if (err) {
                console.error(err.message);

                return res.status(500).json({
                    success: false,
                    message: "Login failed"
                });
            }

            if (!results.length || results[0].role !== "user") {
                return res.status(401).json({
                    success: false,
                    message: "Invalid email or password"
                });
            }

            const customer = results[0];

            try {
                const valid = await bcrypt.compare(
                    password,
                    customer.password
                );

                if (!valid) {
                    return res.status(401).json({
                        success: false,
                        message: "Invalid email or password"
                    });
                }

                const token = jwt.sign(
                    {
                        id: customer.id,
                        role: "user"
                    },
                    process.env.JWT_SECRET,
                    { expiresIn: "1h" }
                );

                res.json({
                    success: true,
                    message: "Customer login successful!",
                    token,
                    customer: {
                        id: customer.id,
                        name: customer.name,
                        email: customer.email,
                        role: customer.role
                    }
                });

            } catch (error) {
                res.status(500).json({
                    success: false,
                    message: "Authentication failed"
                });
            }
        }
    );
});

// =====================================
// ADMIN LOGIN
// =====================================

app.post("/api/admin/login", (req, res) => {
    const { email, password } = req.body;

    if (
        typeof email !== "string" ||
        typeof password !== "string" ||
        !email.trim() ||
        !password
    ) {
        return res.status(400).json({
            success: false,
            message: "Email and password required"
        });
    }

    db.query(
        `SELECT id, name, email, password, role
         FROM users
         WHERE email = ?
         LIMIT 1`,
        [email.trim().toLowerCase()],
        async (err, results) => {

            if (err) {
                console.error(err.message);

                return res.status(500).json({
                    success: false,
                    message: "Login failed"
                });
            }

            if (!results.length || results[0].role !== "admin") {
                return res.status(401).json({
                    success: false,
                    message: "Invalid email or password"
                });
            }

            const admin = results[0];

            try {
                const valid = await bcrypt.compare(
                    password,
                    admin.password
                );

                if (!valid) {
                    return res.status(401).json({
                        success: false,
                        message: "Invalid email or password"
                    });
                }

                const token = jwt.sign(
                    {
                        id: admin.id,
                        role: "admin"
                    },
                    process.env.JWT_SECRET,
                    { expiresIn: "1h" }
                );

                res.json({
                    success: true,
                    message: "Admin login successful!",
                    token,
                    admin: {
                        id: admin.id,
                        name: admin.name,
                        email: admin.email,
                        role: admin.role
                    }
                });

            } catch (error) {
                res.status(500).json({
                    success: false,
                    message: "Authentication failed"
                });
            }
        }
    );
});

// =====================================
// GET PRODUCTS
// =====================================

app.get("/api/products", (req, res) => {
    db.query(
        "SELECT * FROM products",
        (err, results) => {

            if (err) {
                console.error(err.message);

                return res.status(500).json({
                    success: false,
                    message: "Unable to fetch products"
                });
            }

            res.json({
                success: true,
                count: results.length,
                products: results
            });
        }
    );
});

// =====================================
// COMMON ORDER FETCH FUNCTION
// =====================================

function fetchOrders(userId, res) {

    let sql = `
        SELECT
            o.id AS order_id,
            o.customer_name,
            o.customer_email,
            o.phone,
            o.delivery_address,
            o.total_amount,
            o.status,
            o.created_at,
            oi.product_id,
            oi.quantity,
            oi.price,
            p.name AS product_name
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        LEFT JOIN products p ON oi.product_id = p.id
    `;

    const params = [];

    if (userId !== null) {
        sql += " WHERE o.user_id = ?";
        params.push(userId);
    }

    sql += " ORDER BY o.created_at DESC, o.id DESC";

    db.query(sql, params, (err, results) => {

        if (err) {
            console.error(err.message);

            return res.status(500).json({
                success: false,
                message: "Unable to fetch orders"
            });
        }

        const map = new Map();

        results.forEach(row => {

            if (!map.has(row.order_id)) {
                map.set(row.order_id, {
                    order_id: row.order_id,
                    customer_name: row.customer_name,
                    customer_email: row.customer_email,
                    phone: row.phone,
                    delivery_address: row.delivery_address,
                    total_amount: Number(row.total_amount),
                    status: row.status,
                    created_at: row.created_at,
                    items: []
                });
            }

            if (row.product_id !== null) {
                map.get(row.order_id).items.push({
                    product_id: row.product_id,
                    product_name: row.product_name,
                    quantity: row.quantity,
                    price: Number(row.price),
                    subtotal: Number(row.price) * row.quantity
                });
            }
        });

        const orders = Array.from(map.values());

        res.json({
            success: true,
            count: orders.length,
            orders
        });
    });
}

// =====================================
// ADMIN - ALL ORDERS
// =====================================

app.get("/api/orders", verifyAdmin, (req, res) => {
    fetchOrders(null, res);
});

// =====================================
// CUSTOMER - MY ORDERS
// =====================================

app.get("/api/my-orders", verifyCustomer, (req, res) => {
    fetchOrders(req.customer.id, res);
});

// =====================================
// ADMIN - SINGLE ORDER
// =====================================

app.get("/api/orders/:id", verifyAdmin, (req, res) => {

    const orderId = Number(req.params.id);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid order ID"
        });
    }

    const sql = `
        SELECT
            o.id AS order_id,
            o.customer_name,
            o.customer_email,
            o.phone,
            o.delivery_address,
            o.total_amount,
            o.status,
            o.created_at,
            oi.product_id,
            oi.quantity,
            oi.price,
            p.name AS product_name
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        LEFT JOIN products p ON oi.product_id = p.id
        WHERE o.id = ?
    `;

    db.query(sql, [orderId], (err, results) => {

        if (err) {
            return res.status(500).json({
                success: false,
                message: "Unable to fetch order"
            });
        }

        if (!results.length) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        const first = results[0];

        const order = {
            order_id: first.order_id,
            customer_name: first.customer_name,
            customer_email: first.customer_email,
            phone: first.phone,
            delivery_address: first.delivery_address,
            total_amount: Number(first.total_amount),
            status: first.status,
            created_at: first.created_at,
            items: []
        };

        results.forEach(row => {
            if (row.product_id !== null) {
                order.items.push({
                    product_id: row.product_id,
                    product_name: row.product_name,
                    quantity: row.quantity,
                    price: Number(row.price),
                    subtotal: Number(row.price) * row.quantity
                });
            }
        });

        res.json({
            success: true,
            order
        });
    });
});

// =====================================
// ADMIN - UPDATE ORDER STATUS
// =====================================

app.put("/api/orders/:id/status", verifyAdmin, (req, res) => {

    const orderId = Number(req.params.id);
    const { status } = req.body;

    const allowedStatuses = [
        "Pending",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled"
    ];

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid order ID"
        });
    }

    if (
        typeof status !== "string" ||
        !allowedStatuses.includes(status)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid order status"
        });
    }

    db.query(
        "SELECT status FROM orders WHERE id = ?",
        [orderId],
        (err, results) => {

            if (err) {
                return res.status(500).json({
                    success: false,
                    message: "Unable to check order"
                });
            }

            if (!results.length) {
                return res.status(404).json({
                    success: false,
                    message: "Order not found"
                });
            }

            const oldStatus = results[0].status;

            db.query(
                "UPDATE orders SET status = ? WHERE id = ?",
                [status, orderId],
                err => {

                    if (err) {
                        return res.status(500).json({
                            success: false,
                            message: "Unable to update status"
                        });
                    }

                    res.json({
                        success: true,
                        message: "Order status updated successfully!",
                        order_id: orderId,
                        old_status: oldStatus,
                        new_status: status
                    });
                }
            );
        }
    );
});

// =====================================
// PLACE ORDER
// =====================================

app.post("/api/orders", optionalCustomer, (req, res) => {

    const {
        customer_name,
        customer_email,
        phone,
        delivery_address,
        items
    } = req.body;

    if (
        typeof customer_name !== "string" ||
        typeof customer_email !== "string" ||
        typeof phone !== "string" ||
        typeof delivery_address !== "string" ||
        !customer_name.trim() ||
        !customer_email.trim() ||
        !phone.trim() ||
        !delivery_address.trim() ||
        !Array.isArray(items) ||
        items.length === 0
    ) {
        return res.status(400).json({
            success: false,
            message: "Please provide all customer details and cart items"
        });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer_email.trim())) {
        return res.status(400).json({
            success: false,
            message: "Invalid email address"
        });
    }

    if (!/^\d{10}$/.test(phone.trim())) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid 10-digit phone number"
        });
    }

    const quantities = new Map();

    for (const item of items) {
        const id = Number(item.product_id);
        const quantity = Number(item.quantity);

        if (
            !Number.isSafeInteger(id) ||
            id <= 0 ||
            !Number.isSafeInteger(quantity) ||
            quantity <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid product or quantity"
            });
        }

        quantities.set(
            id,
            (quantities.get(id) || 0) + quantity
        );
    }

    const productIds = [...quantities.keys()];

    db.beginTransaction(err => {

        if (err) {
            console.error(err.message);

            return res.status(500).json({
                success: false,
                message: "Unable to start order"
            });
        }

        db.query(
            `SELECT id, name, price, stock
             FROM products
             WHERE id IN (?) FOR UPDATE`,
            [productIds],
            (err, products) => {
                if (err || !products || products.length !== productIds.length) {
                    return db.rollback(() => {
                        console.error(err ? err.message : "Product unavailable");

                        res.status(400).json({
                            success: false,
                            message: "Some products are unavailable"
                        });
                    });
                }

                let total = 0;
                const orderItems = [];

                for (const product of products) {
                    const quantity = quantities.get(product.id);

                    if (Number(product.stock) < quantity) {
                        return db.rollback(() => {
                            res.status(400).json({
                                success: false,
                                message: `Insufficient stock for ${product.name}`
                            });
                        });
                    }

                    total += Number(product.price) * quantity;

                    orderItems.push({
                        product_id: product.id,
                        quantity,
                        price: Number(product.price)
                    });
                }

                const customerId = req.customer
                    ? req.customer.id
                    : null;

                const orderSql = `
                    INSERT INTO orders
                    (
                        user_id,
                        customer_name,
                        customer_email,
                        phone,
                        delivery_address,
                        total_amount,
                        status
                    )
                    VALUES (?, ?, ?, ?, ?, ?, 'Pending')
                `;

                db.query(
                    orderSql,
                    [
                        customerId,
                        customer_name.trim(),
                        customer_email.trim().toLowerCase(),
                        phone.trim(),
                        delivery_address.trim(),
                        total
                    ],
                    (err, orderResult) => {
                        if (err) {
                            return db.rollback(() => {
                                console.error(err.message);

                                res.status(500).json({
                                    success: false,
                                    message: "Unable to create order"
                                });
                            });
                        }

                        const orderId = orderResult.insertId;

                        const itemValues = orderItems.map(item => [
                            orderId,
                            item.product_id,
                            item.quantity,
                            item.price
                        ]);

                        db.query(
                            `INSERT INTO order_items
                             (order_id, product_id, quantity, price)
                             VALUES ?`,
                            [itemValues],
                            err => {
                                if (err) {
                                    return db.rollback(() => {
                                        console.error(err.message);

                                        res.status(500).json({
                                            success: false,
                                            message: "Unable to save order items"
                                        });
                                    });
                                }

                                let index = 0;

                                function updateNextStock() {
                                    if (index >= products.length) {
                                        return db.commit(err => {
                                            if (err) {
                                                return db.rollback(() => {
                                                    console.error(err.message);

                                                    res.status(500).json({
                                                        success: false,
                                                        message: "Order could not be completed"
                                                    });
                                                });
                                            }

                                            res.status(201).json({
                                                success: true,
                                                message: "Order placed successfully!",
                                                order_id: orderId,
                                                total_amount: total,
                                                status: "Pending"
                                            });
                                        });
                                    }

                                    const product = products[index];
                                    const quantity = quantities.get(product.id);

                                    db.query(
                                        `UPDATE products
                                         SET stock = stock - ?
                                         WHERE id = ?`,
                                        [quantity, product.id],
                                        err => {
                                            if (err) {
                                                return db.rollback(() => {
                                                    console.error(err.message);

                                                    res.status(500).json({
                                                        success: false,
                                                        message: "Unable to update product stock"
                                                    });
                                                });
                                            }

                                            index++;
                                            updateNextStock();
                                        }
                                    );
                                }

                                updateNextStock();
                            }
                        );
                    }
                );
            }
        );
    });
});

// =====================================
// START SERVER
// =====================================

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
}); 