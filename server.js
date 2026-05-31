require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

const app = express();
app.use(express.json());

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log("mongodb connected"))
  .catch((err) => console.error("mongodb error:", err));

const eventSchema = new mongoose.Schema({
  event: String,
  properties: mongoose.Schema.Types.Mixed,
  timestamp: String,
  receivedAt: { type: Date, default: Date.now },
});

const Event = mongoose.model("Event", eventSchema);

app.get("/", (req, res) => {
  res.redirect("/dashboard");
});

app.get("/dashboard", (req, res) => {
  res.sendFile(path.join(__dirname, "dashboard.html"));
});

app.post("/capture", async (req, res) => {
  try {
    await Event.create(req.body);
    res.json({ status: "ok" });
  } catch (e) {
    console.error("capture error:", e.message);
    res.status(500).json({ status: "error" });
  }
});

app.get("/events", async (req, res) => {
  try {
    const events = await Event.find().sort({ receivedAt: -1 }).limit(500);
    res.json(events);
  } catch (e) {
    res.status(500).json({ status: "error" });
  }
});

app.get("/stats", async (req, res) => {
  try {
    const total = await Event.countDocuments();
    const byEvent = await Event.aggregate([
      { $group: { _id: "$event", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    const uniqueUsers = await Event.distinct("properties.distinct_id");
    res.json({ total, byEvent, uniqueUsers: uniqueUsers.length });
  } catch (e) {
    res.status(500).json({ status: "error" });
  }
});

app.listen(process.env.PORT || 4000, () =>
  console.log("analytics server running"),
);
