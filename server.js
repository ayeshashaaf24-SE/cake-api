const express = require("express");
const cors = require("cors");
const { MongoClient } = require("mongodb");

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));

const client = new MongoClient(process.env.MONGO_URI);
const db = client.db("cakedb");

app.get("/", (req, res) => res.send("Cake API chal rahi hai"));

app.get("/api/cakes", async (req, res) => {
  try {
    res.json(await db.collection("cakes").find().toArray());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Cakes load nahi hue" });
  }
});

app.post("/api/orders", async (req, res) => {
  const order = req.body;
  if (!order || Array.isArray(order) || Object.keys(order).length === 0) {
    return res.status(400).json({ error: "Order khali hai" });
  }
  try {
    const { _id, ...data } = order;
    const result = await db.collection("orders").insertOne({ ...data, createdAt: new Date() });
    res.status(201).json({ success: true, id: result.insertedId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Order save nahi hua" });
  }
});

module.exports = app;
