
import { useState, useEffect } from "react";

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

  const API = "http://127.0.0.1:5000/api/women-safety";

  const contacts = [
    { name: "Emergency Police", number: "112" },
    { name: "Women Helpline", number: "181" },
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
        `http://127.0.0.1:5000/api/nearest-police-station?latitude=${latitude}&longitude=${longitude}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Police station not found");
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

  // SOS - AUTOMATIC GPS LOCATION
  const handleSOS = () => {
    if (!name.trim() || !phone.trim()) {
      setMessage("Enter your name and phone number first");
      return;
    }

    if (!/^\d{10}$/.test(phone)) {
      setMessage("Enter valid 10-digit phone number");
      return;
    }

    if (!navigator.geolocation) {
      setMessage("GPS is not supported in this browser");
      return;
    }

    setLoading(true);
    setMessage("Getting your current location...");
    setNearestStation(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        setCoordinates({ latitude, longitude });

        const gpsLocation =
          `Latitude: ${latitude}, Longitude: ${longitude}`;

        setLocation("My Current Location");

        try {
          const response = await fetch(API, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              name,
              phone,
              location: gpsLocation,
              emergency_status: "Active",
            }),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || "SOS failed");
          }

          setStatus("Emergency Alert Sent");
          setMessage("SOS sent! Your current location is saved.");

          getAlerts();

          // Find nearest station after SOS is saved
          findNearestStation(latitude, longitude);

        } catch (error) {
          setMessage(error.message);
        } finally {
          setLoading(false);
        }
      },
      (error) => {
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

  const resetStatus = () => {
    setStatus("Safe");
    setMessage("");
    setNearestStation(null);
    setCoordinates(null);
  };

  // ADD AND UPDATE REPORT
  const handleSubmit = async () => {
    if (!name.trim() || !phone.trim() || !location.trim()) {
      setMessage("Please fill all fields");
      return;
    }

    if (!/^\d{10}$/.test(phone)) {
      setMessage("Enter a valid 10-digit phone number");
      return;
    }

    try {
      const response = await fetch(
        editId ? `${API}/${editId}` : API,
        {
          method: editId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name,
            phone,
            location,
            emergency_status: editId
              ? alerts.find((a) => a.id === editId)?.emergency_status || "Active"
              : "Active",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Operation failed");
      }

      setMessage(
        editId
          ? "Report Updated Successfully!"
          : "Report Saved Successfully!"
      );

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

  const filteredAlerts = alerts.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase()) ||
    item.phone.includes(search)
  );

  return (
    <div className="min-h-screen bg-slate-100 p-8">
      <h1 className="text-3xl font-bold text-slate-900">
        Women Safety
      </h1>

      <p className="text-slate-500 mt-2">
        Emergency assistance and safety management
      </p>

      {/* SOS SECTION */}
      <div className="bg-white rounded-xl shadow-sm p-8 mt-8 max-w-3xl">
        <h2 className="text-xl font-bold text-slate-800">
          Emergency SOS
        </h2>

        <p className="text-slate-500 mt-2">
          Click SOS to capture your GPS location and find the nearest police station.
        </p>

        <div className="flex justify-center my-10">
          <button
            onClick={handleSOS}
            disabled={loading}
            className="w-40 h-40 rounded-full bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white text-2xl font-bold shadow-xl"
          >
            {loading ? "Sending..." : status === "Safe" ? "SOS" : "SENT"}
          </button>
        </div>

        <div className="bg-slate-50 rounded-lg p-5 text-center">
          <p className="text-slate-500">Current Status</p>

          <h3 className={`text-xl font-bold mt-2 ${
            status === "Safe" ? "text-green-600" : "text-red-600"
          }`}>
            {status}
          </h3>
        </div>

        {/* GPS LOCATION */}
        {coordinates && (
          <div className="bg-blue-50 p-4 rounded-lg mt-4">
            <h3 className="font-bold text-blue-800">
              Your Current GPS Location
            </h3>

            <p className="text-sm mt-2">
              Latitude: {coordinates.latitude}
            </p>

            <p className="text-sm">
              Longitude: {coordinates.longitude}
            </p>

            <a
              href={`https://www.google.com/maps?q=${coordinates.latitude},${coordinates.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="inline-block mt-3 text-blue-700 font-bold underline"
            >
              View My Location on Google Maps
            </a>
          </div>
        )}

        {/* NEAREST POLICE STATION */}
        {stationLoading && (
          <div className="mt-4 bg-yellow-50 p-4 rounded-lg text-yellow-800">
            Finding nearest police station...
          </div>
        )}

        {nearestStation && (
          <div className="mt-4 bg-green-50 border border-green-200 p-5 rounded-lg">
            <h3 className="text-lg font-bold text-green-800">
              Nearest Police Station
            </h3>

            <p className="mt-3 font-semibold text-slate-800">
              {nearestStation.name}
            </p>

            <p className="text-slate-600 mt-1">
              Distance: {nearestStation.distance_km} km
            </p>

            <a
              href={nearestStation.maps_url}
              target="_blank"
              rel="noreferrer"
              className="inline-block mt-4 bg-green-700 text-white px-5 py-2 rounded-lg"
            >
              Get Directions
            </a>
          </div>
        )}

        {status !== "Safe" && (
          <button
            onClick={resetStatus}
            className="mt-4 w-full bg-slate-700 text-white p-3 rounded-lg"
          >
            Reset Status
          </button>
        )}
      </div>

      {/* REGISTRATION */}
      <div className="bg-white rounded-xl shadow-sm p-8 mt-6 max-w-3xl">
        <h2 className="text-xl font-bold mb-5">
          {editId ? "Edit Women Safety Report" : "Women Safety Registration"}
        </h2>

        <div className="space-y-4">
          <input
            type="text"
            placeholder="Enter Your Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-slate-300 rounded-lg p-3 outline-none"
          />

          <input
            type="tel"
            placeholder="Enter Phone Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full border border-slate-300 rounded-lg p-3 outline-none"
          />

          <input
            type="text"
            placeholder="Location will be captured when SOS is clicked"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full border border-slate-300 rounded-lg p-3 outline-none"
          />

          <button
            onClick={handleSubmit}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-lg font-bold"
          >
            {editId ? "Update Report" : "Submit Report"}
          </button>

          {editId && (
            <button
              onClick={handleCancel}
              className="w-full bg-slate-600 text-white p-3 rounded-lg"
            >
              Cancel
            </button>
          )}

          {message && (
            <p className="text-center font-medium text-blue-700">
              {message}
            </p>
          )}
        </div>
      </div>

      {/* EMERGENCY CONTACTS */}
      <div className="bg-white rounded-xl shadow-sm p-8 mt-6 max-w-3xl">
        <h2 className="text-xl font-bold mb-5">
          Emergency Contacts
        </h2>

        {contacts.map((contact, index) => (
          <div
            key={index}
            className="flex justify-between items-center border-b border-slate-200 py-4"
          >
            <span className="font-medium text-slate-700">
              {contact.name}
            </span>

            <a
              href={`tel:${contact.number}`}
              className="text-blue-600 font-bold"
            >
              {contact.number}
            </a>
          </div>
        ))}
      </div>

      {/* REPORTS */}
      <div className="bg-white rounded-xl shadow-sm p-8 mt-6">
        <h2 className="text-xl font-bold mb-5">
          Women Safety Reports
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-slate-50 p-5 rounded-lg">
            <p className="text-slate-500">Total Reports</p>
            <h2 className="text-2xl font-bold">{alerts.length}</h2>
          </div>

          <div className="bg-red-50 p-5 rounded-lg">
            <p className="text-slate-500">Active Alerts</p>
            <h2 className="text-2xl font-bold text-red-600">
              {alerts.filter(a => a.emergency_status === "Active").length}
            </h2>
          </div>

          <div className="bg-green-50 p-5 rounded-lg">
            <p className="text-slate-500">Resolved Alerts</p>
            <h2 className="text-2xl font-bold text-green-600">
              {alerts.filter(a => a.emergency_status === "Resolved").length}
            </h2>
          </div>
        </div>

        <input
          type="text"
          placeholder="Search by name or phone number..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full border border-slate-300 rounded-lg p-3 mb-5 outline-none"
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Name</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Location</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredAlerts.map((item) => (
                <tr key={item.id} className="border-b border-slate-200">
                  <td className="p-3">{item.id}</td>
                  <td className="p-3">{item.name}</td>
                  <td className="p-3">{item.phone}</td>
                  <td className="p-3">{item.location}</td>

                  <td className="p-3">
                    <select
                      value={item.emergency_status || "Active"}
                      onChange={(e) => updateStatus(item, e.target.value)}
                      className="border border-slate-300 rounded-lg p-2"
                    >
                      <option value="Active">Active</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </td>

                  <td className="p-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(item)}
                        className="bg-blue-600 text-white px-3 py-2 rounded-lg"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(item.id)}
                        className="bg-red-600 text-white px-3 py-2 rounded-lg"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredAlerts.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-5 text-center text-slate-500">
                    No Women Safety Reports Found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default WomenSafety;
