const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");
require("dotenv").config();

const app = express();
const PORT = Number(process.env.PORT) || 5001;

app.use(cors());
app.use(express.json());

// DATABASE CONNECTION (TiDB / MySQL)
const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT) || 4000,
  ssl: {
    rejectUnauthorized: true,
  },
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// HELPERS
function errorResponse(res, error, status = 500) {
  const message = error instanceof Error ? error.message : String(error);
  return res.status(status).json({ error: message });
}

function formatDateValue(value) {
  if (!value) return value;
  if (value instanceof Date) {
    return value.toISOString().replace("T", " ").slice(0, 19);
  }
  return String(value);
}

function getRiskLevel(count) {
  if (count >= 25) return "Critical";
  if (count >= 15) return "High";
  if (count >= 8) return "Medium";
  return "Low";
}

function getPrediction(count) {
  if (count >= 15) return "High Risk";
  if (count >= 8) return "Moderate Risk";
  return "Low Risk";
}

async function getLocationCoordinates(location) {
  try {
    const query = encodeURIComponent(
      `${String(location).trim()}, Tamil Nadu, India`
    );
    const url = `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`;

    const response = await fetch(url, {
      headers: { "User-Agent": "POLICE360-Hackathon/1.0" },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`Nominatim HTTP ${response.status}`);
    }

    const data = await response.json();
    if (Array.isArray(data) && data.length > 0) {
      return {
        latitude: Number(data[0].lat),
        longitude: Number(data[0].lon),
      };
    }
  } catch (err) {
    console.error("Location Error:", err.message);
  }

  return { latitude: null, longitude: null };
}

async function getSosCoordinates(location) {
  const text = String(location || "").trim();

  let gps = text.match(
    /Latitude\s*:\s*(-?\d+(?:\.\d+)?).*?Longitude\s*:\s*(-?\d+(?:\.\d+)?)/i
  );

  if (!gps) {
    gps = text.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
  }

  if (gps) {
    const latitude = Number(gps[1]);
    const longitude = Number(gps[2]);

    if (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    ) {
      return { latitude, longitude };
    }
  }

  return getLocationCoordinates(text);
}

// =================================
// HOME & HEALTH CHECK
// =================================

app.get("/", (req, res) => {
  res.json({ message: "POLICE360 Node.js Backend Running Successfully" });
});

app.get("/api/test-db", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT 1 AS connection");
    res.json({
      message: "TiDB Database Connected Successfully!",
      result: rows,
    });
  } catch (error) {
    console.error("DB Test Error:", error.message);
    res.status(500).json({
      message: "Database Connection Failed",
      error: error.message,
    });
  }
});

// =================================
// DASHBOARD
// =================================

app.get("/api/dashboard", async (req, res) => {
  try {
    const [
      [[crimeRow]],
      [[cyberRow]],
      [[womenRow]],
      [[trafficRow]],
    ] = await Promise.all([
      db.query("SELECT COUNT(*) AS total FROM crime_reports"),
      db.query("SELECT COUNT(*) AS total FROM cybercrime_reports"),
      db.query("SELECT COUNT(*) AS total FROM women_safety"),
      db.query("SELECT COUNT(*) AS total FROM traffic_reports"),
    ]);

    res.json({
      crime: crimeRow.total,
      cybercrime: cyberRow.total,
      women: womenRow.total,
      traffic: trafficRow.total,
    });
  } catch (error) {
    errorResponse(res, error);
  }
});

// =================================
// NEAREST POLICE STATION
// =================================

