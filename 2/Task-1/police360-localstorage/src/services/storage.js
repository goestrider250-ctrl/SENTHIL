// Centralized localStorage data layer for POLICE360 (no backend required)

export const STORAGE_KEYS = {
  crimeReports: "police360_crime_reports",
  crimeLocations: "police360_crime_locations",
  cybercrimeReports: "police360_cybercrime_reports",
  womenSafety: "police360_women_safety",
  trafficReports: "police360_traffic_reports",
  officers: "police360_officers",
  seeded: "police360_seeded",
};

export const DATA_CHANGED_EVENT = "police360:data-changed";

// Tamil Nadu district & locality coordinates for client-side geocoding
const TAMIL_NADU_COORDS = {
  ariyalur: [11.1401, 79.0786],
  chengalpattu: [12.6919, 79.9765],
  chennai: [13.0827, 80.2707],
  "t nagar": [13.0418, 80.2341],
  "t. nagar": [13.0418, 80.2341],
  adyar: [13.0012, 80.2565],
  "anna nagar": [13.085, 80.2101],
  velachery: [12.9815, 80.218],
  tambaram: [12.9249, 80.1],
  mylapore: [13.0339, 80.2619],
  guindy: [13.0067, 80.2206],
  coimbatore: [11.0168, 76.9558],
  gandhipuram: [11.0183, 76.968],
  rs_puram: [11.0085, 76.951],
  "rs puram": [11.0085, 76.951],
  cuddalore: [11.748, 79.7714],
  dharmapuri: [12.1211, 78.1582],
  dindigul: [10.3673, 77.9803],
  erode: [11.341, 77.7172],
  kallakurichi: [11.7384, 78.9639],
  kancheepuram: [12.8342, 79.7036],
  kanchipuram: [12.8342, 79.7036],
  kanniyakumari: [8.0883, 77.5385],
  kanyakumari: [8.0883, 77.5385],
  nagercoil: [8.1833, 77.4119],
  karur: [10.9601, 78.0766],
  krishnagiri: [12.5186, 78.2137],
  hosur: [12.7409, 77.8253],
  madurai: [9.9252, 78.1198],
  mayiladuthurai: [11.1018, 79.6522],
  nagapattinam: [10.7672, 79.8449],
  namakkal: [11.2189, 78.1674],
  nilgiris: [11.4102, 76.695],
  ooty: [11.4102, 76.695],
  perambalur: [11.2342, 78.882],
  pudukkottai: [10.3833, 78.8001],
  ramanathapuram: [9.3639, 78.8395],
  ranipet: [12.9277, 79.333],
  salem: [11.6643, 78.146],
  sivaganga: [9.8433, 78.4809],
  tenkasi: [8.9594, 77.3152],
  thanjavur: [10.787, 79.1378],
  theni: [10.0104, 77.4768],
  thoothukudi: [8.7642, 78.1348],
  tuticorin: [8.7642, 78.1348],
  tiruchirappalli: [10.7905, 78.7047],
  trichy: [10.7905, 78.7047],
  tirunelveli: [8.7139, 77.7567],
  tirupathur: [12.495, 78.5678],
  tiruppur: [11.1085, 77.3411],
  tiruvallur: [13.1439, 79.9089],
  tiruvannamalai: [12.2253, 79.0747],
  tiruvarur: [10.7661, 79.6344],
  vellore: [12.9165, 79.1325],
  viluppuram: [11.9401, 79.4861],
  virudhunagar: [9.568, 77.9624],
};

