require("dotenv").config();

const bcrypt = require("bcryptjs");
const readline = require("readline");
const db = require("./config/db");

const promiseDB = db.promise();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

rl.question("Enter your new admin password: ", async (password) => {
    try {
        if (!password || password.length < 8) {
            console.log("Password must contain at least 8 characters.");
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const [result] = await promiseDB.query(
            `UPDATE users
             SET password = ?
             WHERE email = ? AND role = 'admin'`,
            [hashedPassword, "vasikaran1775@gmail.com"]
        );

        if (result.affectedRows === 1) {
            console.log("Admin password updated successfully!");
        } else {
            console.log("Admin account not found. Check email.");
        }

    } catch (error) {
        console.log("Error:", error.message);
    } finally {
        rl.close();
        process.exit();
    }
});