app.get("/api/nearest-police-station", async (req, res) => {
  const latitude = Number(req.query.latitude);
  const longitude = Number(req.query.longitude);

  if (
    req.query.latitude === undefined ||
    req.query.longitude === undefined ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return errorResponse(res, "Latitude and longitude are required", 400);
  }

  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return errorResponse(res, "Invalid latitude or longitude", 400);
  }

  try {
    const query = `
      [out:json][timeout:20];
      (
        node["amenity"="police"](around:10000,${latitude},${longitude});
        way["amenity"="police"](around:10000,${latitude},${longitude});
        relation["amenity"="police"](around:10000,${latitude},${longitude});
      );
      out center tags;
    `;

    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "POLICE360/1.0",
      },
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.timeout(25000),
    });

    if (!response.ok) {
      throw new Error(`Overpass API HTTP ${response.status}`);
    }

    const payload = await response.json();
    const stations = payload.elements || [];

    if (stations.length === 0) {
      return errorResponse(res, "No police station found within 10 km", 404);
    }

    const toRad = (deg) => (deg * Math.PI) / 180;
    const distanceKm = (stationLat, stationLon) => {
      const earthRadius = 6371.0;
      const lat1 = toRad(latitude);
      const lat2 = toRad(stationLat);
      const deltaLat = toRad(stationLat - latitude);
      const deltaLon = toRad(stationLon - longitude);

      const value =
        Math.sin(deltaLat / 2) ** 2 +
        Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

      return 2 * earthRadius * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
    };

    const getStationCoords = (station) => {
      if (station.lat !== undefined && station.lon !== undefined) {
        return { lat: Number(station.lat), lon: Number(station.lon) };
      }
      if (
        station.center &&
        station.center.lat !== undefined &&
        station.center.lon !== undefined
      ) {
        return {
          lat: Number(station.center.lat),
          lon: Number(station.center.lon),
        };
      }
      return null;
    };

    let nearest = null;
    let nearestDistance = Infinity;
    let nearestCoords = null;

    for (const station of stations) {
      const coords = getStationCoords(station);
      if (!coords) continue;

      const dist = distanceKm(coords.lat, coords.lon);
      if (dist < nearestDistance) {
        nearest = station;
        nearestDistance = dist;
        nearestCoords = coords;
      }
    }

    if (!nearest || !nearestCoords) {
      return errorResponse(res, "Police station coordinates are unavailable", 404);
    }

    const tags = nearest.tags || {};
    res.json({
      name: tags.name || "Nearby Police Station",
      distance_km: Number(nearestDistance.toFixed(2)),
      maps_url: `https://www.google.com/maps/search/?api=1&query=${nearestCoords.lat},${nearestCoords.lon}`,
    });
  } catch (error) {
    errorResponse(
      res,
      `Police station service is temporarily unavailable: ${error.message}`,
      502
    );
  }
});

// =================================
// CRIME ANALYSIS
// =================================

app.post("/api/crime", async (req, res) => {
  const { crime_type, description, location } = req.body || {};

  if (!crime_type || !description || !location) {
    return errorResponse(res, "All fields are required", 400);
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [areas] = await conn.query(
      "SELECT id, crime_count FROM crime_locations WHERE area_name = ?",
      [location]
    );

    if (areas.length > 0) {
      const area = areas[0];
      const newCount = Number(area.crime_count) + 1;
      const risk = getRiskLevel(newCount);

      await conn.query(
        "UPDATE crime_locations SET crime_count = ?, risk_level = ? WHERE id = ?",
        [newCount, risk, area.id]
      );
    } else {
      const { latitude, longitude } = await getLocationCoordinates(location);

      await conn.query(
        `INSERT INTO crime_locations
         (area_name, crime_count, risk_level, latitude, longitude)
         VALUES (?, ?, ?, ?, ?)`,
        [location, 1, "Low", latitude, longitude]
      );
    }

    await conn.query(
      `INSERT INTO crime_reports
       (crime_type, description, location, status)
       VALUES (?, ?, ?, ?)`,
      [crime_type, description, location, "Pending"]
    );

    await conn.commit();
    res.status(201).json({ message: "Crime Report Added Successfully" });
  } catch (error) {
    await conn.rollback();
    errorResponse(res, error);
  } finally {
    conn.release();
  }
});

app.get("/api/crime-alerts", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, crime_type, description, location, status, reported_date
       FROM crime_reports
       ORDER BY id DESC`
    );

    res.json(
      rows.map((item) => ({
        ...item,
        reported_date: formatDateValue(item.reported_date),
      }))
    );
  } catch (error) {
    errorResponse(res, error);
  }
});

app.put("/api/crime-status/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};

  if (!["Pending", "Under Investigation", "Resolved"].includes(status)) {
    return errorResponse(res, "Invalid status", 400);
  }

  try {
    const [result] = await db.query(
      "UPDATE crime_reports SET status = ? WHERE id = ?",
      [status, id]
    );

    if (result.affectedRows === 0) {
      return errorResponse(res, "Crime report not found", 404);
    }

    res.json({ message: "Crime Status Updated" });
  } catch (error) {
    errorResponse(res, error);
  }
});

app.get("/api/crime-locations", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT area_name, crime_count, risk_level, latitude, longitude
       FROM crime_locations
       ORDER BY crime_count DESC`
    );

    res.json(rows);
  } catch (error) {
    errorResponse(res, error);
  }
});