// Built-in police stations across Tamil Nadu for client-side nearest-station lookup
const POLICE_STATIONS = [
  { name: "T. Nagar Police Station, Chennai", lat: 13.0405, lon: 80.2337 },
  { name: "Anna Nagar Police Station, Chennai", lat: 13.0846, lon: 80.2134 },
  { name: "Adyar Police Station, Chennai", lat: 13.0068, lon: 80.2573 },
  { name: "Tambaram Police Station, Chennai", lat: 12.9242, lon: 80.1182 },
  { name: "Gandhipuram Police Station, Coimbatore", lat: 11.0186, lon: 76.9682 },
  { name: "Peelamedu Police Station, Coimbatore", lat: 11.0283, lon: 77.0028 },
  { name: "Tallakulam Police Station, Madurai", lat: 9.9312, lon: 78.1286 },
  { name: "Thillai Nagar Police Station, Tiruchirappalli", lat: 10.8241, lon: 78.6869 },
  { name: "Salem Town Police Station, Salem", lat: 11.6538, lon: 78.1582 },
  { name: "Palayamkottai Police Station, Tirunelveli", lat: 8.7166, lon: 77.7412 },
  { name: "Erode Town Police Station, Erode", lat: 11.3419, lon: 77.7279 },
  { name: "Vellore North Police Station, Vellore", lat: 12.9254, lon: 79.1353 },
  { name: "Thanjavur Medical College Police Station", lat: 10.7676, lon: 79.1059 },
  { name: "Thoothukudi Central Police Station", lat: 8.8045, lon: 78.1489 },
  { name: "Tiruppur North Police Station", lat: 11.1194, lon: 77.3396 },
  { name: "Nagercoil Town Police Station", lat: 8.1773, lon: 77.4343 },
  { name: "Kancheepuram Taluk Police Station", lat: 12.8384, lon: 79.7016 },
  { name: "Hosur Town Police Station, Krishnagiri", lat: 12.7351, lon: 77.8321 },
];

export function getRiskLevel(count) {
  if (count >= 25) return "Critical";
  if (count >= 15) return "High";
  if (count >= 8) return "Medium";
  return "Low";
}

export function getPredictionLabel(count) {
  if (count >= 15) return "High Risk";
  if (count >= 8) return "Moderate Risk";
  return "Low Risk";
}

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatNow() {
  const now = new Date();
  return `${getTodayDateString()} ${now.toTimeString().slice(0, 8)}`;
}

function readList(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeList(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent(DATA_CHANGED_EVENT, { detail: { key } }));
}

function nextId(items) {
  if (!items.length) return 1;
  return Math.max(...items.map((item) => Number(item.id) || 0)) + 1;
}

export function getLocationCoordinates(location) {
  const text = String(location || "").trim().toLowerCase();
  if (!text) return [null, null];

  if (TAMIL_NADU_COORDS[text]) {
    return TAMIL_NADU_COORDS[text];
  }

  // Match if location string contains any known district or locality name
  const match = Object.keys(TAMIL_NADU_COORDS).find((key) =>
    text.includes(key)
  );
  if (match) {
    return TAMIL_NADU_COORDS[match];
  }

  // Deterministic fallback near central Tamil Nadu so custom locations still appear on map
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) % 10000;
  }
  const latOffset = ((hash % 200) - 100) / 250; // ~ ±0.4°
  const lonOffset = ((Math.floor(hash / 200) % 200) - 100) / 250;
  return [
    Number((10.8505 + latOffset).toFixed(4)),
    Number((78.65 + lonOffset).toFixed(4)),
  ];
}

export function getSosCoordinates(location) {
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
      return [latitude, longitude];
    }
  }

  return getLocationCoordinates(text);
}

