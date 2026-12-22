require("dotenv").config();

const readline = require("readline");
const bcrypt = require("bcryptjs");
const db = require("./config/db");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function ask(question) {
    return new Promise(resolve => {
        rl.question(question, resolve);
    });
}

async function createAdmin() {
    try {
        const name = await ask("Enter admin name: ");
        const email = await ask("Enter admin email: ");
        const password = await ask("Create admin password: ");

        if (!name.trim() || !email.trim() || password.length < 8) {
            console.log("Enter valid details. Password must be at least 8 characters.");
            rl.close();
            db.end();
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const sql = `
            INSERT INTO users (name, email, password, role)
            VALUES (?, ?, ?, 'admin')
        `;

        db.query(
            sql,
            [name.trim(), email.trim(), hashedPassword],
            (err, result) => {
                if (err) {
                    console.log("Admin creation failed:", err.message);
                } else {
                    console.log("Admin account created successfully!");
                    console.log("Admin ID:", result.insertId);
                    console.log("Role: admin");
                }

                rl.close();
                db.end();
            }
        );

    } catch (error) {
        console.log("Error:", error.message);
        rl.close();
        db.end();
    }
}

createAdmin();