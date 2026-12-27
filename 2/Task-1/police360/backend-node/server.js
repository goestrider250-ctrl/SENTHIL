
const express = require("express");
const mysql = require("mysql2/promise");
require("dotenv").config();

const app = express();

app.use(express.json());

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT),
  ssl: {
    rejectUnauthorized: true
  }
});

app.get("/", (req, res) => {
  res.send("POLICE360 Node.js Backend Connected!");
});

app.get("/api/test-db", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT 1 AS connection");

    res.json({
      message: "TiDB Database Connected Successfully!",
      result: rows
    });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({
      message: "Database Connection Failed",
      error: error.message
    });
  }
});

app.listen(5001, () => {
  console.log("Server running at http://localhost:5001");
});