function buildSeedData() {
  const today = getTodayDateString();
  const nowStr = formatNow();

  return {
    crimeLocations: [
      {
        id: 1,
        area_name: "Chennai",
        crime_count: 18,
        risk_level: getRiskLevel(18),
        latitude: 13.0827,
        longitude: 80.2707,
      },
      {
        id: 2,
        area_name: "Madurai",
        crime_count: 26,
        risk_level: getRiskLevel(26),
        latitude: 9.9252,
        longitude: 78.1198,
      },
      {
        id: 3,
        area_name: "Coimbatore",
        crime_count: 10,
        risk_level: getRiskLevel(10),
        latitude: 11.0168,
        longitude: 76.9558,
      },
      {
        id: 4,
        area_name: "Salem",
        crime_count: 5,
        risk_level: getRiskLevel(5),
        latitude: 11.6643,
        longitude: 78.146,
      },
      {
        id: 5,
        area_name: "Tiruchirappalli",
        crime_count: 9,
        risk_level: getRiskLevel(9),
        latitude: 10.7905,
        longitude: 78.7047,
      },
    ],
    crimeReports: [
      {
        id: 1,
        crime_type: "Vehicle Theft",
        description: "Two-wheeler reported missing near Central bus stand.",
        location: "Chennai",
        status: "Under Investigation",
        reported_date: `${today} 09:15:00`,
      },
      {
        id: 2,
        crime_type: "Robbery",
        description: "Chain snatching reported near main market junction.",
        location: "Madurai",
        status: "Pending",
        reported_date: `${today} 11:40:00`,
      },
      {
        id: 3,
        crime_type: "Online Fraud",
        description: "Fake UPI refund scam complaint registered.",
        location: "Coimbatore",
        status: "Pending",
        reported_date: `${today} 13:05:00`,
      },
      {
        id: 4,
        crime_type: "House Burglary",
        description: "Locked residence broken into overnight.",
        location: "Tiruchirappalli",
        status: "Resolved",
        reported_date: `${today} 08:20:00`,
      },
    ],
    cybercrimeReports: [
      {
        id: 1,
        url: "http://bank-update-verify.example/login",
        threat_type: "Suspicious",
        description: "URL checked by POLICE360",
        status: "Under Investigation",
        created_at: nowStr,
      },
      {
        id: 2,
        url: "https://eservices.tnpolice.gov.in",
        threat_type: "Safe - Initial Check",
        description: "URL checked by POLICE360",
        status: "Resolved",
        created_at: nowStr,
      },
    ],
    womenSafety: [
      {
        id: 1,
        name: "Ananya R",
        phone: "9876543210",
        location: "T. Nagar, Chennai",
        emergency_status: "Active",
        latitude: 13.0418,
        longitude: 80.2341,
        created_at: nowStr,
      },
      {
        id: 2,
        name: "Divya K",
        phone: "9123456780",
        location: "Gandhipuram, Coimbatore",
        emergency_status: "Resolved",
        latitude: 11.0183,
        longitude: 76.968,
        created_at: nowStr,
      },
    ],
    trafficReports: [
      {
        id: 1,
        vehicle_number: "TN 01 AB 1234",
        issue_type: "Accident",
        description: "Minor two-wheeler collision causing slow movement.",
        location: "Anna Nagar, Chennai",
        status: "Pending",
        created_at: nowStr,
      },
      {
        id: 2,
        vehicle_number: "TN 58 CD 5678",
        issue_type: "Traffic Jam",
        description: "Heavy evening congestion near Mattuthavani.",
        location: "Madurai",
        status: "Under Investigation",
        created_at: nowStr,
      },
      {
        id: 3,
        vehicle_number: "TN 38 EF 9012",
        issue_type: "Signal Issue",
        description: "Signal timer malfunction at main intersection.",
        location: "Coimbatore",
        status: "Resolved",
        created_at: nowStr,
      },
    ],
    officers: [
      {
        id: 1,
        officer_id: "TN-1001",
        name: "Inspector Karthikeyan S",
        officer_rank: "Inspector",
        district: "Chennai",
      },
      {
        id: 2,
        officer_id: "TN-1002",
        name: "SI Meenakshi P",
        officer_rank: "Sub-Inspector",
        district: "Madurai",
      },
      {
        id: 3,
        officer_id: "TN-1003",
        name: "DSP Arun Kumar",
        officer_rank: "DSP",
        district: "Coimbatore",
      },
      {
        id: 4,
        officer_id: "TN-1004",
        name: "Inspector Rajeshwari V",
        officer_rank: "Inspector",
        district: "Salem",
      },
    ],
  };
}

export function seedIfNeeded() {
  if (localStorage.getItem(STORAGE_KEYS.seeded) === "true") {
    return;
  }
  const seed = buildSeedData();
  localStorage.setItem(STORAGE_KEYS.crimeLocations, JSON.stringify(seed.crimeLocations));
  localStorage.setItem(STORAGE_KEYS.crimeReports, JSON.stringify(seed.crimeReports));
  localStorage.setItem(STORAGE_KEYS.cybercrimeReports, JSON.stringify(seed.cybercrimeReports));
  localStorage.setItem(STORAGE_KEYS.womenSafety, JSON.stringify(seed.womenSafety));
  localStorage.setItem(STORAGE_KEYS.trafficReports, JSON.stringify(seed.trafficReports));
  localStorage.setItem(STORAGE_KEYS.officers, JSON.stringify(seed.officers));
  localStorage.setItem(STORAGE_KEYS.seeded, "true");
}

export function resetDemoData() {
  const seed = buildSeedData();
  writeList(STORAGE_KEYS.crimeLocations, seed.crimeLocations);
  writeList(STORAGE_KEYS.crimeReports, seed.crimeReports);
  writeList(STORAGE_KEYS.cybercrimeReports, seed.cybercrimeReports);
  writeList(STORAGE_KEYS.womenSafety, seed.womenSafety);
  writeList(STORAGE_KEYS.trafficReports, seed.trafficReports);
  writeList(STORAGE_KEYS.officers, seed.officers);
  localStorage.setItem(STORAGE_KEYS.seeded, "true");
  window.dispatchEvent(new CustomEvent(DATA_CHANGED_EVENT, { detail: { key: "reset" } }));
}

