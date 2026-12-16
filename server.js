const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));

const client = new MongoClient(process.env.MONGO_URI);
const db = client.db("cakedb");

// ---------- Admin key check ----------
function requireAdmin(req, res, next) {
  const expected = process.env.ADMIN_KEY || "";
  const given = String(req.get("x-admin-key") || "");
  if (!expected) {
    return res.status(500).json({ error: "ADMIN_KEY server par set nahi hai" });
  }
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: "Admin key galat hai" });
  }
  next();
}

// ---------- Cake input validation ----------
function cleanCake(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const name = String(body.name || "").trim();
  const price = Number(body.price);
  if (!name || !Number.isFinite(price) || price < 0) return null;
  return {
    name,
    price,
    description: String(body.description || "").trim(),
    image: String(body.image || "").trim(),
  };
}

app.get("/", (req, res) => res.send("Cake API chal rahi hai"));

// ---------- Cakes ----------
app.get("/api/cakes", async (req, res) => {
  try {
    res.json(await db.collection("cakes").find().toArray());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Cakes load nahi hue" });
  }
});

app.post("/api/cakes", requireAdmin, async (req, res) => {
  const cake = cleanCake(req.body);
  if (!cake) return res.status(400).json({ error: "Naam aur sahi price zaroori hain" });
  try {
    const result = await db.collection("cakes").insertOne({ ...cake, createdAt: new Date() });
    res.status(201).json({ _id: result.insertedId, ...cake });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Cake save nahi hua" });
  }
});

app.put("/api/cakes/:id", requireAdmin, async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: "Galat id" });
  const cake = cleanCake(req.body);
  if (!cake) return res.status(400).json({ error: "Naam aur sahi price zaroori hain" });
  try {
    const result = await db
      .collection("cakes")
      .updateOne({ _id: new ObjectId(req.params.id) }, { $set: cake });
    if (result.matchedCount === 0) return res.status(404).json({ error: "Cake nahi mila" });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Cake update nahi hua" });
  }
});

app.delete("/api/cakes/:id", requireAdmin, async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: "Galat id" });
  try {
    const result = await db.collection("cakes").deleteOne({ _id: new ObjectId(req.params.id) });
    if (result.deletedCount === 0) return res.status(404).json({ error: "Cake nahi mila" });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Cake delete nahi hua" });
  }
});

// ---------- Orders ----------
app.get("/api/orders", requireAdmin, async (req, res) => {
  try {
    res.json(await db.collection("orders").find().sort({ createdAt: -1 }).toArray());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Orders load nahi hue" });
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
