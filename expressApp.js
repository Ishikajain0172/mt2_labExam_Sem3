import express from "express";

const app = express();
const PORT = 4500;

const HOTEL_INFO = {
  name: "Grand Horizon Hotel",
  checkIn: "12:00 PM",
  checkOut: "11:00 AM",
  facilities: [
    "Free Wi-Fi",
    "Rooftop Pool",
    "24/7 Front Desk",
    "Complimentary Breakfast",
    "Airport Shuttle",
  ],
};

let rooms = [
  {
    id: 1,
    name: "Cozy Standard",
    type: "Standard",
    view: "City View",
    pricePerNight: 2500,
    roomsLeft: 6,
  },
  {
    id: 2,
    name: "Royal Deluxe",
    type: "Deluxe",
    view: "Sea View",
    pricePerNight: 4500,
    roomsLeft: 0,
  },
  {
    id: 3,
    name: "Garden Standard",
    type: "Standard",
    view: "Garden View",
    pricePerNight: 2800,
    roomsLeft: 4,
  },
];

// Logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.originalUrl}`);
  next();
});

// Parse JSON bodies
app.use(express.json());

// Q1: HTML routes
app.get("/", (req, res) => {
  res.status(200).send(`
    <!doctype html>
    <html>
      <head><title>${HOTEL_INFO.name}</title></head>
      <body>
        <h1>Welcome to ${HOTEL_INFO.name}</h1>
        <p>Manage room types via the REST API or view <a href="/facilities">facilities</a>.</p>
      </body>
    </html>
  `);
});

app.get("/facilities", (req, res) => {
  const items = HOTEL_INFO.facilities.map((f) => `<li>${f}</li>`).join("");
  res.status(200).send(`
    <!doctype html>
    <html>
      <head><title>Facilities - ${HOTEL_INFO.name}</title></head>
      <body>
        <h1>${HOTEL_INFO.name}</h1>
        <p><strong>Check-in:</strong> ${HOTEL_INFO.checkIn}</p>
        <p><strong>Check-out:</strong> ${HOTEL_INFO.checkOut}</p>
        <h2>Facilities</h2>
        <ul>${items}</ul>
      </body>
    </html>
  `);
});

// Q2: JSON routes (/rooms/available MUST come before /rooms/:id)
app.get("/rooms", (req, res) => {
  res.status(200).json(rooms);
});

app.get("/rooms/available", (req, res) => {
  const available = rooms.filter((r) => r.roomsLeft > 0);
  res.status(200).json(available);
});

app.get("/rooms/:id", (req, res) => {
  const id = Number(req.params.id);
  const room = rooms.find((r) => r.id === id);
  if (!room) {
    return res.status(404).json({ error: `Room with id ${id} not found` });
  }
  res.status(200).json(room);
});

// Q3: Add, update, delete rooms
app.post("/rooms", (req, res) => {
  const { id, name, type, view, pricePerNight, roomsLeft } = req.body ?? {};

  const hasMissingField =
    id === undefined ||
    !name ||
    !type ||
    !view ||
    pricePerNight === undefined ||
    roomsLeft === undefined;

  if (hasMissingField) {
    return res.status(400).json({ error: "All room fields are required" });
  }

  if (typeof pricePerNight !== "number" || Number.isNaN(pricePerNight) || pricePerNight <= 0) {
    return res.status(400).json({ error: "pricePerNight must be a positive number" });
  }

  if (rooms.some((r) => r.id === id)) {
    return res.status(409).json({ error: `Room with id ${id} already exists` });
  }

  const newRoom = { id, name, type, view, pricePerNight, roomsLeft };
  rooms.push(newRoom);
  res.status(201).json({ message: "Room added successfully", room: newRoom });
});

app.put("/rooms/:id", (req, res) => {
  const id = Number(req.params.id);
  const index = rooms.findIndex((r) => r.id === id);
  if (index === -1) {
    return res.status(404).json({ error: `Room with id ${id} not found` });
  }

  const { name, type, view, pricePerNight, roomsLeft } = req.body ?? {};
  const current = rooms[index];

  const updatedRoom = {
    ...current,
    ...(name !== undefined ? { name } : {}),
    ...(type !== undefined ? { type } : {}),
    ...(view !== undefined ? { view } : {}),
    ...(pricePerNight !== undefined ? { pricePerNight } : {}),
    ...(roomsLeft !== undefined ? { roomsLeft } : {}),
    id: current.id, // preserve id
  };

  rooms[index] = updatedRoom;
  res.status(200).json({ message: "Room updated successfully", room: updatedRoom });
});

app.delete("/rooms/:id", (req, res) => {
  const id = Number(req.params.id);
  const index = rooms.findIndex((r) => r.id === id);
  if (index === -1) {
    return res.status(404).json({ error: `Room with id ${id} not found` });
  }

  const [deleted] = rooms.splice(index, 1);
  res.status(200).json({ message: "Room deleted successfully", room: deleted });
});

// Q4: Unknown route 404
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Q4: Error-handling middleware (invalid JSON -> 400, otherwise -> 500)
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON in request body" });
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`Express Server running at http://localhost:${PORT}`);
});