export function subscribeDataChanges(callback) {
  const handleCustom = () => callback();
  const handleStorage = (event) => {
    if (!event.key || Object.values(STORAGE_KEYS).includes(event.key)) {
      callback();
    }
  };
  window.addEventListener(DATA_CHANGED_EVENT, handleCustom);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(DATA_CHANGED_EVENT, handleCustom);
    window.removeEventListener("storage", handleStorage);
  };
}

// =================================
// DASHBOARD
// =================================

export function getDashboard() {
  seedIfNeeded();
  return {
    crime: readList(STORAGE_KEYS.crimeReports).length,
    cybercrime: readList(STORAGE_KEYS.cybercrimeReports).length,
    women: readList(STORAGE_KEYS.womenSafety).length,
    traffic: readList(STORAGE_KEYS.trafficReports).length,
  };
}

// =================================
// CRIME ANALYSIS & LOCATIONS
// =================================

export function getCrimeAlerts() {
  seedIfNeeded();
  return [...readList(STORAGE_KEYS.crimeReports)].sort((a, b) => b.id - a.id);
}

export function getCrimeLocations() {
  seedIfNeeded();
  return [...readList(STORAGE_KEYS.crimeLocations)].sort(
    (a, b) => (b.crime_count || 0) - (a.crime_count || 0)
  );
}

export function getCrimePredictions() {
  return getCrimeLocations().map((item) => ({
    ...item,
    prediction: getPredictionLabel(item.crime_count || 0),
  }));
}

export function addCrime({ crime_type, description, location }) {
  seedIfNeeded();
  const cleanType = String(crime_type || "").trim();
  const cleanDesc = String(description || "").trim();
  const cleanLoc = String(location || "").trim();

  if (!cleanType || !cleanDesc || !cleanLoc) {
    throw new Error("All fields are required");
  }

  const locations = readList(STORAGE_KEYS.crimeLocations);
  const existing = locations.find(
    (item) => item.area_name.toLowerCase() === cleanLoc.toLowerCase()
  );

  if (existing) {
    const newCount = (Number(existing.crime_count) || 0) + 1;
    existing.crime_count = newCount;
    existing.risk_level = getRiskLevel(newCount);
  } else {
    const [latitude, longitude] = getLocationCoordinates(cleanLoc);
    locations.push({
      id: nextId(locations),
      area_name: cleanLoc,
      crime_count: 1,
      risk_level: "Low",
      latitude,
      longitude,
    });
  }
  writeList(STORAGE_KEYS.crimeLocations, locations);

  const reports = readList(STORAGE_KEYS.crimeReports);
  const newReport = {
    id: nextId(reports),
    crime_type: cleanType,
    description: cleanDesc,
    location: cleanLoc,
    status: "Pending",
    reported_date: formatNow(),
  };
  reports.push(newReport);
  writeList(STORAGE_KEYS.crimeReports, reports);

  return newReport;
}

export function updateCrimeStatus(id, status) {
  seedIfNeeded();
  const allowed = ["Pending", "Under Investigation", "Resolved"];
  if (!allowed.includes(status)) {
    throw new Error("Invalid status");
  }

  const reports = readList(STORAGE_KEYS.crimeReports);
  const target = reports.find((item) => item.id === Number(id));
  if (!target) {
    throw new Error("Crime report not found");
  }

  target.status = status;
  writeList(STORAGE_KEYS.crimeReports, reports);
  return target;
}

// =================================
// CYBERCRIME
// =================================

export function getCybercrime() {
  seedIfNeeded();
  return [...readList(STORAGE_KEYS.cybercrimeReports)].sort(
    (a, b) => b.id - a.id
  );
}

export function addCybercrime({ url, threat_type, description }) {
  seedIfNeeded();
  const cleanUrl = String(url || "").trim();
  const cleanThreat = String(threat_type || "").trim();
  const cleanDesc = String(description || "").trim();

  if (!cleanUrl || !cleanThreat || !cleanDesc) {
    throw new Error("All fields are required");
  }

  const reports = readList(STORAGE_KEYS.cybercrimeReports);
  const newReport = {
    id: nextId(reports),
    url: cleanUrl,
    threat_type: cleanThreat,
    description: cleanDesc,
    status: "Pending",
    created_at: formatNow(),
  };
  reports.push(newReport);
  writeList(STORAGE_KEYS.cybercrimeReports, reports);
  return newReport;
}

