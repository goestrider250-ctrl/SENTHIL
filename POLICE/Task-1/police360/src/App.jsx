
import { useState, useEffect, useRef } from "react";

import Cybercrime from "./components/Cybercrime";
import WomenSafety from "./components/WomenSafety";
import Traffic from "./components/Traffic";
import CrimeAnalysis from "./components/CrimeAnalysis";
import CrimeMap from "./components/CrimeMap";
import OfficerManagement from "./components/OfficerManagement";
import DailyReport from "./components/DailyReport";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";

const districts = [
  "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore",
  "Cuddalore", "Dharmapuri", "Dindigul", "Erode",
  "Kallakurichi", "Kancheepuram", "Kanniyakumari", "Karur",
  "Krishnagiri", "Madurai", "Mayiladuthurai", "Nagapattinam",
  "Namakkal", "Nilgiris", "Perambalur", "Pudukkottai",
  "Ramanathapuram", "Ranipet", "Salem", "Sivaganga",
  "Tenkasi", "Thanjavur", "Theni", "Thoothukudi",
  "Tiruchirappalli", "Tirunelveli", "Tirupathur", "Tiruppur",
  "Tiruvallur", "Tiruvannamalai", "Tiruvarur", "Vellore",
  "Viluppuram", "Virudhunagar"
];

const API = "http://127.0.0.1:5000";

