import { useState, useEffect } from "react";
import { API } from "../config/api";
import crimeBg from "../assets/crime-card.jpg";

const CrimeAnalysis = () => {
  const [crimes, setCrimes] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [crimeType, setCrimeType] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const getCrimes = async () => {
    try {
      const res = await fetch(`${API}/api/crime-alerts`);
      if (!res.ok) throw new Error("Failed to load crimes");

      const data = await res.json();
      setCrimes(Array.isArray(data) ? data : []);
    } catch (error) {
      setMessage(error.message);
    }
  };

  const getPredictions = async () => {
    try {
      const res = await fetch(`${API}/api/crime-prediction`);
      if (!res.ok) throw new Error("Failed to load predictions");

      const data = await res.json();
      setPredictions(Array.isArray(data) ? data : []);
    } catch (error) {
      setMessage(error.message);
    }
  };

  const refreshData = () => {
    getCrimes();
    getPredictions();
  };

  useEffect(() => {
    refreshData();
  }, []);

  const addCrime = async () => {
    if (!crimeType.trim() || !description.trim() || !location.trim()) {
      setMessage("Please fill all fields");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${API}/api/crime`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          crime_type: crimeType,
          description: description,
          location: location,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to add crime");
      }

      setCrimeType("");
      setDescription("");
      setLocation("");
      setMessage("Crime report added successfully");

      refreshData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const res = await fetch(`${API}/api/crime-status/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Update failed");
      }

      setMessage("Crime status updated successfully");
      getCrimes();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const pending = crimes.filter((item) => item.status === "Pending").length;
  const investigating = crimes.filter(
    (item) => item.status === "Under Investigation"
  ).length;
  const resolved = crimes.filter((item) => item.status === "Resolved").length;

  const getRiskScore = (level) => {
    if (level === "Critical") return 100;
    if (level === "High") return 75;
    if (level === "Medium") return 50;
    return 25;
  };

  const getRecommendation = (level) => {
    if (level === "Critical") return "Immediate police attention required";
    if (level === "High") return "Increase police monitoring";
    if (level === "Medium") return "Regular area monitoring recommended";
    return "Continue normal monitoring";
  };

  return (
    <div
      className="relative min-h-screen bg-slate-950 bg-cover bg-center bg-fixed text-white"
      style={{ backgroundImage: `url(${crimeBg})` }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/92 via-slate-950/82 to-red-950/65 pointer-events-none" />

      <div className="relative z-10 p-5 md:p-8 space-y-6">
        {/* HERO BANNER */}
        <div className="relative overflow-hidden rounded-2xl border border-red-500/35 shadow-2xl shadow-red-950/40">
          <img
            src={crimeBg}
            alt="Crime Analysis"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-red-950/40" />
          <div className="relative p-6 md:p-10">
            <span className="inline-block px-3 py-1 rounded-full bg-red-500/20 border border-red-400/40 text-red-200 text-xs font-bold tracking-[2px]">
              TAMIL NADU POLICE • CRIME INTELLIGENCE
            </span>
            <h1 className="text-3xl md:text-4xl font-bold text-white mt-3">
              Crime Analysis
            </h1>
            <p className="text-slate-300 mt-2 text-sm md:text-base max-w-2xl">
              Register incidents, monitor hotspot risk scores, and manage active
              case investigation statuses.
            </p>
          </div>
        </div>

        {message && (
          <p className="bg-slate-900/90 border border-blue-500/40 text-blue-200 p-3.5 rounded-xl backdrop-blur-md">
            {message}
          </p>
        )}

        {/* STATISTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700 p-5 rounded-2xl shadow-xl">
            <h2 className="text-slate-400 text-sm">Total Crimes</h2>
            <p className="text-4xl font-bold text-white mt-2">
              {crimes.length}
            </p>
          </div>

          <div className="bg-slate-900/85 backdrop-blur-md border border-red-500/35 p-5 rounded-2xl shadow-xl">
            <h2 className="text-red-200 text-sm">Pending</h2>
            <p className="text-4xl font-bold text-red-400 mt-2">{pending}</p>
          </div>

          <div className="bg-slate-900/85 backdrop-blur-md border border-amber-500/35 p-5 rounded-2xl shadow-xl">
            <h2 className="text-amber-200 text-sm">Under Investigation</h2>
            <p className="text-4xl font-bold text-amber-400 mt-2">
              {investigating}
            </p>
          </div>

          <div className="bg-slate-900/85 backdrop-blur-md border border-emerald-500/35 p-5 rounded-2xl shadow-xl">
            <h2 className="text-emerald-200 text-sm">Resolved</h2>
            <p className="text-4xl font-bold text-emerald-400 mt-2">
              {resolved}
            </p>
          </div>
        </div>

        {/* ADD CRIME */}
        <div className="bg-slate-900/85 backdrop-blur-md border border-red-500/25 p-6 md:p-8 rounded-2xl shadow-xl space-y-4">
          <h2 className="text-xl font-bold text-white">Add Crime Report</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              className="bg-slate-950/75 border border-slate-700 focus:border-red-400 text-white placeholder-slate-400 p-3.5 w-full rounded-xl outline-none"
              placeholder="Crime Type"
              value={crimeType}
              onChange={(e) => setCrimeType(e.target.value)}
            />

            <input
              className="bg-slate-950/75 border border-slate-700 focus:border-red-400 text-white placeholder-slate-400 p-3.5 w-full rounded-xl outline-none"
              placeholder="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <input
              className="bg-slate-950/75 border border-slate-700 focus:border-red-400 text-white placeholder-slate-400 p-3.5 w-full rounded-xl outline-none"
              placeholder="Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <button
            onClick={addCrime}
            disabled={loading}
            className="bg-gradient-to-r from-red-600 to-blue-600 hover:from-red-500 hover:to-blue-500 text-white font-semibold px-6 py-3 rounded-xl disabled:opacity-50 transition"
          >
            {loading ? "Adding..." : "Add Crime"}
          </button>
        </div>

        {/* CRIME PREDICTION */}
        <div className="bg-slate-900/85 backdrop-blur-md border border-red-500/25 p-6 md:p-8 rounded-2xl shadow-xl">
          <h2 className="text-xl font-bold text-white mb-4">
            Crime Risk Analysis
          </h2>

          <div className="grid md:grid-cols-2 gap-4">
            {predictions.map((item) => {
              const score = getRiskScore(item.risk_level);

              return (
                <div
                  key={item.area_name}
                  className="bg-slate-950/70 border border-slate-700/80 p-5 rounded-xl"
                >
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-lg text-white">
                      {item.area_name}
                    </h3>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-500/20 border border-red-400/40 text-red-300">
                      {item.risk_level}
                    </span>
                  </div>

                  <p className="text-slate-300 text-sm mt-3">
                    Crime Count: {item.crime_count}
                  </p>
                  <p className="text-slate-300 text-sm">Risk Score: {score}%</p>

                  <div className="bg-slate-800 h-2.5 rounded-full mt-3 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-amber-500 to-red-500 h-2.5 rounded-full"
                      style={{ width: `${score}%` }}
                    />
                  </div>

                  <p className="mt-3 text-xs text-slate-400">
                    {getRecommendation(item.risk_level)}
                  </p>
                </div>
              );
            })}

            {predictions.length === 0 && (
              <p className="text-slate-400">No prediction data available</p>
            )}
          </div>
        </div>

        {/* CRIME REPORT TABLE */}
        <div className="bg-slate-900/85 backdrop-blur-md border border-red-500/25 p-6 md:p-8 rounded-2xl shadow-xl">
          <h2 className="text-xl font-bold text-white mb-4">
            Crime Reports & Status Management
          </h2>

          <div className="overflow-x-auto rounded-xl border border-slate-700/80">
            <table className="w-full text-left">
              <thead className="bg-slate-950/90 text-red-200 text-sm">
                <tr>
                  <th className="p-3.5">ID</th>
                  <th className="p-3.5">Crime Type</th>
                  <th className="p-3.5">Location</th>
                  <th className="p-3.5">Description</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {crimes.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-800/60 transition"
                  >
                    <td className="p-3.5 text-slate-400">#{item.id}</td>
                    <td className="p-3.5 font-medium text-white">
                      {item.crime_type}
                    </td>
                    <td className="p-3.5 text-blue-300">{item.location}</td>
                    <td className="p-3.5 text-slate-300">{item.description}</td>
                    <td className="p-3.5">
                      <select
                        value={item.status || "Pending"}
                        onChange={(e) => updateStatus(item.id, e.target.value)}
                        className="bg-slate-950 border border-slate-700 text-white rounded-lg p-2 outline-none"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Under Investigation">
                          Under Investigation
                        </option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>
                    <td className="p-3.5 text-slate-400">
                      {item.reported_date}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {crimes.length === 0 && (
            <p className="text-center p-5 text-slate-400">
              No crime reports found
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default CrimeAnalysis;
