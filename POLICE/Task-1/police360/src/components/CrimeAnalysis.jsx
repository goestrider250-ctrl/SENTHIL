
import { useState, useEffect } from "react";

const API = "http://127.0.0.1:5000";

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
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          crime_type: crimeType,
          description: description,
          location: location
        })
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
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ status })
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

  const pending = crimes.filter(
    (item) => item.status === "Pending"
  ).length;

  const investigating = crimes.filter(
    (item) => item.status === "Under Investigation"
  ).length;

  const resolved = crimes.filter(
    (item) => item.status === "Resolved"
  ).length;

  // Risk score based on backend risk level.
  // This is a display indicator, not an AI-generated probability.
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
    <div className="min-h-screen bg-slate-100 p-6 space-y-6">

      <h1 className="text-3xl font-bold text-slate-800">
        Crime Analysis
      </h1>

      {message && (
        <p className="bg-blue-100 text-blue-700 p-3 rounded">
          {message}
        </p>
      )}

      {/* STATISTICS */}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

        <div className="bg-white p-5 rounded shadow">
          <h2>Total Crimes</h2>
          <p className="text-3xl font-bold">{crimes.length}</p>
        </div>

        <div className="bg-white p-5 rounded shadow">
          <h2>Pending</h2>
          <p className="text-3xl font-bold text-red-500">
            {pending}
          </p>
        </div>

        <div className="bg-white p-5 rounded shadow">
          <h2>Under Investigation</h2>
          <p className="text-3xl font-bold text-yellow-600">
            {investigating}
          </p>
        </div>

        <div className="bg-white p-5 rounded shadow">
          <h2>Resolved</h2>
          <p className="text-3xl font-bold text-green-600">
            {resolved}
          </p>
        </div>

      </div>

      {/* ADD CRIME */}

      <div className="bg-white p-6 rounded shadow space-y-4">

        <h2 className="text-xl font-bold">
          Add Crime Report
        </h2>

        <input
          className="border p-3 w-full rounded"
          placeholder="Crime Type"
          value={crimeType}
          onChange={(e) => setCrimeType(e.target.value)}
        />

        <input
          className="border p-3 w-full rounded"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <input
          className="border p-3 w-full rounded"
          placeholder="Location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />

        <button
          onClick={addCrime}
          disabled={loading}
          className="bg-blue-600 text-white px-5 py-2 rounded disabled:opacity-50"
        >
          {loading ? "Adding..." : "Add Crime"}
        </button>

      </div>

      {/* CRIME PREDICTION */}

      <div className="bg-white p-6 rounded shadow">

        <h2 className="text-xl font-bold mb-4">
          Crime Risk Analysis
        </h2>

        <div className="grid md:grid-cols-2 gap-4">

          {predictions.map((item) => {

            const score = getRiskScore(item.risk_level);

            return (
              <div key={item.area_name} className="border p-4 rounded">

                <h3 className="font-bold text-lg">
                  {item.area_name}
                </h3>

                <p>Risk Level: {item.risk_level}</p>

                <p>Crime Count: {item.crime_count}</p>

                <p>Risk Score: {score}%</p>

                <div className="bg-gray-200 h-3 rounded mt-2">

                  <div
                    className="bg-red-500 h-3 rounded"
                    style={{ width: `${score}%` }}
                  />

                </div>

                <p className="mt-2 text-sm">
                  {getRecommendation(item.risk_level)}
                </p>

              </div>
            );
          })}

          {predictions.length === 0 && (
            <p className="text-gray-500">
              No prediction data available
            </p>
          )}

        </div>

      </div>

      {/* CRIME REPORT TABLE */}

      <div className="bg-white p-6 rounded shadow overflow-x-auto">

        <h2 className="text-xl font-bold mb-4">
          Crime Reports & Status Management
        </h2>

        <table className="w-full text-left">

          <thead className="bg-gray-100">

            <tr>
              <th className="p-3">ID</th>
              <th className="p-3">Crime Type</th>
              <th className="p-3">Location</th>
              <th className="p-3">Description</th>
              <th className="p-3">Status</th>
              <th className="p-3">Date</th>
            </tr>

          </thead>

          <tbody>

            {crimes.map((item) => (

              <tr key={item.id} className="border-b">

                <td className="p-3">{item.id}</td>

                <td className="p-3">{item.crime_type}</td>

                <td className="p-3">{item.location}</td>

                <td className="p-3">{item.description}</td>

                <td className="p-3">

                  <select
                    value={item.status || "Pending"}
                    onChange={(e) =>
                      updateStatus(item.id, e.target.value)
                    }
                    className="border rounded p-2"
                  >

                    <option value="Pending">Pending</option>

                    <option value="Under Investigation">
                      Under Investigation
                    </option>

                    <option value="Resolved">Resolved</option>

                  </select>

                </td>

                <td className="p-3">
                  {item.reported_date}
                </td>

              </tr>

            ))}

          </tbody>

        </table>

        {crimes.length === 0 && (
          <p className="text-center p-5 text-gray-500">
            No crime reports found
          </p>
        )}

      </div>

    </div>
  );
};

export default CrimeAnalysis;
