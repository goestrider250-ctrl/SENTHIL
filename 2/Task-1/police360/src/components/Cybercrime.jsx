
import { useState, useEffect } from "react";

const API = "http://127.0.0.1:5000";

const Cybercrime = () => {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [reports, setReports] = useState([]);
  const [error, setError] = useState("");

  // Get saved reports
  const getReports = async () => {
    try {
      const response = await fetch(`${API}/api/cybercrime`);

      if (!response.ok) {
        throw new Error("Failed to load reports");
      }

      const data = await response.json();
      setReports(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    getReports();
  }, []);

  // Check URL
  const checkURL = async () => {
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

    if (
      isSuspicious ||
      !websiteURL.startsWith("https://")
    ) {
      status = "Suspicious";
    }

    setLoading(true);
    setResult("Checking URL...");

    try {
      const response = await fetch(`${API}/api/cybercrime`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: websiteURL,
          threat_type: status,
          description: "URL checked by POLICE360",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save report");
      }

      setResult(status + " - Report saved successfully!");
      setUrl("");
      getReports();

    } catch (error) {
      setResult(status + " - Database save failed: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 p-8">

      <h1 className="text-3xl font-bold text-slate-900">
        Cybercrime Detection
      </h1>

      <p className="text-slate-500 mt-2">
        Check suspicious website links
      </p>

      {/* URL CHECKER */}

      <div className="bg-white p-8 rounded-xl shadow-sm mt-8 max-w-2xl">

        <h2 className="text-xl font-bold mb-5">
          URL Security Checker
        </h2>

        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Enter website URL..."
          className="w-full border border-slate-300 rounded-lg p-4 outline-none focus:ring-2 focus:ring-blue-500"
        />

        <button
          onClick={checkURL}
          disabled={loading}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg mt-5 hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Checking..." : "Check URL"}
        </button>

        {result && (
          <div
            className={`mt-6 p-4 rounded-lg ${
              result.includes("Suspicious") ||
              result.includes("failed")
                ? "bg-red-50 text-red-700"
                : "bg-blue-50 text-slate-800"
            }`}
          >
            {result}
          </div>
        )}

        <p className="text-sm text-slate-500 mt-4">
          Note: This is a basic keyword and HTTPS check,
          not a complete malware or phishing scan.
        </p>

      </div>

      {/* SAVED REPORTS */}

      <div className="bg-white p-6 rounded-xl shadow-sm mt-8">

        <div className="flex justify-between items-center mb-5">

          <h2 className="text-xl font-bold text-slate-800">
            Saved Cybercrime Reports
          </h2>

          <button
            onClick={getReports}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Refresh
          </button>

        </div>

        {error && (
          <p className="text-red-600 mb-4">{error}</p>
        )}

        <div className="overflow-x-auto">

          <table className="w-full text-left">

            <thead className="bg-slate-100">

              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Website URL</th>
                <th className="p-3">Threat Type</th>
                <th className="p-3">Description</th>
                <th className="p-3">Date</th>
              </tr>

            </thead>

            <tbody>

              {reports.map((item) => (

                <tr key={item.id} className="border-b">

                  <td className="p-3">{item.id}</td>

                  <td className="p-3 break-all">
                    {item.url}
                  </td>

                  <td className="p-3">
                    <span
                      className={`px-3 py-1 rounded text-sm ${
                        item.threat_type === "Suspicious"
                          ? "bg-red-100 text-red-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {item.threat_type}
                    </span>
                  </td>

                  <td className="p-3">
                    {item.description}
                  </td>

                  <td className="p-3">
                    {item.reported_date || item.created_at || "-"}
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

        {reports.length === 0 && !error && (
          <p className="text-center text-gray-500 p-5">
            No cybercrime reports found
          </p>
        )}

      </div>

    </div>
  );
};

export default Cybercrime;
