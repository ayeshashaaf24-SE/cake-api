const express = require("express");
const cors = require("cors");
const { MongoClient } = require("mongodb");

const app = express();
app.use(cors());
app.use(express.json());

// Connection string Render ke Environment Variable (MONGO_URI) se aayegi
const client = new MongoClient(process.env.MONGO_URI);
let db;

app.get("/", (req, res) => res.send("Cake API chal rahi hai"));

// Sab cakes lena
app.get("/api/cakes", async (req, res) => {
  const cakes = await db.collection("cakes").find().toArray();
  res.json(cakes);
});

// Naya cake add karna (name, price, description, imageUrl)
app.post("/api/cakes", async (req, res) => {
  const result = await db.collection("cakes").insertOne(req.body);
  res.json({ success: true, id: result.insertedId });
});

// Sab orders lena
app.get("/api/orders", async (req, res) => {
  const orders = await db.collection("orders").find().toArray();
  res.json(orders);
});

// Naya order save karna
app.post("/api/orders", async (req, res) => {
  const order = { ...req.body, createdAt: new Date() };
  const result = await db.collection("orders").insertOne(order);
  res.json({ success: true, id: result.insertedId });
});

client
  .connect()
  .then(() => {
    db = client.db("cakedb");
    const port = process.env.PORT || 3000;
    app.listen(port, () => console.log("Server chal gaya, port " + port));
  })
  .catch((err) => console.error("MongoDB connect nahi hua:", err));
