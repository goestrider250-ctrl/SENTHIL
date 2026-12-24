
import { useState, useEffect } from "react";

const API = "http://127.0.0.1:5000/api/traffic";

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
    if (
      !location.trim() ||
      !vehicleNumber.trim() ||
      !description.trim()
    ) {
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
    <div className="min-h-screen bg-slate-100 p-8">

      <h1 className="text-3xl font-bold text-slate-900">
        Smart Traffic Management
      </h1>

      <p className="text-slate-500 mt-2">
        Traffic monitoring and accident reporting system
      </p>

      {/* TRAFFIC CARDS */}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-8">

        <div className="bg-white p-6 rounded-xl shadow-sm">
          <p className="text-slate-500">Total Reports</p>
          <h2 className="text-3xl font-bold text-blue-600 mt-3">
            {reports.length}
          </h2>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm">
          <p className="text-slate-500">Heavy Traffic</p>
          <h2 className="text-3xl font-bold text-red-500 mt-3">
            {heavyTraffic}
          </h2>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm">
          <p className="text-slate-500">Normal Traffic</p>
          <h2 className="text-3xl font-bold text-green-600 mt-3">
            {normalTraffic}
          </h2>
        </div>

      </div>

      {/* ADD REPORT */}

      <div className="bg-white p-6 rounded-xl shadow-sm mt-8">

        <h2 className="text-xl font-bold mb-5">
          Report Traffic / Accident
        </h2>

        <div className="space-y-4">

          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Enter Location"
            className="w-full border border-slate-300 p-3 rounded-lg"
          />

          <input
            type="text"
            value={vehicleNumber}
            onChange={(e) => setVehicleNumber(e.target.value)}
            placeholder="Enter Vehicle Number"
            className="w-full border border-slate-300 p-3 rounded-lg"
          />

          <select
            value={issueType}
            onChange={(e) => setIssueType(e.target.value)}
            className="w-full border border-slate-300 p-3 rounded-lg"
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
            className="w-full border border-slate-300 p-3 rounded-lg"
          />

          <button
            onClick={addReport}
            disabled={loading}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Saving..." : "Add Report"}
          </button>

        </div>

        {message && (
          <p className="mt-4 text-blue-600 font-medium">
            {message}
          </p>
        )}

      </div>

      {/* TRAFFIC TABLE */}

      <div className="bg-white p-6 rounded-xl shadow-sm mt-8">

        <h2 className="text-xl font-bold mb-5">
          Traffic Reports
        </h2>

        <div className="overflow-x-auto">

          <table className="w-full text-left">

            <thead>
              <tr className="bg-slate-100 text-slate-600">
                <th className="p-4">ID</th>
                <th className="p-4">Location</th>
                <th className="p-4">Vehicle</th>
                <th className="p-4">Issue</th>
                <th className="p-4">Level</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>

            <tbody>
              {reports.map((report) => {
                const level = getLevel(report.issue_type);

                return (
                  <tr
                    key={report.id}
                    className="border-b border-slate-200"
                  >
                    <td className="p-4">{report.id}</td>

                    <td className="p-4 font-medium">
                      {report.location}
                    </td>

                    <td className="p-4">
                      {report.vehicle_number}
                    </td>

                    <td className="p-4">
                      {report.issue_type}
                    </td>

                    <td className="p-4">
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-semibold ${
                          level === "High"
                            ? "bg-red-100 text-red-600"
                            : level === "Medium"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-green-100 text-green-600"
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
                        className="border border-slate-300 rounded-lg p-2"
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
                  <td
                    colSpan="6"
                    className="p-5 text-center text-slate-500"
                  >
                    No Traffic Reports Found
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

export default Traffic;
