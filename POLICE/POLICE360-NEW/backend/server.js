const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());

// Home API
app.get("/", (req, res) => {
    res.send("POLICE360 Backend Running Successfully");
});

// Test API
app.get("/api/test", (req, res) => {
    res.json({
        message: "POLICE360 API Working Successfully"
    });
});

// Database Test API
app.get("/api/db-test", (req, res) => {
    db.query("SELECT 1", (err, result) => {
        if (err) {
            return res.status(500).json({
                message: "Database Connection Failed",
                error: err.message
            });
        }

        res.json({
            message: "MySQL Database Connected Successfully!"
        });
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});