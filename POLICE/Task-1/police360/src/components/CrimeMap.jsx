
import { useState, useEffect } from "react";

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

const API = "http://127.0.0.1:5000";

const CrimeMap = () => {

  const [locations, setLocations] = useState([]);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // GET CRIME AND SOS LOCATIONS

  const getMapData = async () => {

    try {

      const [crimeResponse, sosResponse] = await Promise.all([
        fetch(`${API}/api/crime-locations`),
        fetch(`${API}/api/women-safety`)
      ]);

      const crimeData = await crimeResponse.json();
      const sosData = await sosResponse.json();

      if (!crimeResponse.ok || crimeData.error) {
        throw new Error(crimeData.error || "Crime locations failed");
      }

      if (!sosResponse.ok || sosData.error) {
        throw new Error(sosData.error || "SOS locations failed");
      }

      setLocations(Array.isArray(crimeData) ? crimeData : []);

      setSosAlerts(
        Array.isArray(sosData)
          ? sosData.filter(
              (item) => item.emergency_status === "Active"
            )
          : []
      );

      setError("");

    } catch (err) {

      console.error("Map Error:", err);
      setError(err.message);

    } finally {

      setLoading(false);

    }

  };

  // AUTO REFRESH

  useEffect(() => {

    getMapData();

    const interval = setInterval(getMapData, 5000);

    return () => clearInterval(interval);

  }, []);

  // RISK COLORS

  const getRiskColor = (risk) => {

    switch (risk?.toLowerCase()) {

      case "low":
        return "#22c55e";

      case "medium":
        return "#eab308";

      case "high":
        return "#ef4444";

      case "critical":
        return "#7e22ce";

      default:
        return "#64748b";

    }

  };

  return (

    <div className="bg-white p-6 rounded-xl shadow-sm mt-8">

      <h2 className="text-2xl font-bold text-slate-800 mb-5">
        Crime & SOS Live Location Map
      </h2>

      {/* MAP LEGEND */}

      <div className="flex flex-wrap gap-5 mb-5">

        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-full bg-green-500"></span>
          Low Risk
        </div>

        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-full bg-yellow-500"></span>
          Medium Risk
        </div>

        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-full bg-red-500"></span>
          High Risk
        </div>

        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-full bg-purple-700"></span>
          Critical Risk
        </div>

        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-full bg-pink-600"></span>
          Active SOS
        </div>

      </div>

      {/* STATUS */}

      {loading && (
        <p className="text-blue-600 mb-4">
          Loading map locations...
        </p>
      )}

      {error && (
        <p className="text-red-600 mb-4">
          Map Error: {error}
        </p>
      )}

      {/* MAP */}

      <MapContainer
        center={[10.8505, 78.6500]}
        zoom={6}
        scrollWheelZoom={true}
        style={{
          height: "450px",
          width: "100%",
          borderRadius: "12px"
        }}
      >

        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* CRIME MARKERS */}

        {locations.map((location) => {

          const latitude = Number(location.latitude);
          const longitude = Number(location.longitude);

          if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            Math.abs(latitude) > 90 ||
            Math.abs(longitude) > 180
          ) {
            return null;
          }

          return (

            <CircleMarker
              key={`crime-${location.id || location.area_name}`}
              center={[latitude, longitude]}
              radius={12}
              pathOptions={{
                color: getRiskColor(location.risk_level),
                fillColor: getRiskColor(location.risk_level),
                fillOpacity: 0.8,
                weight: 2
              }}
            >

              <Popup>

                <h3>
                  <b>{location.area_name}</b>
                </h3>

                <p>
                  Crime Reports: {location.crime_count}
                </p>

                <p>
                  Risk Level: {location.risk_level}
                </p>

              </Popup>

            </CircleMarker>

          );

        })}

        {/* SOS LOCATION MARKERS */}

        {sosAlerts.map((item) => {

          const latitude = Number(item.latitude);
          const longitude = Number(item.longitude);

          if (
            item.latitude == null ||
            item.longitude == null ||
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            Math.abs(latitude) > 90 ||
            Math.abs(longitude) > 180
          ) {
            return null;
          }

          return (

            <CircleMarker
              key={`sos-${item.id}`}
              center={[latitude, longitude]}
              radius={16}
              pathOptions={{
                color: "#be123c",
                fillColor: "#ec4899",
                fillOpacity: 1,
                weight: 4
              }}
            >

              <Popup>

                <h3 className="text-red-600">
                  <b>🚨 EMERGENCY SOS</b>
                </h3>

                <p>
                  <b>Name:</b> {item.name}
                </p>

                <p>
                  <b>Phone:</b> {item.phone}
                </p>

                <p>
                  <b>Latitude:</b> {latitude}
                </p>

                <p>
                  <b>Longitude:</b> {longitude}
                </p>

                <p>
                  <b>Location:</b> {item.location}
                </p>

                <p className="text-red-600">
                  <b>Status: ACTIVE</b>
                </p>

              </Popup>

            </CircleMarker>

          );

        })}

      </MapContainer>

      {/* SOS COUNT */}

      <div className="mt-5 bg-red-50 border border-red-200 rounded-lg p-4">

        <h3 className="font-bold text-red-700">
          🚨 Active SOS Alerts
        </h3>

        <p className="text-2xl font-bold text-red-600 mt-2">
          {sosAlerts.length}
        </p>

        <p className="text-sm text-slate-600 mt-1">
          Active emergency records
        </p>

      </div>

      <p className="text-sm text-slate-500 mt-4">
        Map data refreshes every 5 seconds.
      </p>

      <p className="text-xs text-orange-600 mt-2">
        SOS markers require valid latitude and longitude in the database.
      </p>

    </div>

  );

};

export default CrimeMap;
