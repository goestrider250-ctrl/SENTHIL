import { useState, useEffect, useRef } from "react";
import { API as BASE_API } from "../config/api";
import womenSafetyBg from "../assets/women-safety-card.jpg";

const WomenSafety = () => {
  const [status, setStatus] = useState("Safe");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [message, setMessage] = useState("");
  const [alerts, setAlerts] = useState([]);
  const [search, setSearch] = useState("");
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);

  const [coordinates, setCoordinates] = useState(null);
  const [nearestStation, setNearestStation] = useState(null);
  const [stationLoading, setStationLoading] = useState(false);
  const [alarmPlaying, setAlarmPlaying] = useState(false);

  const audioCtxRef = useRef(null);
  const oscillatorRef = useRef(null);
  const alarmTimeoutRef = useRef(null);

  const stopAlarm = () => {
    if (alarmTimeoutRef.current) {
      clearTimeout(alarmTimeoutRef.current);
      alarmTimeoutRef.current = null;
    }
    if (oscillatorRef.current) {
      try {
        oscillatorRef.current.stop();
        oscillatorRef.current.disconnect();
      } catch {
        // already stopped
      }
      oscillatorRef.current = null;
    }
    setAlarmPlaying(false);
  };

  const playAlarm = () => {
    try {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      stopAlarm();

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContextClass();
      }

      const audio = audioCtxRef.current;
      if (audio.state === "suspended") {
        audio.resume();
      }

      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.connect(gain);
      gain.connect(audio.destination);

      const now = audio.currentTime;
      oscillator.type = "square";
      oscillator.frequency.setValueAtTime(880, now);

      for (let i = 1; i <= 10; i++) {
        oscillator.frequency.setValueAtTime(
          i % 2 === 0 ? 880 : 1200,
          now + i * 0.45
        );
      }

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.setValueAtTime(0.22, now + 4.8);
      gain.gain.linearRampToValueAtTime(0, now + 5);

      oscillator.start(now);
      oscillator.stop(now + 5);
      oscillatorRef.current = oscillator;
      setAlarmPlaying(true);

      alarmTimeoutRef.current = setTimeout(() => {
        oscillatorRef.current = null;
        setAlarmPlaying(false);
      }, 5100);
    } catch (err) {
      console.error("Alarm Error:", err);
    }
  };

  useEffect(() => {
    return () => stopAlarm();
  }, []);

  const API = `${BASE_API}/api/women-safety`;

  const contacts = [
    { name: "Emergency Police", number: "112", desc: "24/7 Rapid Response" },
    { name: "Women Helpline", number: "181", desc: "Singapen Thittam Support" },
  ];

  const getAlerts = async () => {
    try {
      const response = await fetch(API);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load reports");
      }

      setAlerts(data);
    } catch (error) {
      setMessage(error.message);
    }
  };

  useEffect(() => {
    getAlerts();
  }, []);

  // FIND NEAREST POLICE STATION
  const findNearestStation = async (latitude, longitude) => {
    setStationLoading(true);
    setNearestStation(null);

    try {
      const response = await fetch(
        `${BASE_API}/api/nearest-police-station?latitude=${latitude}&longitude=${longitude}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || data.error || "Police station not found"
        );
      }

      setNearestStation(data);
    } catch (error) {
      setMessage(
        "SOS sent successfully, but nearest station could not be found: " +
          error.message
      );
    } finally {
      setStationLoading(false);
    }
  };

  // SAVE ALERT + OPTIONAL NEAREST STATION LOOKUP
  const saveAlertRecord = async ({
    alertName,
    alertPhone,
    alertLocation,
    lat = null,
    lon = null,
    successMsg,
    clearForm = false,
  }) => {
    const response = await fetch(API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: alertName,
        phone: alertPhone,
        location: alertLocation,
        emergency_status: "Active",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "SOS failed");
    }

    setStatus("Emergency Alert Sent");
    setMessage(successMsg);

    if (clearForm) {
      setName("");
      setPhone("");
      setLocation("");
      setEditId(null);
    }

    getAlerts();

    if (lat !== null && lon !== null) {
      findNearestStation(lat, lon);
    }
  };

  // SOS / SENT - AUTOMATIC GPS LOCATION + ALARM
  const triggerSOSWithLocation = ({
    typedLocation = "",
    clearForm = false,
    allowFallbackLocation = false,
  } = {}) => {
    if (!name.trim() || !phone.trim()) {
      setMessage("Enter your name and phone number first");
      return;
    }

    if (!/^\d{10}$/.test(phone)) {
      setMessage("Enter valid 10-digit phone number");
      return;
    }

    // Play alarm immediately inside user click gesture
    playAlarm();

    const cleanTyped = typedLocation.trim();

    if (!navigator.geolocation) {
      if (allowFallbackLocation && cleanTyped) {
        setLoading(true);
        saveAlertRecord({
          alertName: name,
          alertPhone: phone,
          alertLocation: cleanTyped,
          successMsg:
            "Report & Alarm triggered! (GPS not supported; saved entered location.)",
          clearForm,
        })
          .catch((error) => setMessage(error.message))
          .finally(() => setLoading(false));
      } else {
        setMessage("GPS is not supported in this browser");
      }
      return;
    }

    setLoading(true);
    setMessage("🚨 Alarm active! Capturing & sharing your live location...");
    setNearestStation(null);

    const submittedName = name;
    const submittedPhone = phone;

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        setCoordinates({ latitude, longitude });

        const gpsLocation = cleanTyped
          ? `${cleanTyped} (Latitude: ${latitude}, Longitude: ${longitude})`
          : `Latitude: ${latitude}, Longitude: ${longitude}`;

        if (!clearForm) {
          setLocation("My Current Location");
        }

        try {
          await saveAlertRecord({
            alertName: submittedName,
            alertPhone: submittedPhone,
            alertLocation: gpsLocation,
            lat: latitude,
            lon: longitude,
            successMsg:
              "🚨 Alarm triggered & live GPS location shared successfully!",
            clearForm,
          });
        } catch (error) {
          setMessage(error.message);
        } finally {
          setLoading(false);
        }
      },
      async (error) => {
        if (allowFallbackLocation && cleanTyped) {
          try {
            await saveAlertRecord({
              alertName: submittedName,
              alertPhone: submittedPhone,
              alertLocation: cleanTyped,
              successMsg:
                "Report saved & alarm triggered! (GPS unavailable; saved entered location.)",
              clearForm,
            });
          } catch (saveErr) {
            setMessage(saveErr.message);
          } finally {
            setLoading(false);
          }
          return;
        }

        if (error.code === 1) {
          setMessage("Location permission denied. Please allow GPS access.");
        } else if (error.code === 3) {
          setMessage("Location request timed out. Try again.");
        } else {
          setMessage("Unable to get your current location. Try again.");
        }

        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0,
      }
    );
  };

  const handleSOS = () => {
    triggerSOSWithLocation({ clearForm: false, allowFallbackLocation: false });
  };

  const resetStatus = () => {
    stopAlarm();
    setStatus("Safe");
    setMessage("");
    setNearestStation(null);
    setCoordinates(null);
  };

  // ADD (WITH LIVE GPS + ALARM) AND UPDATE REPORT
  const handleSubmit = async () => {
    if (!editId) {
      triggerSOSWithLocation({
        typedLocation: location,
        clearForm: true,
        allowFallbackLocation: true,
      });
      return;
    }

    if (!name.trim() || !phone.trim() || !location.trim()) {
      setMessage("Please fill all fields");
      return;
    }

    if (!/^\d{10}$/.test(phone)) {
      setMessage("Enter a valid 10-digit phone number");
      return;
    }

    try {
      const response = await fetch(`${API}/${editId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          phone,
          location,
          emergency_status:
            alerts.find((a) => a.id === editId)?.emergency_status || "Active",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Operation failed");
      }

      setMessage("Report Updated Successfully!");
      setName("");
      setPhone("");
      setLocation("");
      setEditId(null);
      getAlerts();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleEdit = (item) => {
    setName(item.name);
    setPhone(item.phone);
    setLocation(item.location);
    setEditId(item.id);
    setMessage("");
  };

  const handleCancel = () => {
    setName("");
    setPhone("");
    setLocation("");
    setEditId(null);
    setMessage("");
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete?")) {
      return;
    }

    try {
      const response = await fetch(`${API}/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Delete failed");
      }

      setMessage("Report Deleted Successfully!");
      getAlerts();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const updateStatus = async (item, newStatus) => {
    try {
      const response = await fetch(`${API}/${item.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: item.name,
          phone: item.phone,
          location: item.location,
          emergency_status: newStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Status update failed");
      }

      getAlerts();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const filteredAlerts = alerts.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.phone.includes(search)
  );

  return (
    <div
      className="relative min-h-screen bg-slate-950 bg-cover bg-center bg-fixed text-white"
      style={{ backgroundImage: `url(${womenSafetyBg})` }}
    >
      {/* Translucent layered overlay so Singapen Thittam artwork glows softly behind */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-slate-950/80 to-rose-950/70 pointer-events-none" />

      <div className="relative z-10 p-5 md:p-8 space-y-6">
        {/* HERO BANNER */}
        <div className="relative overflow-hidden rounded-2xl border border-pink-500/35 shadow-2xl shadow-pink-950/40">
          <img
            src={womenSafetyBg}
            alt="Singapen Thittam Women Safety"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-rose-950/40" />

          <div className="relative p-6 md:p-10 flex flex-wrap justify-between items-center gap-6">
            <div className="max-w-xl">
              <span className="inline-block px-3 py-1 rounded-full bg-pink-500/20 border border-pink-400/40 text-pink-200 text-xs font-bold tracking-[2px]">
                TAMIL NADU POLICE • SINGAPEN THITTAM
              </span>
              <h1 className="text-3xl md:text-4xl font-bold text-white mt-3">
                Women Safety
              </h1>
              <p className="text-amber-300 font-semibold text-sm mt-1">
                சிங்கப்பெண் திட்டம் — Courage, Protection & Instant Support
              </p>
              <p className="text-slate-300 mt-3 text-sm md:text-base">
                24/7 Emergency SOS assistance with automatic GPS location
                capture and nearest police station finder.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              {contacts.map((contact) => (
                <a
                  key={contact.number}
                  href={`tel:${contact.number}`}
                  className="bg-slate-950/75 hover:bg-pink-600/30 border border-pink-400/40 backdrop-blur-md rounded-xl px-5 py-3 text-center transition"
                >
                  <p className="text-xs text-pink-200">{contact.name}</p>
                  <p className="text-2xl font-bold text-amber-300 mt-1">
                    📞 {contact.number}
                  </p>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* SOS + REGISTRATION GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* SOS SECTION */}
          <div className="bg-slate-900/85 backdrop-blur-md border border-pink-500/25 rounded-2xl shadow-xl p-6 md:p-8 flex flex-col justify-between">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <span className="text-pink-400">●</span> Emergency SOS
              </h2>

              <p className="text-slate-300 text-sm mt-2">
                Click SOS to capture your GPS location and find the nearest
                police station immediately.
              </p>

              <div className="flex justify-center my-10">
                <button
                  onClick={handleSOS}
                  disabled={loading}
                  className={`w-44 h-44 rounded-full text-white text-2xl font-bold shadow-2xl transition transform hover:scale-105 active:scale-95 border-4 ${
                    status === "Safe"
                      ? "bg-gradient-to-br from-rose-500 to-red-700 border-pink-300/60 shadow-rose-600/50 hover:from-rose-400 hover:to-red-600"
                      : "bg-gradient-to-br from-amber-500 to-red-700 border-amber-300/70 shadow-amber-500/50 animate-pulse"
                  } disabled:opacity-60`}
                >
                  {loading ? "Sending..." : status === "Safe" ? "SOS" : "SENT"}
                </button>
              </div>

              <div className="bg-slate-950/70 border border-slate-700/80 rounded-xl p-4 text-center">
                <p className="text-slate-400 text-xs uppercase tracking-wider">
                  Current Status
                </p>

                <h3
                  className={`text-xl font-bold mt-1 ${
                    status === "Safe" ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {status}
                </h3>
              </div>
            </div>

            {/* GPS LOCATION */}
            {coordinates && (
              <div className="bg-blue-950/60 border border-blue-500/40 p-4 rounded-xl mt-4">
                <h3 className="font-bold text-blue-300">
                  Your Current GPS Location
                </h3>
                <p className="text-sm text-slate-200 mt-2">
                  Latitude: {coordinates.latitude}
                </p>
                <p className="text-sm text-slate-200">
                  Longitude: {coordinates.longitude}
                </p>
                <a
                  href={`https://www.google.com/maps?q=${coordinates.latitude},${coordinates.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block mt-3 text-blue-300 hover:text-blue-200 font-semibold underline"
                >
                  View My Location on Google Maps
                </a>
              </div>
            )}

            {/* NEAREST POLICE STATION */}
            {stationLoading && (
              <div className="mt-4 bg-amber-950/60 border border-amber-500/40 p-4 rounded-xl text-amber-200">
                Finding nearest police station...
              </div>
            )}

            {nearestStation && (
              <div className="mt-4 bg-emerald-950/60 border border-emerald-500/40 p-5 rounded-xl">
                <h3 className="text-lg font-bold text-emerald-300">
                  Nearest Police Station
                </h3>
                <p className="mt-2 font-semibold text-white">
                  {nearestStation.name}
                </p>
                <p className="text-slate-300 text-sm mt-1">
                  Distance: {nearestStation.distance_km} km
                </p>
                <a
                  href={nearestStation.maps_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block mt-4 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-lg font-medium"
                >
                  Get Directions
                </a>
              </div>
            )}

            {(status !== "Safe" || alarmPlaying) && (
              <div className="mt-4 flex gap-3">
                {alarmPlaying && (
                  <button
                    onClick={stopAlarm}
                    className="flex-1 bg-rose-600 hover:bg-rose-500 text-white p-3 rounded-xl font-semibold animate-pulse"
                  >
                    🔇 Stop Alarm
                  </button>
                )}
                {status !== "Safe" && (
                  <button
                    onClick={resetStatus}
                    className="flex-1 bg-slate-700 hover:bg-slate-600 text-white p-3 rounded-xl font-medium"
                  >
                    Reset Status
                  </button>
                )}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: REGISTRATION + EMERGENCY CONTACTS */}
          <div className="space-y-6">
            {/* REGISTRATION */}
            <div className="bg-slate-900/85 backdrop-blur-md border border-pink-500/25 rounded-2xl shadow-xl p-6 md:p-8">
              <h2 className="text-xl font-bold text-white mb-5">
                {editId
                  ? "Edit Women Safety Report"
                  : "Women Safety Registration"}
              </h2>

              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Enter Your Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950/70 border border-slate-700 focus:border-pink-400 text-white placeholder-slate-400 rounded-xl p-3.5 outline-none"
                />

                <input
                  type="tel"
                  placeholder="Enter Phone Number (10 digits)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-950/70 border border-slate-700 focus:border-pink-400 text-white placeholder-slate-400 rounded-xl p-3.5 outline-none"
                />

                <input
                  type="text"
                  placeholder="Location will be captured when SOS is clicked"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full bg-slate-950/70 border border-slate-700 focus:border-pink-400 text-white placeholder-slate-400 rounded-xl p-3.5 outline-none"
                />

                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 disabled:opacity-60 text-white p-3.5 rounded-xl font-bold shadow-lg shadow-pink-950/50 transition"
                >
                  {loading
                    ? "Sharing Location & Sending..."
                    : editId
                    ? "Update Report"
                    : "🚨 Submit Report & Share Location"}
                </button>

                {editId && (
                  <button
                    onClick={handleCancel}
                    className="w-full bg-slate-700 hover:bg-slate-600 text-white p-3 rounded-xl"
                  >
                    Cancel
                  </button>
                )}

                {message && (
                  <p className="text-center text-sm font-medium text-amber-200 bg-slate-950/70 border border-amber-500/30 rounded-lg p-3">
                    {message}
                  </p>
                )}
              </div>
            </div>

            {/* EMERGENCY CONTACTS */}
            <div className="bg-slate-900/85 backdrop-blur-md border border-pink-500/25 rounded-2xl shadow-xl p-6 md:p-8">
              <h2 className="text-xl font-bold text-white mb-4">
                Emergency Contacts
              </h2>

              <div className="space-y-3">
                {contacts.map((contact) => (
                  <div
                    key={contact.number}
                    className="flex justify-between items-center bg-slate-950/60 border border-slate-700/80 rounded-xl px-4 py-3.5"
                  >
                    <div>
                      <p className="font-semibold text-white">{contact.name}</p>
                      <p className="text-xs text-slate-400">{contact.desc}</p>
                    </div>

                    <a
                      href={`tel:${contact.number}`}
                      className="bg-pink-600/20 border border-pink-400/40 text-pink-200 hover:bg-pink-600/35 font-bold px-4 py-1.5 rounded-lg transition"
                    >
                      {contact.number}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* REPORTS */}
        <div className="bg-slate-900/85 backdrop-blur-md border border-pink-500/25 rounded-2xl shadow-xl p-6 md:p-8">
          <h2 className="text-xl font-bold text-white mb-5">
            Women Safety Reports
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-slate-950/70 border border-slate-700 p-5 rounded-xl">
              <p className="text-slate-400 text-sm">Total Reports</p>
              <h2 className="text-3xl font-bold text-white mt-1">
                {alerts.length}
              </h2>
            </div>

            <div className="bg-rose-950/50 border border-rose-500/40 p-5 rounded-xl">
              <p className="text-rose-200 text-sm">Active Alerts</p>
              <h2 className="text-3xl font-bold text-rose-400 mt-1">
                {alerts.filter((a) => a.emergency_status === "Active").length}
              </h2>
            </div>

            <div className="bg-emerald-950/50 border border-emerald-500/40 p-5 rounded-xl">
              <p className="text-emerald-200 text-sm">Resolved Alerts</p>
              <h2 className="text-3xl font-bold text-emerald-400 mt-1">
                {alerts.filter((a) => a.emergency_status === "Resolved").length}
              </h2>
            </div>
          </div>

          <input
            type="text"
            placeholder="Search by name or phone number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950/70 border border-slate-700 focus:border-pink-400 text-white placeholder-slate-400 rounded-xl p-3.5 mb-5 outline-none"
          />

          <div className="overflow-x-auto rounded-xl border border-slate-700/80">
            <table className="w-full text-left">
              <thead className="bg-slate-950/90 text-pink-200 text-sm">
                <tr>
                  <th className="p-3.5">ID</th>
                  <th className="p-3.5">Name</th>
                  <th className="p-3.5">Phone</th>
                  <th className="p-3.5">Location</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {filteredAlerts.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-800/60 transition"
                  >
                    <td className="p-3.5 text-slate-400">#{item.id}</td>
                    <td className="p-3.5 font-medium text-white">
                      {item.name}
                    </td>
                    <td className="p-3.5 text-slate-200">{item.phone}</td>
                    <td className="p-3.5 text-slate-300">{item.location}</td>

                    <td className="p-3.5">
                      <select
                        value={item.emergency_status || "Active"}
                        onChange={(e) => updateStatus(item, e.target.value)}
                        className="bg-slate-950 border border-slate-700 text-white rounded-lg p-2 outline-none"
                      >
                        <option value="Active">Active</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>

                    <td className="p-3.5">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(item)}
                          className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg text-sm"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => handleDelete(item.id)}
                          className="bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 rounded-lg text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredAlerts.length === 0 && (
                  <tr>
                    <td colSpan="6" className="p-6 text-center text-slate-400">
                      No Women Safety Reports Found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WomenSafety;