export function deleteCybercrime(id) {
  seedIfNeeded();
  const reports = readList(STORAGE_KEYS.cybercrimeReports);
  const filtered = reports.filter((item) => item.id !== Number(id));
  if (filtered.length === reports.length) {
    throw new Error("Cybercrime report not found");
  }
  writeList(STORAGE_KEYS.cybercrimeReports, filtered);
}

// =================================
// WOMEN SAFETY
// =================================

export function getWomenSafety() {
  seedIfNeeded();
  return [...readList(STORAGE_KEYS.womenSafety)].sort((a, b) => b.id - a.id);
}

export function addWomenSafety({ name, phone, location, emergency_status = "Active" }) {
  seedIfNeeded();
  const cleanName = String(name || "").trim();
  const cleanPhone = String(phone || "").trim();
  const cleanLoc = String(location || "").trim();

  if (!cleanName || !cleanPhone || !cleanLoc) {
    throw new Error("All fields are required");
  }

  const [latitude, longitude] = getSosCoordinates(cleanLoc);
  const alerts = readList(STORAGE_KEYS.womenSafety);
  const newAlert = {
    id: nextId(alerts),
    name: cleanName,
    phone: cleanPhone,
    location: cleanLoc,
    emergency_status: emergency_status === "Resolved" ? "Resolved" : "Active",
    latitude,
    longitude,
    created_at: formatNow(),
  };
  alerts.push(newAlert);
  writeList(STORAGE_KEYS.womenSafety, alerts);
  return newAlert;
}

export function updateWomenSafety(id, { name, phone, location, emergency_status }) {
  seedIfNeeded();
  const cleanName = String(name || "").trim();
  const cleanPhone = String(phone || "").trim();
  const cleanLoc = String(location || "").trim();

  if (!cleanName || !cleanPhone || !cleanLoc) {
    throw new Error("All fields are required");
  }
  if (!["Active", "Resolved"].includes(emergency_status)) {
    throw new Error("Invalid emergency status");
  }

  const alerts = readList(STORAGE_KEYS.womenSafety);
  const target = alerts.find((item) => item.id === Number(id));
  if (!target) {
    throw new Error("Alert not found");
  }

  const [latitude, longitude] = getSosCoordinates(cleanLoc);
  target.name = cleanName;
  target.phone = cleanPhone;
  target.location = cleanLoc;
  target.emergency_status = emergency_status;
  target.latitude = latitude;
  target.longitude = longitude;
  writeList(STORAGE_KEYS.womenSafety, alerts);
  return target;
}

export function deleteWomenSafety(id) {
  seedIfNeeded();
  const alerts = readList(STORAGE_KEYS.womenSafety);
  const filtered = alerts.filter((item) => item.id !== Number(id));
  if (filtered.length === alerts.length) {
    throw new Error("Alert not found");
  }
  writeList(STORAGE_KEYS.womenSafety, filtered);
}

export function findNearestPoliceStation(latitude, longitude) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error("Invalid latitude or longitude");
  }

  const toRad = (deg) => (deg * Math.PI) / 180;
  const distanceKm = (sLat, sLon) => {
    const earthRadius = 6371.0;
    const dLat = toRad(sLat - lat);
    const dLon = toRad(sLon - lon);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat)) * Math.cos(toRad(sLat)) * Math.sin(dLon / 2) ** 2;
    return 2 * earthRadius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  let nearest = POLICE_STATIONS[0];
  let nearestDistance = distanceKm(nearest.lat, nearest.lon);

  for (let i = 1; i < POLICE_STATIONS.length; i++) {
    const station = POLICE_STATIONS[i];
    const dist = distanceKm(station.lat, station.lon);
    if (dist < nearestDistance) {
      nearest = station;
      nearestDistance = dist;
    }
  }

  return {
    name: nearest.name,
    distance_km: Number(nearestDistance.toFixed(2)),
    maps_url: `https://www.google.com/maps/search/?api=1&query=${nearest.lat},${nearest.lon}`,
  };
}

// =================================
// TRAFFIC
// =================================

export function getTraffic() {
  seedIfNeeded();
  return [...readList(STORAGE_KEYS.trafficReports)].sort((a, b) => b.id - a.id);
}

