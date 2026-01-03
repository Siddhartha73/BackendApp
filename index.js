const express = require("express");
const jwt = require("jsonwebtoken");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

const JWT_SECRET = process.env.JWT_SECRET;
const DEVICE_TOKEN = process.env.DEVICE_TOKEN;

let deviceState = {
  immobilized: false,
  speed: 0,
  brake: 0,
  lastSeen: Date.now()
};

/* ================= USER LOGIN ================= */

app.post("/api/login", (req, res) => {
  const { pin } = req.body;

  if (pin !== "1234") {
    return res.status(401).json({ error: "Invalid PIN" });
  }

  const token = jwt.sign({ user: "owner" }, JWT_SECRET, {
    expiresIn: "7d"
  });

  res.json({ token });
});

/* ================= COMMAND FROM APP ================= */

app.post("/api/command", (req, res) => {
  try {
    const auth = req.headers.authorization.split(" ")[1];
    jwt.verify(auth, JWT_SECRET);

    deviceState.immobilized = req.body.immobilized;
    res.json({ status: "Command sent" });
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
});

/* ================= DEVICE POLLING ================= */

app.get("/api/device/command", (req, res) => {
  if (req.headers["device-token"] !== DEVICE_TOKEN) {
    return res.status(401).json({ error: "Invalid device" });
  }

  res.json({
    immobilized: deviceState.immobilized
  });
});

/* ================= DEVICE TELEMETRY ================= */

app.post("/api/device/telemetry", (req, res) => {
  if (req.headers["device-token"] !== DEVICE_TOKEN) {
    return res.status(401).json({ error: "Invalid device" });
  }

  deviceState.speed = req.body.speed;
  deviceState.brake = req.body.brake;
  deviceState.lastSeen = Date.now();

  res.json({ status: "Telemetry received" });
});

/* ================= APP STATUS ================= */

app.get("/api/status", (req, res) => {
  try {
    const auth = req.headers.authorization.split(" ")[1];
    jwt.verify(auth, JWT_SECRET);

    res.json(deviceState);
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
});

app.listen(process.env.PORT || 3000, () =>
  console.log("Backend running")
);
