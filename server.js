require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const app = express();
const fs = require("fs");
const path = require("path");

app.use(express.json());

//db
mongoose.connect(process.env.MONGODB_URI);

const eventSchema = new mongoose.Schema({
  event: String,
  properties: mongoose.Schema.Types.Mixed,
  timestamp: String,
  receivedAt: { type: Date, default: Date.now },
});

const Event = mongoose.model("Event", eventSchema);

//routes
app.post("/capture", async (req, res) => {
  try {
    await Event.create(req.body);
    res.json({ status: "ok" });
  } catch (e) {
    res.status(500).json({ status: "error" });
  }
});

app.get("/events", async (req, res) => {
  const events = await Event.find().sort({ receivedAt: -1 }).limit(500);
  res.json(events);
});

app.get("/stats", async (req, res) => {
  const total = await Event.countDocuments();
  const byEvent = await Event.aggregate([
    { $group: { _id: "$event", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  const uniqueUsers = await Event.distinct("properties.distinct_id");
  res.json({ total, byEvent, uniqueUsers: uniqueUsers.length });
});

//dashboard route
app.get("/dashboard", (req, res) => {
  res.sendFile(path.join(__dirname, "dashboard.html"));
});

app.listen(process.env.PORT || 4000, () =>
  console.log("analytics server running"),
);
