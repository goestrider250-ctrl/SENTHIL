import { useState, useEffect, useRef, useCallback } from "react";

import Cybercrime from "./components/Cybercrime";
import WomenSafety from "./components/WomenSafety";
import Traffic from "./components/Traffic";
import CrimeAnalysis from "./components/CrimeAnalysis";
import CrimeMap from "./components/CrimeMap";
import OfficerManagement from "./components/OfficerManagement";
import DailyReport from "./components/DailyReport";
import cybercrimeImg from "./assets/cybercrime-card.jpg";
import womenSafetyImg from "./assets/women-safety-card.jpg";
import trafficImg from "./assets/traffic-card.jpg";
import crimeImg from "./assets/crime-card.jpg";
import dashboardBg from "./assets/daily-report-card.jpg";
import commandBanner from "./assets/officer-card.jpg";

import {
  getDashboard,
  getCrimeLocations,
  getCrimeAlerts,
  getCrimePredictions,
  getDailyReport,
  getWomenSafety,
  getTraffic,
  updateWomenSafety,
  resetDemoData,
  subscribeDataChanges,
} from "./services/storage";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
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
  "Viluppuram", "Virudhunagar",
];

const districtAliases = {
  Chennai: ["chennai", "t. nagar", "t nagar", "adyar", "anna nagar", "velachery", "tambaram", "mylapore", "guindy"],
  Coimbatore: ["coimbatore", "gandhipuram", "rs puram", "peelamedu"],
  Kancheepuram: ["kancheepuram", "kanchipuram"],
  Kanniyakumari: ["kanniyakumari", "kanyakumari", "nagercoil"],
  Krishnagiri: ["krishnagiri", "hosur"],
  Nilgiris: ["nilgiris", "ooty", "udhagamandalam"],
  Thoothukudi: ["thoothukudi", "tuticorin"],
  Tiruchirappalli: ["tiruchirappalli", "trichy"],
  Tirupathur: ["tirupathur", "tirupattur"],
  Tiruppur: ["tiruppur", "tirupur"],
  Viluppuram: ["viluppuram", "villupuram"],
  Sivaganga: ["sivaganga", "sivagangai"],
};

const matchesDistrict = (text, district) => {
  const value = String(text || "").toLowerCase();
  if (!value) return false;
  const aliases = districtAliases[district] || [district.toLowerCase()];
  return aliases.some((term) => value.includes(term));
};