const App = () => {

  const [active, setActive] = useState("Dashboard");

  const [dashboard, setDashboard] = useState({
    cybercrime: 0,
    women_safety: 0,
    traffic: 0,
    crime: 0
  });

  const [riskStats, setRiskStats] = useState({
    low: 0, medium: 0, high: 0, critical: 0
  });

  const [alerts, setAlerts] = useState([]);
  const [womenAlerts, setWomenAlerts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [dailyReport, setDailyReport] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(false);

  // SOS POPUP
  const [sosNotification, setSosNotification] = useState(null);

  // DESKTOP NOTIFICATION
  const [desktopNotification, setDesktopNotification] = useState(
    "Notification" in window && Notification.permission === "granted"
  );

  const soundContextRef = useRef(null);
  const previousSOS = useRef(null);
  const soundEnabledRef = useRef(false);

  const desktopNotificationRef = useRef(
    "Notification" in window && Notification.permission === "granted"
  );

  // SOS SOUND - 5 SECONDS

  const playSOSSound = () => {

    const audio = soundContextRef.current;

    if (!audio || audio.state !== "running") return;

    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.connect(gain);
    gain.connect(audio.destination);

    const now = audio.currentTime;

    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(850, now);

    for (let i = 1; i <= 10; i++) {
      oscillator.frequency.setValueAtTime(
        i % 2 === 0 ? 850 : 1100,
        now + i * 0.5
      );
    }

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.setValueAtTime(0.2, now + 4.8);
    gain.gain.linearRampToValueAtTime(0, now + 5);

    oscillator.start(now);
    oscillator.stop(now + 5);

  };

  // SOUND ON / OFF

  const toggleSound = async () => {

    try {

      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContextClass) {
        alert("Audio not supported in this browser");
        return;
      }

      if (soundEnabledRef.current) {
        soundEnabledRef.current = false;
        setSoundEnabled(false);
        return;
      }

      if (!soundContextRef.current) {
        soundContextRef.current = new AudioContextClass();
      }

      await soundContextRef.current.resume();

      soundEnabledRef.current = true;
      setSoundEnabled(true);

      playSOSSound();

    } catch (err) {
      console.error("Sound Error:", err);
      alert("Unable to enable sound");
    }

  };

  // ENABLE DESKTOP NOTIFICATION

  const enableNotification = async () => {

    if (!("Notification" in window)) {
      alert("Notifications are not supported in this browser");
      return;
    }

    try {

      const permission = await Notification.requestPermission();

      if (permission === "granted") {

        desktopNotificationRef.current = true;
        setDesktopNotification(true);

        new Notification("POLICE360", {
          body: "Desktop notifications enabled successfully!"
        });

      } else {

        desktopNotificationRef.current = false;
        setDesktopNotification(false);

        alert("Please allow notifications in browser settings");

      }

    } catch (err) {

      console.error("Notification Error:", err);
      alert("Unable to enable notifications");

    }

  };

  // FETCH DASHBOARD DATA

  const getDashboardData = async () => {

    try {

      const [
        dashboardResponse,
        locationResponse,
        alertResponse,
        predictionResponse,
        dailyResponse,
        womenResponse
      ] = await Promise.all([

        fetch(`${API}/api/dashboard`),
        fetch(`${API}/api/crime-locations`),
        fetch(`${API}/api/crime-alerts`),
        fetch(`${API}/api/crime-prediction`),
        fetch(`${API}/api/daily-report`),
        fetch(`${API}/api/women-safety`)

      ]);

      const data = await dashboardResponse.json();
      const locationData = await locationResponse.json();
      const alertData = await alertResponse.json();
      const predictionData = await predictionResponse.json();
      const dailyData = await dailyResponse.json();
      const womenData = await womenResponse.json();

      if (!dashboardResponse.ok || data.error) {
        throw new Error(data.error || "Dashboard fetch failed");
      }

      if (!locationResponse.ok || locationData.error) {
        throw new Error(locationData.error || "Location fetch failed");
      }

      if (!alertResponse.ok || alertData.error) {
        throw new Error(alertData.error || "Alerts fetch failed");
      }

      if (!predictionResponse.ok || predictionData.error) {
        throw new Error(predictionData.error || "Prediction fetch failed");
      }

      if (!dailyResponse.ok || dailyData.error) {
        throw new Error(dailyData.error || "Daily report fetch failed");
      }

      if (!womenResponse.ok || womenData.error) {
        throw new Error(womenData.error || "Women safety fetch failed");
      }

      setDashboard({
        cybercrime: data.cybercrime ?? 0,
        women_safety: data.women ?? data.women_safety ?? 0,
        traffic: data.traffic ?? 0,
        crime: data.crime ?? 0
      });

      setLocations(Array.isArray(locationData) ? locationData : []);
      setPredictions(Array.isArray(predictionData) ? predictionData : []);
      setAlerts(Array.isArray(alertData) ? alertData : []);

      // SOS DETECTION + POPUP + DESKTOP NOTIFICATION

      const activeSOS = Array.isArray(womenData)
        ? womenData
            .filter(item => item.emergency_status === "Active")
            .map(item => item.id)
        : [];

      if (previousSOS.current === null) {

        previousSOS.current = activeSOS;

      } else {

        const newSOS = activeSOS.filter(
          id => !previousSOS.current.includes(id)
        );

        if (newSOS.length > 0) {

          if (soundEnabledRef.current) {
            playSOSSound();
          }

          const latestSOS = womenData.find(
            item => item.id === newSOS[newSOS.length - 1]
          );

          if (latestSOS) {

            setSosNotification(latestSOS);

            // DESKTOP NOTIFICATION

            if (
              desktopNotificationRef.current &&
              "Notification" in window &&
              Notification.permission === "granted"
            ) {

              new Notification("🚨 NEW SOS ALERT - POLICE360", {
                body: `Name: ${latestSOS.name}
Phone: ${latestSOS.phone}
Location: ${latestSOS.location}`,
                tag: `sos-${latestSOS.id}`,
                requireInteraction: true
              });

            }

          }

        }

        previousSOS.current = activeSOS;

      }

      setWomenAlerts(Array.isArray(womenData) ? womenData : []);
      setDailyReport(dailyData);

      const stats = {
        low: 0, medium: 0, high: 0, critical: 0
      };

      if (Array.isArray(locationData)) {

        locationData.forEach(location => {

          const risk = location.risk_level?.toLowerCase();

          if (risk === "low") stats.low++;
          else if (risk === "medium") stats.medium++;
          else if (risk === "high") stats.high++;
          else if (risk === "critical") stats.critical++;

        });

      }

      setRiskStats(stats);
      setError("");

    } catch (err) {

      console.error("Dashboard Error:", err);
      setError(err.message || "Backend connection failed");

    } finally {

      setLoading(false);

    }

  };

  // AUTO REFRESH

  useEffect(() => {

    getDashboardData();

    const interval = setInterval(getDashboardData, 5000);

    return () => clearInterval(interval);

  }, []);

  // RESOLVE SOS

  const resolveSOS = async (item) => {

    try {

      const response = await fetch(
        `${API}/api/women-safety/${item.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: item.name,
            phone: item.phone,
            location: item.location,
            emergency_status: "Resolved"
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to resolve alert");
      }

      if (sosNotification?.id === item.id) {
        setSosNotification(null);
      }

      await getDashboardData();

    } catch (err) {

      console.error("SOS Update Error:", err);
      setError(err.message);

    }

  };

  // GOOGLE MAPS

  const getMapLink = (item) => {

    if (
      item.latitude !== null &&
      item.latitude !== undefined &&
      item.latitude !== "" &&
      item.longitude !== null &&
      item.longitude !== undefined &&
      item.longitude !== ""
    ) {

      return `https://www.google.com/maps?q=${item.latitude},${item.longitude}`;

    }

    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.location || "")}`;

  };

  const chartData = [
    { name: "Cybercrime", reports: dashboard.cybercrime },
    { name: "Women Safety", reports: dashboard.women_safety },
    { name: "Traffic", reports: dashboard.traffic },
    { name: "Crime", reports: dashboard.crime }
  ];

  const riskChartData = [
    { name: "Low", count: riskStats.low },
    { name: "Medium", count: riskStats.medium },
    { name: "High", count: riskStats.high },
    { name: "Critical", count: riskStats.critical }
  ];

  const menu = [
    { name: "Dashboard", icon: "▦" },
    { name: "Cybercrime", icon: "⌘" },
    { name: "Women Safety", icon: "♙" },
    { name: "Traffic Management", icon: "▣" },
    { name: "Crime Analysis", icon: "⌕" },
    { name: "Officer Management", icon: "♟" },
    { name: "Daily Intelligence Report", icon: "▤" }
  ];

  const getAlertColor = (crimeType) => {

    const type = crimeType?.toLowerCase();

    if (type?.includes("murder") || type?.includes("robbery")) {
      return "border-red-500 bg-red-950/30";
    }

    if (type?.includes("theft") || type?.includes("fraud")) {
      return "border-orange-500 bg-orange-950/20";
    }

    return "border-blue-500 bg-blue-950/20";

  };

  const getPredictionColor = (risk) => {

    if (risk?.toLowerCase().includes("very high")) return "text-purple-400";
    if (risk?.toLowerCase().includes("high")) return "text-red-400";
    if (risk?.toLowerCase().includes("moderate")) return "text-yellow-400";

    return "text-green-400";

  };

  // PAGE NAVIGATION

  const renderPage = () => {

    switch (active) {

      case "Cybercrime": return <Cybercrime />;
      case "Women Safety": return <WomenSafety />;
      case "Traffic Management": return <Traffic />;
      case "Crime Analysis": return <CrimeAnalysis />;
      case "Officer Management": return <OfficerManagement />;
      case "Daily Intelligence Report": return <DailyReport />;

      default:

        return (

          <div className="p-5 md:p-8 space-y-7">

            <div className="flex flex-wrap justify-between items-center gap-4">

              <div>
                <p className="text-blue-400 text-xs font-bold tracking-[3px]">TAMIL NADU POLICE</p>
                <h1 className="text-3xl font-bold text-white mt-2">State Command Centre</h1>
                <p className="text-slate-400 mt-2">Statewide Crime Monitoring & Intelligence Dashboard</p>
              </div>

              <div className="bg-slate-800 border border-slate-700 rounded-xl px-5 py-3">
                <p className="text-xs text-slate-400">SYSTEM STATUS</p>
                <p className="text-green-400 font-semibold mt-1">● MONITORING ACTIVE</p>
              </div>

            </div>

            {loading && <p className="text-blue-400">Loading dashboard...</p>}
            {error && <p className="text-red-400">Backend connection failed: {error}</p>}
            {!loading && !error && <p className="text-green-400 text-sm">● Backend connected successfully</p>}

            {/* MAIN STATISTICS */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

              {[
                { title: "Cybercrime Reports", value: dashboard.cybercrime, icon: "⌘" },
                { title: "Women Safety Alerts", value: dashboard.women_safety, icon: "♙" },
                { title: "Traffic Reports", value: dashboard.traffic, icon: "▣" },
                { title: "Crime Reports", value: dashboard.crime, icon: "⚠" }
              ].map(item => (

                <div key={item.title} className="bg-slate-900 border border-slate-700 rounded-xl p-6">
                  <div className="flex justify-between items-center">
                    <p className="text-slate-400 text-sm">{item.title}</p>
                    <span className="text-2xl text-blue-400">{item.icon}</span>
                  </div>
                  <h2 className="text-4xl font-bold text-white mt-5">{item.value}</h2>
                  <p className="text-slate-500 text-xs mt-3">Total registered reports</p>
                </div>

              ))}

            </div>

            {/* DISTRICTS */}

            <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">

              <div className="flex justify-between items-center flex-wrap gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">Tamil Nadu District Monitoring</h2>
                  <p className="text-slate-400 text-sm mt-1">Statewide district coverage</p>
                </div>
                <span className="bg-blue-950 text-blue-400 px-4 py-2 rounded-lg text-sm">38 Districts</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 mt-6">

                {districts.map(district => (
                  <div key={district} className="bg-slate-800 border border-slate-700 rounded-lg p-3">
                    <p className="text-slate-200 text-sm font-medium">{district}</p>
                    <p className="text-green-400 text-xs mt-2">● Listed</p>
                  </div>
                ))}

              </div>

              <p className="text-yellow-400 text-xs mt-5">
                * District list is for dashboard coverage. District-level live police data is not connected.
              </p>

            </div>

            {/* RISK STATISTICS */}

            <div>
              <h2 className="text-xl font-bold text-white mb-5">Crime Risk Monitoring</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

                {[
                  { name: "Low Risk", value: riskStats.low, color: "text-green-400", border: "border-green-500" },
                  { name: "Medium Risk", value: riskStats.medium, color: "text-yellow-400", border: "border-yellow-500" },
                  { name: "High Risk", value: riskStats.high, color: "text-red-400", border: "border-red-500" },
                  { name: "Critical Risk", value: riskStats.critical, color: "text-purple-400", border: "border-purple-500" }
                ].map(item => (
                  <div key={item.name} className={`bg-slate-900 border border-slate-700 border-l-4 ${item.border} rounded-xl p-6`}>
                    <p className="text-slate-400 text-sm">{item.name}</p>
                    <h2 className={`text-4xl font-bold mt-3 ${item.color}`}>{item.value}</h2>
                    <p className="text-slate-500 text-xs mt-2">Reported risk locations</p>
                  </div>
                ))}

              </div>
            </div>

            {/* HIGH RISK LOCATIONS */}

            <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">

              <h2 className="text-xl font-bold text-white mb-5">High-Risk Locations</h2>

              {locations.filter(item =>
                ["high", "critical"].includes(item.risk_level?.toLowerCase())
              ).length === 0 ? (
                <p className="text-slate-400 text-center py-8">No high-risk locations found.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {locations.filter(item =>
                    ["high", "critical"].includes(item.risk_level?.toLowerCase())
                  ).map((item, index) => (
                    <div key={item.area_name || index} className="bg-slate-800 border border-red-900 rounded-xl p-5">
                      <div className="flex justify-between items-center">
                        <h3 className="text-white font-bold">{item.area_name}</h3>
                        <span className="text-red-400">{item.risk_level}</span>
                      </div>
                      <h2 className="text-3xl font-bold text-white mt-4">{item.crime_count}</h2>
                      <p className="text-slate-400 text-sm mt-1">Total Crime Reports</p>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-slate-500 text-xs mt-5">* Risk levels are calculated from registered crime reports.</p>

            </div>

            {/* DAILY REPORT */}

            <div className="bg-slate-900 border border-blue-500/30 rounded-xl p-6">

              <h2 className="text-xl font-bold text-white mb-2">Daily Intelligence Report</h2>
              <p className="text-slate-400 text-sm mb-5">Tamil Nadu Daily Crime & Safety Summary</p>

              {dailyReport ? (
                <>
                  <p className="text-slate-400 text-sm mb-5">Report Date: {dailyReport.date}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {[
                      { title: "Today's Crimes", value: dailyReport.crime ?? 0, color: "text-red-400" },
                      { title: "Cybercrime", value: dailyReport.cybercrime ?? 0, color: "text-blue-400" },
                      { title: "Women Safety", value: dailyReport.women ?? dailyReport.women_safety ?? 0, color: "text-pink-400" },
                      { title: "Traffic Reports", value: dailyReport.traffic ?? 0, color: "text-yellow-400" }
                    ].map(item => (
                      <div key={item.title} className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                        <p className="text-slate-400 text-sm">{item.title}</p>
                        <h2 className={`text-3xl font-bold mt-4 ${item.color}`}>{item.value}</h2>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6">
                    <h3 className="text-white font-bold mb-4">High Risk Locations</h3>
                    {dailyReport.high_risk_locations?.length > 0 ? (
                      dailyReport.high_risk_locations.map((item, index) => (
                        <div key={item.area_name || index} className="bg-slate-800 border border-red-900 rounded-lg p-4 mb-3 flex justify-between items-center">
                          <div>
                            <p className="text-white font-semibold">{item.area_name}</p>
                            <p className="text-slate-400 text-sm mt-1">Crime Reports: {item.crime_count}</p>
                          </div>
                          <span className="text-red-400 font-bold">{item.risk_level}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-400 text-sm">No high-risk locations found.</p>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-slate-400">Loading daily report...</p>
              )}

              <p className="text-slate-500 text-xs mt-5">* Daily counts are based on reports stored in the project database.</p>

            </div>

            {/* AI PREDICTION */}

            <div className="bg-slate-900 border border-blue-500/30 rounded-xl p-6">

              <h2 className="text-xl font-bold text-white mb-2">AI Crime Prediction</h2>
              <p className="text-slate-400 text-sm mb-5">Location-wise crime risk classification</p>

              {predictions.length === 0 ? (
                <p className="text-slate-400 text-center py-8">No prediction data available.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {predictions.map((item, index) => (
                    <div key={item.area_name || index} className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                      <h3 className="text-white font-bold">{item.area_name}</h3>
                      <p className="text-slate-400 text-sm mt-4">Total Crime Reports</p>
                      <h2 className="text-3xl text-white font-bold mt-1">{item.crime_count}</h2>
                      <p className="text-slate-400 text-sm mt-4">Current Risk: {item.risk_level}</p>
                      <p className={`font-bold mt-2 ${getPredictionColor(item.prediction)}`}>{item.prediction}</p>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-yellow-400 text-xs mt-5">* Demo classification based on current registered crime counts. This is not a trained AI prediction model.</p>

            </div>

            {/* LIVE SOS ALERTS */}

            <div className="bg-slate-900 border border-red-500/40 rounded-xl p-6">

              <h2 className="text-xl font-bold text-white">Women Safety - LIVE SOS Alerts</h2>
              <p className="text-slate-400 text-sm mt-1 mb-6">Emergency alerts from registered users</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div className="bg-red-950/30 border border-red-900 rounded-lg p-4">
                  <p className="text-slate-400 text-sm">Active SOS Alerts</p>
                  <h2 className="text-3xl font-bold text-red-400 mt-2">
                    {womenAlerts.filter(item => item.emergency_status === "Active").length}
                  </h2>
                </div>

                <div className="bg-green-950/30 border border-green-900 rounded-lg p-4">
                  <p className="text-slate-400 text-sm">Resolved Alerts</p>
                  <h2 className="text-3xl font-bold text-green-400 mt-2">
                    {womenAlerts.filter(item => item.emergency_status === "Resolved").length}
                  </h2>
                </div>
              </div>

              {womenAlerts.filter(item => item.emergency_status === "Active").length === 0 ? (
                <div className="text-center py-10 bg-slate-800 rounded-lg">
                  <p className="text-green-400 text-lg font-semibold">No Active SOS Alerts</p>
                  <p className="text-slate-400 text-sm mt-2">No active emergency reports available.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {womenAlerts.filter(item => item.emergency_status === "Active").map(item => (
                    <div key={item.id} className="bg-red-950/30 border border-red-500 rounded-xl p-5">
                      <div className="flex flex-wrap justify-between gap-4">
                        <div>
                          <h3 className="text-red-400 font-bold text-lg">🚨 EMERGENCY SOS</h3>
                          <p className="text-white mt-3">Name: {item.name}</p>
                          <p className="text-white mt-2">Phone: {item.phone}</p>
                          <p className="text-white mt-2">Location: {item.location}</p>
                          <p className="text-slate-400 text-xs mt-3">Alert ID: #{item.id}</p>
                          <p className="text-yellow-400 text-sm mt-2">Status: {item.emergency_status}</p>
                        </div>

                        <div className="flex flex-col gap-2">
                          <a href={`tel:${item.phone}`} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-lg text-center">Call User</a>
                          <a href={getMapLink(item)} target="_blank" rel="noopener noreferrer" className="bg-orange-600 hover:bg-orange-700 text-white px-5 py-3 rounded-lg text-center">View Location</a>
                          <button onClick={() => resolveSOS(item)} className="bg-green-600 hover:bg-green-700 text-white px-5 py-3 rounded-lg">Resolve Alert</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-slate-500 text-xs mt-5">Dashboard refreshes alerts automatically every 5 seconds.</p>

            </div>

            {/* LIVE CRIME ALERTS */}

            <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">

              <h2 className="text-xl font-bold text-white mb-2">Live Crime Alerts</h2>
              <p className="text-slate-400 text-sm mt-1 mb-6">Latest registered crime reports</p>

              {alerts.length === 0 ? (
                <p className="text-slate-400 text-center py-10">No crime reports available.</p>
              ) : (
                <div className="space-y-3">
                  {alerts.map(alert => (
                    <div key={alert.id} className={`border-l-4 ${getAlertColor(alert.crime_type)} border-y border-r border-slate-700 rounded-lg p-4`}>
                      <div className="flex flex-wrap justify-between gap-3">
                        <div>
                          <h3 className="text-white font-bold">{alert.crime_type}</h3>
                          <p className="text-slate-400 text-sm mt-2">{alert.description}</p>
                          <p className="text-blue-400 text-sm mt-3">Location: {alert.location}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-slate-400">REPORT #{alert.id}</span>
                          <p className="text-slate-500 text-xs mt-3">{alert.reported_date}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

            </div>

            {/* CHARTS */}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

              <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
                <h2 className="text-white font-bold text-lg mb-6">Crime & Safety Analytics</h2>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="reports" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
                <h2 className="text-white font-bold text-lg mb-6">Crime Risk Analytics</h2>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={riskChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#a855f7" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

            </div>

            {/* CRIME MAP */}

            <div className="bg-slate-900 border border-slate-700 rounded-xl p-5">
              <h2 className="text-xl text-white font-bold mb-5">Crime Hotspot Monitoring</h2>
              <CrimeMap />
            </div>

            <div className="text-center text-slate-500 text-xs py-5">
              POLICE360 | Tamil Nadu State Command Centre
              <br />
              Hackathon Demonstration System
            </div>

          </div>

        );

    }

  };

  return (

    <div className="min-h-screen flex bg-slate-950">

      {/* SIDEBAR */}

      <aside className="w-64 min-h-screen bg-slate-900 border-r border-slate-800 p-5 shrink-0">

        <div className="mb-10">
          <h1 className="text-2xl font-bold text-blue-400 tracking-wider">POLICE360</h1>
          <p className="text-slate-500 text-xs mt-2">SMART POLICE SYSTEM</p>
        </div>

        <p className="text-slate-500 text-xs font-bold tracking-widest mb-4">COMMAND MENU</p>

        <div className="space-y-2">
          {menu.map(item => (
            <button
              key={item.name}
              onClick={() => setActive(item.name)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition ${
                active === item.name
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-950"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="text-sm font-medium">{item.name}</span>
            </button>
          ))}
        </div>

        <div className="mt-12 border-t border-slate-800 pt-5">
          <p className="text-slate-500 text-xs">SYSTEM VERSION</p>
          <p className="text-slate-300 text-sm mt-2">POLICE360 v1.0</p>
        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="flex-1 min-w-0">

        <header className="bg-slate-900 border-b border-slate-800 px-5 md:px-8 py-5 flex flex-wrap justify-between items-center gap-4">

          <div>
            <h2 className="text-white font-bold">{active}</h2>
            <p className="text-slate-500 text-xs mt-1">Tamil Nadu Police Intelligence Portal</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">

            {/* SOUND BUTTON */}

            <button
              onClick={toggleSound}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                soundEnabled
                  ? "bg-green-600 text-white"
                  : "bg-slate-700 text-slate-200"
              }`}
            >
              {soundEnabled ? "🔊 Sound ON" : "🔇 Sound OFF"}
            </button>

            {/* DESKTOP NOTIFICATION BUTTON */}

            <button
              onClick={enableNotification}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                desktopNotification
                  ? "bg-green-600 text-white"
                  : "bg-blue-600 text-white"
              }`}
            >
              {desktopNotification
                ? "🔔 Notifications ON"
                : "🔕 Enable Notifications"}
            </button>

            <div className="text-right">
              <p className="text-white text-sm font-semibold">Police Administrator</p>
              <p className="text-green-400 text-xs mt-1">● System Online</p>
            </div>

          </div>

        </header>

        {/* SOS POPUP NOTIFICATION */}

        {sosNotification && (

          <div className="fixed top-24 right-5 z-50 w-80 max-w-[calc(100vw-2rem)] bg-slate-900 border-2 border-red-500 rounded-xl shadow-2xl p-5">

            <div className="flex justify-between items-center">

              <h2 className="text-red-400 font-bold text-lg">
                🚨 NEW SOS ALERT!
              </h2>

              <button
                onClick={() => setSosNotification(null)}
                className="text-white text-xl"
              >
                ✕
              </button>

            </div>

            <div className="mt-4 space-y-2 text-sm text-white">

              <p>Name: {sosNotification.name}</p>
              <p>Phone: {sosNotification.phone}</p>
              <p>Location: {sosNotification.location}</p>
              <p className="text-yellow-400">Status: Active</p>

            </div>

            <div className="flex gap-2 mt-5">

              <a
                href={`tel:${sosNotification.phone}`}
                className="flex-1 text-center bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg"
              >
                Call
              </a>

              <a
                href={getMapLink(sosNotification)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 text-center bg-orange-600 hover:bg-orange-700 text-white p-2 rounded-lg"
              >
                Location
              </a>

            </div>

            <button
              onClick={() => setSosNotification(null)}
              className="w-full mt-3 bg-green-600 hover:bg-green-700 text-white p-2 rounded-lg"
            >
              Acknowledge Alert
            </button>

          </div>

        )}

        {renderPage()}

      </main>

    </div>

  );

};

export default App;
