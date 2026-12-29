import { useState, useEffect } from "react";
import { API as BASE_API } from "../config/api";
import trafficBg from "../assets/traffic-card.jpg";

const API = `${BASE_API}/api/traffic`;

const Traffic = () => {
  const [reports, setReports] = useState([]);

  const [location, setLocation] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [issueType, setIssueType] = useState("Accident");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // GET TRAFFIC REPORTS
  const getReports = async () => {
    try {
      const response = await fetch(API);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load reports");
      }

      setReports(data);
    } catch (error) {
      setMessage(error.message);
    }
  };

  useEffect(() => {
    getReports();
  }, []);

  // ADD TRAFFIC REPORT
  const addReport = async () => {
    if (!location.trim() || !vehicleNumber.trim() || !description.trim()) {
      setMessage("Please fill all fields");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vehicle_number: vehicleNumber,
          issue_type: issueType,
          description: description,
          location: location,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save report");
      }

      setLocation("");
      setVehicleNumber("");
      setIssueType("Accident");
      setDescription("");

      setMessage("Traffic Report Saved Successfully!");

      getReports();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  // UPDATE STATUS
  const updateStatus = async (id, status) => {
    try {
      const response = await fetch(`${API}/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Status update failed");
      }

      setMessage("Status Updated Successfully!");
      getReports();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // TRAFFIC LEVEL
  const getLevel = (issue) => {
    if (issue === "Accident") return "High";
    if (issue === "Traffic Jam") return "Medium";
    return "Low";
  };

  const heavyTraffic = reports.filter(
    (r) => getLevel(r.issue_type) === "High"
  ).length;

  const normalTraffic = reports.filter(
    (r) => getLevel(r.issue_type) === "Low"
  ).length;

  return (
    <div
      className="relative min-h-screen bg-slate-950 bg-cover bg-center bg-fixed text-white"
      style={{ backgroundImage: `url(${trafficBg})` }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/92 via-slate-950/80 to-amber-950/60 pointer-events-none" />

      <div className="relative z-10 p-5 md:p-8 space-y-6">
        {/* HERO BANNER */}
        <div className="relative overflow-hidden rounded-2xl border border-amber-500/35 shadow-2xl shadow-amber-950/40">
          <img
            src={trafficBg}
            alt="Smart Traffic Management"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/70 to-amber-950/35" />
          <div className="relative p-6 md:p-10">
            <span className="inline-block px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold tracking-[2px]">
              TAMIL NADU POLICE • SMART TRAFFIC
            </span>
            <h1 className="text-3xl md:text-4xl font-bold text-white mt-3">
              Smart Traffic Management
            </h1>
            <p className="text-slate-300 mt-2 text-sm md:text-base max-w-2xl">
              Live road incident monitoring, congestion tracking, signal issue
              alerts, and accident reporting.
            </p>
          </div>
        </div>

        {/* TRAFFIC CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-slate-900/85 backdrop-blur-md border border-blue-500/30 p-6 rounded-2xl shadow-xl">
            <p className="text-slate-400 text-sm">Total Reports</p>
            <h2 className="text-4xl font-bold text-cyan-400 mt-3">
              {reports.length}
            </h2>
          </div>

          <div className="bg-slate-900/85 backdrop-blur-md border border-rose-500/30 p-6 rounded-2xl shadow-xl">
            <p className="text-slate-400 text-sm">Heavy Traffic</p>
            <h2 className="text-4xl font-bold text-rose-400 mt-3">
              {heavyTraffic}
            </h2>
          </div>

          <div className="bg-slate-900/85 backdrop-blur-md border border-emerald-500/30 p-6 rounded-2xl shadow-xl">
            <p className="text-slate-400 text-sm">Normal Traffic</p>
            <h2 className="text-4xl font-bold text-emerald-400 mt-3">
              {normalTraffic}
            </h2>
          </div>
        </div>

        {/* ADD REPORT */}
        <div className="bg-slate-900/85 backdrop-blur-md border border-amber-500/25 p-6 md:p-8 rounded-2xl shadow-xl">
          <h2 className="text-xl font-bold text-white mb-5">
            Report Traffic / Accident
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Enter Location"
              className="w-full bg-slate-950/75 border border-slate-700 focus:border-amber-400 text-white placeholder-slate-400 p-3.5 rounded-xl outline-none"
            />

            <input
              type="text"
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value)}
              placeholder="Enter Vehicle Number"
              className="w-full bg-slate-950/75 border border-slate-700 focus:border-amber-400 text-white placeholder-slate-400 p-3.5 rounded-xl outline-none"
            />

            <select
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
              className="w-full bg-slate-950/75 border border-slate-700 focus:border-amber-400 text-white p-3.5 rounded-xl outline-none md:col-span-2"
            >
              <option value="Accident">Accident</option>
              <option value="Traffic Jam">Traffic Jam</option>
              <option value="Road Block">Road Block</option>
              <option value="Signal Issue">Signal Issue</option>
            </select>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter Description"
              rows={3}
              className="w-full bg-slate-950/75 border border-slate-700 focus:border-amber-400 text-white placeholder-slate-400 p-3.5 rounded-xl outline-none md:col-span-2"
            />
          </div>

          <button
            onClick={addReport}
            disabled={loading}
            className="mt-5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold px-6 py-3 rounded-xl disabled:opacity-50 transition"
          >
            {loading ? "Saving..." : "Add Report"}
          </button>

          {message && (
            <p className="mt-4 text-amber-200 font-medium bg-slate-950/70 border border-amber-500/30 rounded-lg p-3">
              {message}
            </p>
          )}
        </div>

        {/* TRAFFIC TABLE */}
        <div className="bg-slate-900/85 backdrop-blur-md border border-amber-500/25 p-6 md:p-8 rounded-2xl shadow-xl">
          <h2 className="text-xl font-bold text-white mb-5">Traffic Reports</h2>

          <div className="overflow-x-auto rounded-xl border border-slate-700/80">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-950/90 text-amber-200 text-sm">
                  <th className="p-4">ID</th>
                  <th className="p-4">Location</th>
                  <th className="p-4">Vehicle</th>
                  <th className="p-4">Issue</th>
                  <th className="p-4">Level</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {reports.map((report) => {
                  const level = getLevel(report.issue_type);

                  return (
                    <tr
                      key={report.id}
                      className="hover:bg-slate-800/60 transition"
                    >
                      <td className="p-4 text-slate-400">#{report.id}</td>
                      <td className="p-4 font-medium text-white">
                        {report.location}
                      </td>
                      <td className="p-4 text-slate-200">
                        {report.vehicle_number}
                      </td>
                      <td className="p-4 text-slate-300">
                        {report.issue_type}
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            level === "High"
                              ? "bg-red-500/20 border border-red-400/40 text-red-300"
                              : level === "Medium"
                              ? "bg-amber-500/20 border border-amber-400/40 text-amber-300"
                              : "bg-emerald-500/20 border border-emerald-400/40 text-emerald-300"
                          }`}
                        >
                          {level}
                        </span>
                      </td>
                      <td className="p-4">
                        <select
                          value={report.status}
                          onChange={(e) =>
                            updateStatus(report.id, e.target.value)
                          }
                          className="bg-slate-950 border border-slate-700 text-white rounded-lg p-2 outline-none"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Under Investigation">
                            Under Investigation
                          </option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}

                {reports.length === 0 && (
                  <tr>
                    <td colSpan="6" className="p-5 text-center text-slate-400">
                      No Traffic Reports Found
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

export default Traffic;
