import { useState, useEffect, useCallback } from "react";
import {
  getCybercrime,
  addCybercrime,
  deleteCybercrime,
  subscribeDataChanges,
} from "../services/storage";
import cybercrimeBg from "../assets/cybercrime-card.jpg";

const Cybercrime = () => {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [reports, setReports] = useState([]);
  const [error, setError] = useState("");

  const getReports = useCallback(() => {
    try {
      setReports(getCybercrime());
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    getReports();
    return subscribeDataChanges(getReports);
  }, [getReports]);

  const checkURL = () => {
    if (!url.trim()) {
      setResult("Please enter a website URL");
      return;
    }

    let websiteURL = url.trim();

    if (
      !websiteURL.startsWith("http://") &&
      !websiteURL.startsWith("https://")
    ) {
      websiteURL = "https://" + websiteURL;
    }

    try {
      new URL(websiteURL);
    } catch {
      setResult("Please enter a valid URL");
      return;
    }

    const suspiciousWords = [
      "login-verify",
      "free-gift",
      "claim-prize",
      "bank-update",
      "password-reset",
    ];

    const isSuspicious = suspiciousWords.some((word) =>
      websiteURL.toLowerCase().includes(word)
    );

    let status = "Safe - Initial Check";

    if (isSuspicious || !websiteURL.startsWith("https://")) {
      status = "Suspicious";
    }

    setLoading(true);
    setResult("Checking URL...");

    try {
      addCybercrime({
        url: websiteURL,
        threat_type: status,
        description: "URL checked by POLICE360",
      });

      setResult(status + " - Report saved to localStorage!");
      setUrl("");
      getReports();
    } catch (err) {
      setResult(status + " - LocalStorage save failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id) => {
    if (!window.confirm("Delete this cybercrime report?")) return;
    try {
      deleteCybercrime(id);
      getReports();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div
      className="relative min-h-screen bg-slate-950 bg-cover bg-center bg-fixed text-white"
      style={{ backgroundImage: `url(${cybercrimeBg})` }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/92 via-slate-950/82 to-cyan-950/70 pointer-events-none" />

      <div className="relative z-10 p-5 md:p-8 space-y-6">
        {/* HERO BANNER */}
        <div className="relative overflow-hidden rounded-2xl border border-cyan-500/35 shadow-2xl shadow-cyan-950/40">
          <img
            src={cybercrimeBg}
            alt="Cybercrime Detection"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-cyan-950/40" />
          <div className="relative p-6 md:p-10 flex flex-wrap justify-between items-center gap-6">
            <div className="max-w-xl">
              <span className="inline-block px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-bold tracking-[2px]">
                TAMIL NADU POLICE • CYBER WING
              </span>
              <h1 className="text-3xl md:text-4xl font-bold text-white mt-3">
                Cybercrime Detection
              </h1>
              <p className="text-slate-300 mt-2 text-sm md:text-base">
                Inspect suspicious website links, flag phishing keywords, and
                track cyber threat reports.
              </p>
            </div>
            <div className="bg-slate-950/75 border border-cyan-400/35 backdrop-blur-md rounded-xl px-6 py-4 text-center">
              <p className="text-xs text-cyan-200 uppercase tracking-wider">
                Total Reports
              </p>
              <p className="text-3xl font-bold text-cyan-400 mt-1">
                {reports.length}
              </p>
            </div>
          </div>
        </div>

        {/* URL CHECKER */}
        <div className="bg-slate-900/85 backdrop-blur-md border border-cyan-500/25 p-6 md:p-8 rounded-2xl shadow-xl max-w-3xl">
          <h2 className="text-xl font-bold text-white mb-5">
            URL Security Checker
          </h2>

          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Enter website URL..."
            className="w-full bg-slate-950/75 border border-slate-700 focus:border-cyan-400 text-white placeholder-slate-400 rounded-xl p-4 outline-none focus:ring-2 focus:ring-cyan-500/40"
          />

          <button
            onClick={checkURL}
            disabled={loading}
            className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white px-6 py-3 rounded-xl mt-5 font-semibold disabled:opacity-50 transition"
          >
            {loading ? "Checking..." : "Check URL"}
          </button>

          {result && (
            <div
              className={`mt-6 p-4 rounded-xl border ${
                result.includes("Suspicious") || result.includes("failed")
                  ? "bg-red-950/60 border-red-500/40 text-red-200"
                  : "bg-cyan-950/60 border-cyan-500/40 text-cyan-100"
              }`}
            >
              {result}
            </div>
          )}

          <p className="text-sm text-slate-400 mt-4">
            Note: This is a basic keyword and HTTPS check, not a complete
            malware or phishing scan.
          </p>
        </div>

        {/* SAVED REPORTS */}
        <div className="bg-slate-900/85 backdrop-blur-md border border-cyan-500/25 p-6 md:p-8 rounded-2xl shadow-xl">
          <div className="flex justify-between items-center mb-5 flex-wrap gap-3">
            <h2 className="text-xl font-bold text-white">
              Saved Cybercrime Reports
            </h2>

            <button
              onClick={getReports}
              className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-xl font-medium transition"
            >
              ↻ Refresh
            </button>
          </div>

          {error && <p className="text-red-400 mb-4">{error}</p>}

          <div className="overflow-x-auto rounded-xl border border-slate-700/80">
            <table className="w-full text-left">
              <thead className="bg-slate-950/90 text-cyan-200 text-sm">
                <tr>
                  <th className="p-3.5">ID</th>
                  <th className="p-3.5">Website URL</th>
                  <th className="p-3.5">Threat Type</th>
                  <th className="p-3.5">Description</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {reports.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-800/60 transition"
                  >
                    <td className="p-3.5 text-slate-400">#{item.id}</td>
                    <td className="p-3.5 break-all text-slate-100">
                      {item.url}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          item.threat_type === "Suspicious"
                            ? "bg-red-500/20 border border-red-400/40 text-red-300"
                            : "bg-emerald-500/20 border border-emerald-400/40 text-emerald-300"
                        }`}
                      >
                        {item.threat_type}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-300">{item.description}</td>
                    <td className="p-3.5 text-slate-400">
                      {item.reported_date || item.created_at || "-"}
                    </td>
                    <td className="p-3.5">
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 rounded-lg text-sm"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {reports.length === 0 && !error && (
            <p className="text-center text-slate-400 p-5">
              No cybercrime reports found
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Cybercrime;