app.get("/api/crime-prediction", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT area_name, crime_count, risk_level, latitude, longitude
       FROM crime_locations
       ORDER BY crime_count DESC`
    );

    res.json(
      rows.map((item) => ({
        ...item,
        prediction: getPrediction(Number(item.crime_count)),
      }))
    );
  } catch (error) {
    errorResponse(res, error);
  }
});

// =================================
// CYBERCRIME MANAGEMENT
// =================================

app.post("/api/cybercrime", async (req, res) => {
  const { url, threat_type, description } = req.body || {};

  if (!url || !threat_type || !description) {
    return errorResponse(res, "All fields are required", 400);
  }

  try {
    await db.query(
      `INSERT INTO cybercrime_reports (url, threat_type, description)
       VALUES (?, ?, ?)`,
      [url, threat_type, description]
    );

    res.status(201).json({ message: "Cybercrime Report Added Successfully" });
  } catch (error) {
    errorResponse(res, error);
  }
});

app.get("/api/cybercrime", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, url, threat_type, description, status, created_at
       FROM cybercrime_reports
       ORDER BY id DESC`
    );

    res.json(
      rows.map((item) => ({
        ...item,
        created_at: item.created_at ? formatDateValue(item.created_at) : item.created_at,
      }))
    );
  } catch (error) {
    errorResponse(res, error);
  }
});

app.put("/api/cybercrime/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { url, threat_type, description, status } = req.body || {};

  if (!url || !threat_type || !description) {
    return errorResponse(res, "All fields are required", 400);
  }

  if (!["Pending", "Under Investigation", "Resolved"].includes(status)) {
    return errorResponse(res, "Invalid status", 400);
  }

  try {
    const [result] = await db.query(
      `UPDATE cybercrime_reports
       SET url = ?, threat_type = ?, description = ?, status = ?
       WHERE id = ?`,
      [url, threat_type, description, status, id]
    );

    if (result.affectedRows === 0) {
      return errorResponse(res, "Cybercrime report not found", 404);
    }

    res.json({ message: "Cybercrime Report Updated" });
  } catch (error) {
    errorResponse(res, error);
  }
});

app.delete("/api/cybercrime/:id", async (req, res) => {
  const id = Number(req.params.id);

  try {
    const [result] = await db.query(
      "DELETE FROM cybercrime_reports WHERE id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return errorResponse(res, "Cybercrime report not found", 404);
    }

    res.json({ message: "Cybercrime Report Deleted" });
  } catch (error) {
    errorResponse(res, error);
  }
});

// =================================
// WOMEN SAFETY MANAGEMENT
// =================================

app.get("/api/women-safety", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM women_safety ORDER BY id DESC"
    );

    res.json(
      rows.map((item) => ({
        ...item,
        created_at: item.created_at ? formatDateValue(item.created_at) : item.created_at,
      }))
    );
  } catch (error) {
    errorResponse(res, error);
  }
});