export function addTraffic({ vehicle_number, issue_type, description, location }) {
  seedIfNeeded();
  const cleanVehicle = String(vehicle_number || "").trim();
  const cleanIssue = String(issue_type || "").trim();
  const cleanDesc = String(description || "").trim();
  const cleanLoc = String(location || "").trim();

  if (!cleanVehicle || !cleanIssue || !cleanDesc || !cleanLoc) {
    throw new Error("All fields are required");
  }

  const reports = readList(STORAGE_KEYS.trafficReports);
  const newReport = {
    id: nextId(reports),
    vehicle_number: cleanVehicle,
    issue_type: cleanIssue,
    description: cleanDesc,
    location: cleanLoc,
    status: "Pending",
    created_at: formatNow(),
  };
  reports.push(newReport);
  writeList(STORAGE_KEYS.trafficReports, reports);
  return newReport;
}

export function updateTrafficStatus(id, status) {
  seedIfNeeded();
  const allowed = ["Pending", "Under Investigation", "Resolved"];
  if (!allowed.includes(status)) {
    throw new Error("Invalid status");
  }

  const reports = readList(STORAGE_KEYS.trafficReports);
  const target = reports.find((item) => item.id === Number(id));
  if (!target) {
    throw new Error("Traffic report not found");
  }

  target.status = status;
  writeList(STORAGE_KEYS.trafficReports, reports);
  return target;
}

// =================================
// OFFICERS
// =================================

export function getOfficers() {
  seedIfNeeded();
  return [...readList(STORAGE_KEYS.officers)].sort((a, b) => b.id - a.id);
}

export function addOfficer({ officer_id, name, officer_rank, district }) {
  seedIfNeeded();
  const cleanOfficerId = String(officer_id || "").trim();
  const cleanName = String(name || "").trim();
  const cleanRank = String(officer_rank || "").trim();
  const cleanDistrict = String(district || "").trim();

  if (!cleanOfficerId || !cleanName || !cleanRank || !cleanDistrict) {
    throw new Error("All fields are required");
  }

  const officers = readList(STORAGE_KEYS.officers);
  const newOfficer = {
    id: nextId(officers),
    officer_id: cleanOfficerId,
    name: cleanName,
    officer_rank: cleanRank,
    district: cleanDistrict,
  };
  officers.push(newOfficer);
  writeList(STORAGE_KEYS.officers, officers);
  return newOfficer;
}

export function updateOfficer(id, { officer_id, name, officer_rank, district }) {
  seedIfNeeded();
  const cleanOfficerId = String(officer_id || "").trim();
  const cleanName = String(name || "").trim();
  const cleanRank = String(officer_rank || "").trim();
  const cleanDistrict = String(district || "").trim();

  if (!cleanOfficerId || !cleanName || !cleanRank || !cleanDistrict) {
    throw new Error("All fields are required");
  }

  const officers = readList(STORAGE_KEYS.officers);
  const target = officers.find((item) => item.id === Number(id));
  if (!target) {
    throw new Error("Officer not found");
  }

  target.officer_id = cleanOfficerId;
  target.name = cleanName;
  target.officer_rank = cleanRank;
  target.district = cleanDistrict;
  writeList(STORAGE_KEYS.officers, officers);
  return target;
}

export function deleteOfficer(id) {
  seedIfNeeded();
  const officers = readList(STORAGE_KEYS.officers);
  const filtered = officers.filter((item) => item.id !== Number(id));
  if (filtered.length === officers.length) {
    throw new Error("Officer not found");
  }
  writeList(STORAGE_KEYS.officers, filtered);
}

// =================================
// DAILY INTELLIGENCE REPORT
// =================================

export function getDailyReport() {
  seedIfNeeded();
  const today = getTodayDateString();
  const isToday = (value) => String(value || "").startsWith(today);

  const crime = readList(STORAGE_KEYS.crimeReports).filter((item) =>
    isToday(item.reported_date)
  ).length;
  const cybercrime = readList(STORAGE_KEYS.cybercrimeReports).filter((item) =>
    isToday(item.created_at)
  ).length;
  const women = readList(STORAGE_KEYS.womenSafety).filter((item) =>
    isToday(item.created_at)
  ).length;
  const traffic = readList(STORAGE_KEYS.trafficReports).filter((item) =>
    isToday(item.created_at)
  ).length;

  const highRiskLocations = getCrimeLocations().filter((item) =>
    ["high", "critical"].includes(String(item.risk_level || "").toLowerCase())
  );

  return {
    date: new Date().toLocaleDateString("en-IN"),
    crime,
    cybercrime,
    women,
    traffic,
    high_risk_locations: highRiskLocations,
  };
}