const App = () => {
  const [active, setActive] = useState("Dashboard");
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const districtPanelRef = useRef(null);

  const [dashboard, setDashboard] = useState({
    cybercrime: 0,
    women_safety: 0,
    traffic: 0,
    crime: 0,
  });

  const [riskStats, setRiskStats] = useState({
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
  });

  const [alerts, setAlerts] = useState([]);
  const [womenAlerts, setWomenAlerts] = useState([]);
  const [trafficReports, setTrafficReports] = useState([]);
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
  const playSOSSound = useCallback(() => {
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
  }, []);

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
          body: "Desktop notifications enabled successfully!",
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

  // LOAD DASHBOARD DATA FROM LOCALSTORAGE
  const getDashboardData = useCallback(() => {
    try {
      const data = getDashboard();
      const locationData = getCrimeLocations();
      const alertData = getCrimeAlerts();
      const predictionData = getCrimePredictions();
      const dailyData = getDailyReport();
      const womenData = getWomenSafety();
      const trafficData = getTraffic();

      setDashboard({
        cybercrime: data.cybercrime ?? 0,
        women_safety: data.women ?? 0,
        traffic: data.traffic ?? 0,
        crime: data.crime ?? 0,
      });

      setLocations(locationData);
      setPredictions(predictionData);
      setAlerts(alertData);
      setTrafficReports(trafficData);

      // SOS DETECTION + POPUP + DESKTOP NOTIFICATION
      const activeSOS = womenData
        .filter((item) => item.emergency_status === "Active")
        .map((item) => item.id);

      if (previousSOS.current === null) {
        previousSOS.current = activeSOS;
      } else {
        const newSOS = activeSOS.filter(
          (id) => !previousSOS.current.includes(id)
        );

        if (newSOS.length > 0) {
          if (soundEnabledRef.current) {
            playSOSSound();
          }

          const latestSOS = womenData.find(
            (item) => item.id === newSOS[newSOS.length - 1]
          );

          if (latestSOS) {
            setSosNotification(latestSOS);

            if (
              desktopNotificationRef.current &&
              "Notification" in window &&
              Notification.permission === "granted"
            ) {
              new Notification("🚨 NEW SOS ALERT - POLICE360", {
                body: `Name: ${latestSOS.name}\nPhone: ${latestSOS.phone}\nLocation: ${latestSOS.location}`,
                tag: `sos-${latestSOS.id}`,
                requireInteraction: true,
              });
            }
          }
        }

        previousSOS.current = activeSOS;
      }

      setWomenAlerts(womenData);
      setDailyReport(dailyData);

      const stats = { low: 0, medium: 0, high: 0, critical: 0 };
      locationData.forEach((location) => {
        const risk = location.risk_level?.toLowerCase();
        if (risk === "low") stats.low++;
        else if (risk === "medium") stats.medium++;
        else if (risk === "high") stats.high++;
        else if (risk === "critical") stats.critical++;
      });

      setRiskStats(stats);
      setError("");
    } catch (err) {
      console.error("Dashboard Error:", err);
      setError(err.message || "LocalStorage read failed");
    } finally {
      setLoading(false);
    }
  }, [playSOSSound]);

  // INITIAL LOAD + LIVE SYNC (SAME TAB & ACROSS TABS)
  useEffect(() => {
    getDashboardData();
    const unsubscribe = subscribeDataChanges(getDashboardData);
    return unsubscribe;
  }, [getDashboardData]);

  // RESOLVE SOS
  const resolveSOS = (item) => {
    try {
      updateWomenSafety(item.id, {
        name: item.name,
        phone: item.phone,
        location: item.location,
        emergency_status: "Resolved",
      });

      if (sosNotification?.id === item.id) {
        setSosNotification(null);
      }

      getDashboardData();
    } catch (err) {
      console.error("SOS Update Error:", err);
      setError(err.message);
    }
  };

  // RESET DEMO DATA
  const handleResetDemoData = () => {
    if (!window.confirm("Reset all POLICE360 data in localStorage to demo defaults?")) {
      return;
    }
    previousSOS.current = null;
    setSosNotification(null);
    resetDemoData();
    getDashboardData();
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

    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      item.location || ""
    )}`;
  };

  const chartData = [
    { name: "Cybercrime", reports: dashboard.cybercrime },
    { name: "Women Safety", reports: dashboard.women_safety },
    { name: "Traffic", reports: dashboard.traffic },
    { name: "Crime", reports: dashboard.crime },
  ];

  const riskChartData = [
    { name: "Low", count: riskStats.low },
    { name: "Medium", count: riskStats.medium },
    { name: "High", count: riskStats.high },
    { name: "Critical", count: riskStats.critical },
  ];

  const menu = [
    { name: "Dashboard", icon: "▦" },
    { name: "Cybercrime", icon: "⌘" },
    { name: "Women Safety", icon: "♙" },
    { name: "Traffic Management", icon: "▣" },
    { name: "Crime Analysis", icon: "⌕" },
    { name: "Officer Management", icon: "♟" },
    { name: "Daily Intelligence Report", icon: "▤" },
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
      case "Cybercrime":
        return <Cybercrime />;
      case "Women Safety":
        return <WomenSafety />;
      case "Traffic Management":
        return <Traffic />;
      case "Crime Analysis":
        return <CrimeAnalysis />;
      case "Officer Management":
        return <OfficerManagement />;
      case "Daily Intelligence Report":
        return <DailyReport />;

      default:
        return (
          <div
            className="relative min-h-screen bg-slate-950 bg-cover bg-center bg-fixed"
            style={{ backgroundImage: `url(${dashboardBg})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-slate-950/82 to-blue-950/72 pointer-events-none" />

            <div className="relative z-10 p-5 md:p-8 space-y-7">
            {/* HERO BANNER */}
            <div className="relative overflow-hidden rounded-2xl border border-blue-500/35 shadow-2xl shadow-blue-950/40">
              <img
                src={commandBanner}
                alt="Tamil Nadu Police State Command Centre"
                className="absolute inset-0 h-full w-full object-cover object-center opacity-50"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-blue-950/40" />

              <div className="relative p-6 md:p-10 flex flex-wrap justify-between items-center gap-4">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/40 text-blue-200 text-xs font-bold tracking-[2px]">
                    TAMIL NADU POLICE • COMMAND CENTRE
                  </span>
                  <h1 className="text-3xl md:text-4xl font-bold text-white mt-3">
                    State Command Centre
                  </h1>
                  <p className="text-slate-300 mt-2 text-sm md:text-base">
                    Statewide Crime Monitoring &amp; Intelligence Dashboard
                  </p>
                </div>

                <div className="bg-slate-950/75 backdrop-blur-md border border-emerald-500/35 rounded-xl px-5 py-3">
                  <p className="text-xs text-slate-400">SYSTEM STATUS</p>
                  <p className="text-green-400 font-semibold mt-1">
                    ● LOCALSTORAGE ACTIVE
                  </p>
                </div>
              </div>
            </div>

            {loading && <p className="text-blue-400">Loading dashboard...</p>}
            {error && <p className="text-red-400">Storage error: {error}</p>}
            {!loading && !error && (
              <p className="text-green-400 text-sm">
                ● Data persisted locally in browser localStorage
              </p>
            )}

            {/* MAIN STATISTICS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {[
                {
                  title: "Cybercrime Reports",
                  subtitle: "Online threat monitoring",
                  value: dashboard.cybercrime,
                  icon: "⌘",
                  image: cybercrimeImg,
                  page: "Cybercrime",
                  accent: "border-cyan-500/40 hover:border-cyan-400",
                },
                {
                  title: "Women Safety Alerts",
                  subtitle: "Singapen Thittam",
                  value: dashboard.women_safety,
                  icon: "♙",
                  image: womenSafetyImg,
                  page: "Women Safety",
                  accent: "border-pink-500/40 hover:border-pink-400",
                },
                {
                  title: "Traffic Reports",
                  subtitle: "Smart road monitoring",
                  value: dashboard.traffic,
                  icon: "▣",
                  image: trafficImg,
                  page: "Traffic Management",
                  accent: "border-amber-500/40 hover:border-amber-400",
                },
                {
                  title: "Crime Reports",
                  subtitle: "Incident intelligence",
                  value: dashboard.crime,
                  icon: "⚠",
                  image: crimeImg,
                  page: "Crime Analysis",
                  accent: "border-red-500/40 hover:border-red-400",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  onClick={() => setActive(item.page)}
                  className={`group cursor-pointer overflow-hidden bg-slate-900 border ${item.accent} rounded-xl transition duration-300`}
                >
                  <div className="relative h-32 w-full overflow-hidden bg-slate-950">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/20 to-transparent" />
                    <span className="absolute top-3 right-3 bg-slate-950/75 border border-slate-700 rounded-lg px-2 py-1 text-lg text-blue-400 backdrop-blur-sm">
                      {item.icon}
                    </span>
                  </div>
                  <div className="p-5 pt-3">
                    <p className="text-slate-200 font-semibold text-sm">
                      {item.title}
                    </p>
                    <p className="text-blue-400 text-xs mt-1">{item.subtitle}</p>
                    <h2 className="text-4xl font-bold text-white mt-3">
                      {item.value}
                    </h2>
                    <p className="text-slate-500 text-xs mt-2">
                      Total registered reports
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* DISTRICTS */}
            <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700 rounded-xl p-6">
              <div className="flex justify-between items-center flex-wrap gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">
                    Tamil Nadu District Monitoring
                  </h2>
                  <p className="text-slate-400 text-sm mt-1">
                    Click any district to view its crime, SOS &amp; traffic reports
                  </p>
                </div>
                <span className="bg-blue-950 border border-blue-500/30 text-blue-300 px-4 py-2 rounded-lg text-sm font-medium">
                  38 Districts
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 mt-6">
                {districts.map((district) => {
                  const districtCrimes = alerts.filter((item) =>
                    matchesDistrict(item.location, district)
                  );
                  const districtSOS = womenAlerts.filter((item) =>
                    matchesDistrict(item.location, district)
                  );
                  const districtTraffic = trafficReports.filter((item) =>
                    matchesDistrict(item.location, district)
                  );
                  const districtLoc = locations.find((loc) =>
                    matchesDistrict(loc.area_name, district)
                  );
                  const activeDistrictSOS = districtSOS.filter(
                    (item) => item.emergency_status === "Active"
                  ).length;
                  const totalReports =
                    districtCrimes.length +
                    districtSOS.length +
                    districtTraffic.length;
                  const riskLevel = districtLoc?.risk_level?.toLowerCase();
                  const isSelected = selectedDistrict === district;

                  const dotColor =
                    riskLevel === "critical"
                      ? "bg-purple-400"
                      : riskLevel === "high" || activeDistrictSOS > 0
                      ? "bg-red-400"
                      : riskLevel === "medium" || totalReports > 0
                      ? "bg-yellow-400"
                      : "bg-emerald-400";

                  const statusText =
                    districtCrimes.length > 0
                      ? `${districtCrimes.length} Crime${
                          districtCrimes.length > 1 ? "s" : ""
                        }`
                      : activeDistrictSOS > 0
                      ? `${activeDistrictSOS} Active SOS`
                      : totalReports > 0
                      ? `${totalReports} Report${totalReports > 1 ? "s" : ""}`
                      : "Clear";

                  const statusTextColor =
                    riskLevel === "critical"
                      ? "text-purple-300"
                      : riskLevel === "high" || activeDistrictSOS > 0
                      ? "text-red-400"
                      : totalReports > 0
                      ? "text-yellow-300"
                      : "text-emerald-400";

                  return (
                    <button
                      type="button"
                      key={district}
                      onClick={() => {
                        const next = isSelected ? null : district;
                        setSelectedDistrict(next);
                        if (next) {
                          setTimeout(() => {
                            districtPanelRef.current?.scrollIntoView({
                              behavior: "smooth",
                              block: "nearest",
                            });
                          }, 60);
                        }
                      }}
                      className={`text-left rounded-lg p-3 border transition cursor-pointer ${
                        isSelected
                          ? "bg-blue-950/80 border-blue-400 ring-2 ring-blue-400/50 shadow-lg shadow-blue-950/60"
                          : totalReports > 0 || districtLoc
                          ? "bg-slate-800/90 border-slate-600 hover:border-blue-400 hover:bg-slate-800"
                          : "bg-slate-800/60 border-slate-700/80 hover:border-blue-500/60 hover:bg-slate-800"
                      }`}
                    >
                      <p className="text-slate-100 text-sm font-semibold truncate">
                        {district}
                      </p>
                      <div className="flex items-center gap-1.5 mt-2">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`}
                        />
                        <span
                          className={`text-xs font-medium truncate ${statusTextColor}`}
                        >
                          {statusText}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* SELECTED DISTRICT DETAILS PANEL */}
              {selectedDistrict &&
                (() => {
                  const dCrimes = alerts.filter((item) =>
                    matchesDistrict(item.location, selectedDistrict)
                  );
                  const dSOS = womenAlerts.filter((item) =>
                    matchesDistrict(item.location, selectedDistrict)
                  );
                  const dTraffic = trafficReports.filter((item) =>
                    matchesDistrict(item.location, selectedDistrict)
                  );
                  const dLoc = locations.find((loc) =>
                    matchesDistrict(loc.area_name, selectedDistrict)
                  );
                  const riskLevel = dLoc?.risk_level || "Normal";

                  const riskBadgeClass =
                    riskLevel.toLowerCase() === "critical"
                      ? "bg-purple-950 border-purple-500/50 text-purple-300"
                      : riskLevel.toLowerCase() === "high"
                      ? "bg-red-950 border-red-500/50 text-red-300"
                      : riskLevel.toLowerCase() === "medium"
                      ? "bg-yellow-950 border-yellow-500/50 text-yellow-300"
                      : "bg-emerald-950 border-emerald-500/50 text-emerald-300";

                  return (
                    <div
                      ref={districtPanelRef}
                      className="mt-6 bg-slate-950/85 border border-blue-500/40 rounded-2xl p-5 md:p-6 space-y-5 shadow-xl"
                    >
                      <div className="flex flex-wrap justify-between items-start gap-4 border-b border-slate-800 pb-4">
                        <div>
                          <p className="text-blue-400 text-xs font-bold tracking-[2px] uppercase">
                            District Incident Report
                          </p>
                          <div className="flex flex-wrap items-center gap-3 mt-1.5">
                            <h3 className="text-2xl font-bold text-white">
                              {selectedDistrict}
                            </h3>
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold border ${riskBadgeClass}`}
                            >
                              {riskLevel} Risk
                            </span>
                          </div>
                          {dLoc && (
                            <p className="text-slate-400 text-xs mt-1.5">
                              Tracked Area Count ({dLoc.area_name}):{" "}
                              <span className="text-white font-semibold">
                                {dLoc.crime_count}
                              </span>
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedDistrict(null)}
                          className="bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 px-3.5 py-2 rounded-lg text-sm font-medium"
                        >
                          ✕ Close
                        </button>
                      </div>

                      {/* DISTRICT SUMMARY STATS */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="bg-slate-900 border border-red-500/30 rounded-xl p-3.5">
                          <p className="text-xs text-slate-400">Crime Reports</p>
                          <p className="text-2xl font-bold text-red-400 mt-1">
                            {dCrimes.length}
                          </p>
                        </div>
                        <div className="bg-slate-900 border border-pink-500/30 rounded-xl p-3.5">
                          <p className="text-xs text-slate-400">
                            Women Safety / SOS
                          </p>
                          <p className="text-2xl font-bold text-pink-400 mt-1">
                            {dSOS.length}
                          </p>
                        </div>
                        <div className="bg-slate-900 border border-amber-500/30 rounded-xl p-3.5">
                          <p className="text-xs text-slate-400">
                            Traffic Reports
                          </p>
                          <p className="text-2xl font-bold text-amber-400 mt-1">
                            {dTraffic.length}
                          </p>
                        </div>
                        <div className="bg-slate-900 border border-blue-500/30 rounded-xl p-3.5">
                          <p className="text-xs text-slate-400">Hotspot Count</p>
                          <p className="text-2xl font-bold text-blue-400 mt-1">
                            {dLoc?.crime_count ?? dCrimes.length}
                          </p>
                        </div>
                      </div>

                      {/* CRIME REPORTS */}
                      <div>
                        <div className="flex justify-between items-center mb-3 flex-wrap gap-2">
                          <h4 className="text-white font-bold">
                            Crime Reports in {selectedDistrict}
                          </h4>
                          <button
                            type="button"
                            onClick={() => setActive("Crime Analysis")}
                            className="text-xs bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg font-medium"
                          >
                            + Manage / Add Crime
                          </button>
                        </div>

                        {dCrimes.length === 0 ? (
                          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 text-center">
                            <p className="text-emerald-400 text-sm font-medium">
                              No crime reports registered for {selectedDistrict}.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {dCrimes.map((alert) => (
                              <div
                                key={alert.id}
                                className={`border-l-4 ${getAlertColor(
                                  alert.crime_type
                                )} border-y border-r border-slate-700 rounded-xl p-4`}
                              >
                                <div className="flex flex-wrap justify-between gap-2">
                                  <div>
                                    <h5 className="text-white font-bold">
                                      {alert.crime_type}
                                    </h5>
                                    <p className="text-slate-300 text-sm mt-1">
                                      {alert.description}
                                    </p>
                                    <p className="text-blue-400 text-xs mt-2">
                                      Location: {alert.location}
                                    </p>
                                  </div>
                                  <div className="text-right space-y-1">
                                    <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-800 border border-slate-600 text-amber-300">
                                      {alert.status || "Pending"}
                                    </span>
                                    <p className="text-slate-500 text-xs">
                                      #{alert.id} • {alert.reported_date}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* WOMEN SAFETY ALERTS */}
                      {dSOS.length > 0 && (
                        <div>
                          <h4 className="text-pink-300 font-bold mb-3">
                            Women Safety / SOS Alerts ({dSOS.length})
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {dSOS.map((item) => (
                              <div
                                key={item.id}
                                className={`rounded-xl p-4 border ${
                                  item.emergency_status === "Active"
                                    ? "bg-red-950/35 border-red-500/60"
                                    : "bg-slate-900/80 border-slate-700"
                                }`}
                              >
                                <div className="flex justify-between items-start gap-2">
                                  <div>
                                    <p className="text-white font-semibold">
                                      {item.name}
                                    </p>
                                    <p className="text-slate-300 text-xs mt-1">
                                      📞 {item.phone}
                                    </p>
                                    <p className="text-slate-400 text-xs mt-1">
                                      📍 {item.location}
                                    </p>
                                  </div>
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                      item.emergency_status === "Active"
                                        ? "bg-red-500/20 text-red-300 border border-red-400/40"
                                        : "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                                    }`}
                                  >
                                    {item.emergency_status}
                                  </span>
                                </div>
                                <div className="flex flex-wrap gap-2 mt-3">
                                  <a
                                    href={`tel:${item.phone}`}
                                    className="text-xs bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded-lg"
                                  >
                                    Call
                                  </a>
                                  <a
                                    href={getMapLink(item)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs bg-orange-600 hover:bg-orange-500 text-white px-3 py-1 rounded-lg"
                                  >
                                    Map
                                  </a>
                                  {item.emergency_status === "Active" && (
                                    <button
                                      type="button"
                                      onClick={() => resolveSOS(item)}
                                      className="text-xs bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1 rounded-lg"
                                    >
                                      Resolve
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* TRAFFIC REPORTS */}
                      {dTraffic.length > 0 && (
                        <div>
                          <h4 className="text-amber-300 font-bold mb-3">
                            Traffic Reports ({dTraffic.length})
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {dTraffic.map((item) => (
                              <div
                                key={item.id}
                                className="bg-slate-900/80 border border-amber-500/30 rounded-xl p-4"
                              >
                                <div className="flex justify-between items-start gap-2">
                                  <div>
                                    <p className="text-white font-semibold">
                                      {item.issue_type} — {item.vehicle_number}
                                    </p>
                                    <p className="text-slate-300 text-xs mt-1">
                                      {item.description}
                                    </p>
                                    <p className="text-amber-300 text-xs mt-1">
                                      📍 {item.location}
                                    </p>
                                  </div>
                                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-600 text-slate-200">
                                    {item.status}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

              <p className="text-blue-300/80 text-xs mt-5">
                * Click any district above to inspect registered crimes, Women
                Safety SOS alerts, and traffic reports matching that district.
              </p>
            </div>

            {/* RISK STATISTICS */}
            <div>
              <h2 className="text-xl font-bold text-white mb-5">
                Crime Risk Monitoring
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                {[
                  {
                    name: "Low Risk",
                    value: riskStats.low,
                    color: "text-green-400",
                    border: "border-green-500",
                  },
                  {
                    name: "Medium Risk",
                    value: riskStats.medium,
                    color: "text-yellow-400",
                    border: "border-yellow-500",
                  },
                  {
                    name: "High Risk",
                    value: riskStats.high,
                    color: "text-red-400",
                    border: "border-red-500",
                  },
                  {
                    name: "Critical Risk",
                    value: riskStats.critical,
                    color: "text-purple-400",
                    border: "border-purple-500",
                  },
                ].map((item) => (
                  <div
                    key={item.name}
                    className={`bg-slate-900 border border-slate-700 border-l-4 ${item.border} rounded-xl p-6`}
                  >
                    <p className="text-slate-400 text-sm">{item.name}</p>
                    <h2 className={`text-4xl font-bold mt-3 ${item.color}`}>
                      {item.value}
                    </h2>
                    <p className="text-slate-500 text-xs mt-2">
                      Reported risk locations
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* HIGH RISK LOCATIONS */}
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
              <h2 className="text-xl font-bold text-white mb-5">
                High-Risk Locations
              </h2>

              {locations.filter((item) =>
                ["high", "critical"].includes(item.risk_level?.toLowerCase())
              ).length === 0 ? (
                <p className="text-slate-400 text-center py-8">
                  No high-risk locations found.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {locations
                    .filter((item) =>
                      ["high", "critical"].includes(
                        item.risk_level?.toLowerCase()
                      )
                    )
                    .map((item, index) => (
                      <div
                        key={item.area_name || index}
                        className="bg-slate-800 border border-red-900 rounded-xl p-5"
                      >
                        <div className="flex justify-between items-center">
                          <h3 className="text-white font-bold">
                            {item.area_name}
                          </h3>
                          <span className="text-red-400">
                            {item.risk_level}
                          </span>
                        </div>
                        <h2 className="text-3xl font-bold text-white mt-4">
                          {item.crime_count}
                        </h2>
                        <p className="text-slate-400 text-sm mt-1">
                          Total Crime Reports
                        </p>
                      </div>
                    ))}
                </div>
              )}

              <p className="text-slate-500 text-xs mt-5">
                * Risk levels are calculated from registered crime reports.
              </p>
            </div>

            {/* DAILY REPORT */}
            <div className="bg-slate-900 border border-blue-500/30 rounded-xl p-6">
              <h2 className="text-xl font-bold text-white mb-2">
                Daily Intelligence Report
              </h2>
              <p className="text-slate-400 text-sm mb-5">
                Tamil Nadu Daily Crime & Safety Summary
              </p>

              {dailyReport ? (
                <>
                  <p className="text-slate-400 text-sm mb-5">
                    Report Date: {dailyReport.date}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {[
                      {
                        title: "Today's Crimes",
                        value: dailyReport.crime ?? 0,
                        color: "text-red-400",
                      },
                      {
                        title: "Cybercrime",
                        value: dailyReport.cybercrime ?? 0,
                        color: "text-blue-400",
                      },
                      {
                        title: "Women Safety",
                        value: dailyReport.women ?? 0,
                        color: "text-pink-400",
                      },
                      {
                        title: "Traffic Reports",
                        value: dailyReport.traffic ?? 0,
                        color: "text-yellow-400",
                      },
                    ].map((item) => (
                      <div
                        key={item.title}
                        className="bg-slate-800 border border-slate-700 rounded-xl p-5"
                      >
                        <p className="text-slate-400 text-sm">{item.title}</p>
                        <h2 className={`text-3xl font-bold mt-4 ${item.color}`}>
                          {item.value}
                        </h2>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6">
                    <h3 className="text-white font-bold mb-4">
                      High Risk Locations
                    </h3>
                    {dailyReport.high_risk_locations?.length > 0 ? (
                      dailyReport.high_risk_locations.map((item, index) => (
                        <div
                          key={item.area_name || index}
                          className="bg-slate-800 border border-red-900 rounded-lg p-4 mb-3 flex justify-between items-center"
                        >
                          <div>
                            <p className="text-white font-semibold">
                              {item.area_name}
                            </p>
                            <p className="text-slate-400 text-sm mt-1">
                              Crime Reports: {item.crime_count}
                            </p>
                          </div>
                          <span className="text-red-400 font-bold">
                            {item.risk_level}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-400 text-sm">
                        No high-risk locations found.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-slate-400">Loading daily report...</p>
              )}

              <p className="text-slate-500 text-xs mt-5">
                * Daily counts are based on reports stored in browser
                localStorage.
              </p>
            </div>

            {/* AI PREDICTION */}
            <div className="bg-slate-900 border border-blue-500/30 rounded-xl p-6">
              <h2 className="text-xl font-bold text-white mb-2">
                AI Crime Prediction
              </h2>
              <p className="text-slate-400 text-sm mb-5">
                Location-wise crime risk classification
              </p>

              {predictions.length === 0 ? (
                <p className="text-slate-400 text-center py-8">
                  No prediction data available.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {predictions.map((item, index) => (
                    <div
                      key={item.area_name || index}
                      className="bg-slate-800 border border-slate-700 rounded-xl p-5"
                    >
                      <h3 className="text-white font-bold">{item.area_name}</h3>
                      <p className="text-slate-400 text-sm mt-4">
                        Total Crime Reports
                      </p>
                      <h2 className="text-3xl text-white font-bold mt-1">
                        {item.crime_count}
                      </h2>
                      <p className="text-slate-400 text-sm mt-4">
                        Current Risk: {item.risk_level}
                      </p>
                      <p
                        className={`font-bold mt-2 ${getPredictionColor(
                          item.prediction
                        )}`}
                      >
                        {item.prediction}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-yellow-400 text-xs mt-5">
                * Demo classification based on current registered crime counts.
                This is not a trained AI prediction model.
              </p>
            </div>

            {/* LIVE SOS ALERTS */}
            <div className="bg-slate-900 border border-red-500/40 rounded-xl p-6">
              <h2 className="text-xl font-bold text-white">
                Women Safety - LIVE SOS Alerts
              </h2>
              <p className="text-slate-400 text-sm mt-1 mb-6">
                Emergency alerts from registered users
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div className="bg-red-950/30 border border-red-900 rounded-lg p-4">
                  <p className="text-slate-400 text-sm">Active SOS Alerts</p>
                  <h2 className="text-3xl font-bold text-red-400 mt-2">
                    {
                      womenAlerts.filter(
                        (item) => item.emergency_status === "Active"
                      ).length
                    }
                  </h2>
                </div>

                <div className="bg-green-950/30 border border-green-900 rounded-lg p-4">
                  <p className="text-slate-400 text-sm">Resolved Alerts</p>
                  <h2 className="text-3xl font-bold text-green-400 mt-2">
                    {
                      womenAlerts.filter(
                        (item) => item.emergency_status === "Resolved"
                      ).length
                    }
                  </h2>
                </div>
              </div>

              {womenAlerts.filter((item) => item.emergency_status === "Active")
                .length === 0 ? (
                <div className="text-center py-10 bg-slate-800 rounded-lg">
                  <p className="text-green-400 text-lg font-semibold">
                    No Active SOS Alerts
                  </p>
                  <p className="text-slate-400 text-sm mt-2">
                    No active emergency reports available.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {womenAlerts
                    .filter((item) => item.emergency_status === "Active")
                    .map((item) => (
                      <div
                        key={item.id}
                        className="bg-red-950/30 border border-red-500 rounded-xl p-5"
                      >
                        <div className="flex flex-wrap justify-between gap-4">
                          <div>
                            <h3 className="text-red-400 font-bold text-lg">
                              🚨 EMERGENCY SOS
                            </h3>
                            <p className="text-white mt-3">Name: {item.name}</p>
                            <p className="text-white mt-2">
                              Phone: {item.phone}
                            </p>
                            <p className="text-white mt-2">
                              Location: {item.location}
                            </p>
                            <p className="text-slate-400 text-xs mt-3">
                              Alert ID: #{item.id}
                            </p>
                            <p className="text-yellow-400 text-sm mt-2">
                              Status: {item.emergency_status}
                            </p>
                          </div>

                          <div className="flex flex-col gap-2">
                            <a
                              href={`tel:${item.phone}`}
                              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-lg text-center"
                            >
                              Call User
                            </a>
                            <a
                              href={getMapLink(item)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-orange-600 hover:bg-orange-700 text-white px-5 py-3 rounded-lg text-center"
                            >
                              View Location
                            </a>
                            <button
                              onClick={() => resolveSOS(item)}
                              className="bg-green-600 hover:bg-green-700 text-white px-5 py-3 rounded-lg"
                            >
                              Resolve Alert
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}

              <p className="text-slate-500 text-xs mt-5">
                Alerts sync instantly across browser tabs via localStorage.
              </p>
            </div>

            {/* LIVE CRIME ALERTS */}
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
              <h2 className="text-xl font-bold text-white mb-2">
                Live Crime Alerts
              </h2>
              <p className="text-slate-400 text-sm mt-1 mb-6">
                Latest registered crime reports
              </p>

              {alerts.length === 0 ? (
                <p className="text-slate-400 text-center py-10">
                  No crime reports available.
                </p>
              ) : (
                <div className="space-y-3">
                  {alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`border-l-4 ${getAlertColor(
                        alert.crime_type
                      )} border-y border-r border-slate-700 rounded-lg p-4`}
                    >
                      <div className="flex flex-wrap justify-between gap-3">
                        <div>
                          <h3 className="text-white font-bold">
                            {alert.crime_type}
                          </h3>
                          <p className="text-slate-400 text-sm mt-2">
                            {alert.description}
                          </p>
                          <p className="text-blue-400 text-sm mt-3">
                            Location: {alert.location}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-slate-400">
                            REPORT #{alert.id}
                          </span>
                          <p className="text-slate-500 text-xs mt-3">
                            {alert.reported_date}
                          </p>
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
                <h2 className="text-white font-bold text-lg mb-6">
                  Crime & Safety Analytics
                </h2>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" allowDecimals={false} />
                    <Tooltip />
                    <Bar
                      dataKey="reports"
                      fill="#3b82f6"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
                <h2 className="text-white font-bold text-lg mb-6">
                  Crime Risk Analytics
                </h2>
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
              <h2 className="text-xl text-white font-bold mb-5">
                Crime Hotspot Monitoring
              </h2>
              <CrimeMap />
            </div>

            <div className="text-center text-slate-400 text-xs py-5">
              POLICE360 | Tamil Nadu State Command Centre
              <br />
              LocalStorage Demonstration System
            </div>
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
          <h1 className="text-2xl font-bold text-blue-400 tracking-wider">
            POLICE360
          </h1>
          <p className="text-slate-500 text-xs mt-2">
            SMART POLICE SYSTEM (LOCALSTORAGE)
          </p>
        </div>

        <p className="text-slate-500 text-xs font-bold tracking-widest mb-4">
          COMMAND MENU
        </p>

        <div className="space-y-2">
          {menu.map((item) => (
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

        <div className="mt-12 border-t border-slate-800 pt-5 space-y-3">
          <div>
            <p className="text-slate-500 text-xs">STORAGE MODE</p>
            <p className="text-green-400 text-sm mt-1">Browser localStorage</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs">SYSTEM VERSION</p>
            <p className="text-slate-300 text-sm mt-1">POLICE360 v1.0</p>
          </div>
          <button
            onClick={handleResetDemoData}
            className="w-full mt-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs py-2 px-3 rounded-lg transition"
          >
            ↺ Reset Demo Data
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0">
        <header className="bg-slate-900 border-b border-slate-800 px-5 md:px-8 py-5 flex flex-wrap justify-between items-center gap-4">
          <div>
            <h2 className="text-white font-bold">{active}</h2>
            <p className="text-slate-500 text-xs mt-1">
              Tamil Nadu Police Intelligence Portal
            </p>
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
              <p className="text-white text-sm font-semibold">
                Police Administrator
              </p>
              <p className="text-green-400 text-xs mt-1">● LocalStorage Mode</p>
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