app.post("/api/women-safety", async (req, res) => {
  const { name, phone, location } = req.body || {};

  if (!name || !phone || !location) {
    return errorResponse(res, "All fields are required", 400);
  }

  try {
    const { latitude, longitude } = await getSosCoordinates(location);

    await db.query(
      `INSERT INTO women_safety
       (name, phone, location, emergency_status, latitude, longitude)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, phone, location, "Active", latitude, longitude]
    );

    res.status(201).json({
      message: "Women Safety Report Added",
      latitude,
      longitude,
    });
  } catch (error) {
    errorResponse(res, error);
  }
});

app.put("/api/women-safety/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { name, phone, location, emergency_status } = req.body || {};

  if (!name || !phone || !location) {
    return errorResponse(res, "All fields are required", 400);
  }

  if (!["Active", "Resolved"].includes(emergency_status)) {
    return errorResponse(res, "Invalid emergency status", 400);
  }

  try {
    const { latitude, longitude } = await getSosCoordinates(location);

    const [result] = await db.query(
      `UPDATE women_safety
       SET name = ?, phone = ?, location = ?, emergency_status = ?, latitude = ?, longitude = ?
       WHERE id = ?`,
      [name, phone, location, emergency_status, latitude, longitude, id]
    );

    if (result.affectedRows === 0) {
      return errorResponse(res, "Alert not found", 404);
    }

    res.json({
      message: "Women Safety Report Updated",
      latitude,
      longitude,
    });
  } catch (error) {
    errorResponse(res, error);
  }
});

app.delete("/api/women-safety/:id", async (req, res) => {
  const id = Number(req.params.id);

  try {
    const [result] = await db.query(
      "DELETE FROM women_safety WHERE id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return errorResponse(res, "Alert not found", 404);
    }

    res.json({ message: "Women Safety Report Deleted" });
  } catch (error) {
    errorResponse(res, error);
  }
});

// =================================
// TRAFFIC MANAGEMENT
// =================================

app.post("/api/traffic", async (req, res) => {
  const { vehicle_number, issue_type, description, location } = req.body || {};

  if (!vehicle_number || !issue_type || !description || !location) {
    return errorResponse(res, "All fields are required", 400);
  }

  try {
    await db.query(
      `INSERT INTO traffic_reports
       (vehicle_number, issue_type, description, location, status)
       VALUES (?, ?, ?, ?, ?)`,
      [vehicle_number, issue_type, description, location, "Pending"]
    );

    res.status(201).json({ message: "Traffic Report Added" });
  } catch (error) {
    errorResponse(res, error);
  }
});

app.get("/api/traffic", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM traffic_reports ORDER BY id DESC"
    );

    res.json(
      rows.map((item) => ({
        ...item,
        created_at: item.created_at ? formatDateValue(item.created_at) : item.created_at,
      }))
    );
  } catch (error) {
    errorResponse(res, error);
  }
});

app.put("/api/traffic/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};

  if (!["Pending", "Under Investigation", "Resolved"].includes(status)) {
    return errorResponse(res, "Invalid status", 400);
  }

  try {
    const [result] = await db.query(
      "UPDATE traffic_reports SET status = ? WHERE id = ?",
      [status, id]
    );

    if (result.affectedRows === 0) {
      return errorResponse(res, "Traffic report not found", 404);
    }

    res.json({ message: "Traffic Status Updated" });
  } catch (error) {
    errorResponse(res, error);
  }
});

// =================================
// OFFICER MANAGEMENT
// =================================

app.get("/api/officers", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM officers ORDER BY id DESC");
    res.json(rows);
  } catch (error) {
    errorResponse(res, error);
  }
});

app.post("/api/officers", async (req, res) => {
  const { officer_id, name, officer_rank, rank, district } = req.body || {};
  const finalRank = officer_rank || rank;

  if (!officer_id || !name || !finalRank || !district) {
    return errorResponse(res, "All fields are required", 400);
  }

  try {
    await db.query(
      `INSERT INTO officers (officer_id, name, officer_rank, district)
       VALUES (?, ?, ?, ?)`,
      [officer_id, name, finalRank, district]
    );

    res.status(201).json({ message: "Officer Added" });
  } catch (error) {
    errorResponse(res, error);
  }
});

app.put("/api/officers/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { officer_id, name, officer_rank, rank, district } = req.body || {};
  const finalRank = officer_rank || rank;

  if (!officer_id || !name || !finalRank || !district) {
    return errorResponse(res, "All fields are required", 400);
  }

  try {
    const [result] = await db.query(
      `UPDATE officers
       SET officer_id = ?, name = ?, officer_rank = ?, district = ?
       WHERE id = ?`,
      [officer_id, name, finalRank, district, id]
    );

    if (result.affectedRows === 0) {
      return errorResponse(res, "Officer not found", 404);
    }

    res.json({ message: "Officer Updated" });
  } catch (error) {
    errorResponse(res, error);
  }
});

app.delete("/api/officers/:id", async (req, res) => {
  const id = Number(req.params.id);

  try {
    const [result] = await db.query("DELETE FROM officers WHERE id = ?", [id]);

    if (result.affectedRows === 0) {
      return errorResponse(res, "Officer not found", 404);
    }

    res.json({ message: "Officer Deleted" });
  } catch (error) {
    errorResponse(res, error);
  }
});

// =================================
// DAILY INTELLIGENCE REPORT
// =================================

app.get("/api/daily-report", async (req, res) => {
  try {
    const [
      [[crimeRow]],
      [[cyberRow]],
      [[womenRow]],
      [[trafficRow]],
      [highRisk],
    ] = await Promise.all([
      db.query(
        "SELECT COUNT(*) AS total FROM crime_reports WHERE DATE(reported_date) = CURDATE()"
      ),
      db.query(
        "SELECT COUNT(*) AS total FROM cybercrime_reports WHERE DATE(created_at) = CURDATE()"
      ),
      db.query(
        "SELECT COUNT(*) AS total FROM women_safety WHERE DATE(created_at) = CURDATE()"
      ),
      db.query(
        "SELECT COUNT(*) AS total FROM traffic_reports WHERE DATE(created_at) = CURDATE()"
      ),
      db.query(
        `SELECT area_name, crime_count, risk_level, latitude, longitude
         FROM crime_locations
         WHERE risk_level IN ('High', 'Critical')
         ORDER BY crime_count DESC`
      ),
    ]);

    res.json({
      date: new Date().toLocaleDateString("en-IN"),
      crime: crimeRow.total,
      cybercrime: cyberRow.total,
      women: womenRow.total,
      traffic: trafficRow.total,
      high_risk_locations: highRisk,
    });
  } catch (error) {
    errorResponse(res, error);
  }
});

app.listen(PORT, () => {
  console.log(`POLICE360 Node.js server running at http://localhost:${PORT}`);
});
