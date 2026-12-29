import { useState, useEffect } from "react";
import { API } from "../config/api";
import officerBg from "../assets/officer-card.jpg";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

const OfficerManagement = () => {
  const [officers, setOfficers] = useState([]);

  const [officerId, setOfficerId] = useState("");
  const [name, setName] = useState("");
  const [rank, setRank] = useState("");
  const [district, setDistrict] = useState("");

  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");
  const [filterDistrict, setFilterDistrict] = useState("All");

  // GET OFFICERS
  const getOfficers = async () => {
    try {
      const res = await fetch(`${API}/api/officers`);
      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Unable to load officers");
        return;
      }

      setOfficers(data);
    } catch {
      alert("Backend connection failed");
    }
  };

  useEffect(() => {
    getOfficers();
  }, []);

  // CLEAR INPUTS
  const clearInputs = () => {
    setOfficerId("");
    setName("");
    setRank("");
    setDistrict("");
    setEditId(null);
  };

  // ADD / UPDATE OFFICER
  const handleSubmit = async () => {
    if (
      !officerId.trim() ||
      !name.trim() ||
      !rank.trim() ||
      !district.trim()
    ) {
      alert("Please fill all fields");
      return;
    }

    const officerData = {
      officer_id: officerId.trim(),
      name: name.trim(),
      officer_rank: rank.trim(),
      district: district.trim(),
    };

    try {
      const res = await fetch(
        editId ? `${API}/api/officers/${editId}` : `${API}/api/officers`,
        {
          method: editId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(officerData),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Operation failed");
        return;
      }

      alert(
        editId ? "Officer Updated Successfully" : "Officer Added Successfully"
      );

      clearInputs();
      getOfficers();
    } catch {
      alert("Backend connection failed");
    }
  };

  // EDIT OFFICER
  const handleEdit = (item) => {
    setOfficerId(item.officer_id);
    setName(item.name);
    setRank(item.officer_rank);
    setDistrict(item.district);

    setEditId(item.id);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // DELETE OFFICER
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete?")) {
      return;
    }

    try {
      const res = await fetch(`${API}/api/officers/${id}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Delete failed");
        return;
      }

      alert("Officer Deleted Successfully");

      if (editId === id) {
        clearInputs();
      }

      getOfficers();
    } catch {
      alert("Backend connection failed");
    }
  };

  // SEARCH AND FILTER
  const filteredOfficers = officers.filter((item) => {
    const searchMatch =
      String(item.name || "")
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      String(item.officer_id || "")
        .toLowerCase()
        .includes(search.toLowerCase());

    const districtMatch =
      filterDistrict === "All" || item.district === filterDistrict;

    return searchMatch && districtMatch;
  });

  const districts = [
    ...new Set(officers.map((item) => item.district).filter(Boolean)),
  ];

  const ranks = [
    ...new Set(officers.map((item) => item.officer_rank).filter(Boolean)),
  ];

  const rankData = ranks.map((item) => ({
    rank: item,
    count: officers.filter((officer) => officer.officer_rank === item).length,
  }));

  return (
    <div
      className="relative min-h-screen bg-slate-950 bg-cover bg-center bg-fixed text-white"
      style={{ backgroundImage: `url(${officerBg})` }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/92 via-slate-950/82 to-blue-950/70 pointer-events-none" />

      <div className="relative z-10 p-5 md:p-8 space-y-6">
        {/* HERO BANNER */}
        <div className="relative overflow-hidden rounded-2xl border border-blue-500/35 shadow-2xl shadow-blue-950/40">
          <img
            src={officerBg}
            alt="Officer Management"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-blue-950/40" />
          <div className="relative p-6 md:p-10">
            <span className="inline-block px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold tracking-[2px]">
              TAMIL NADU POLICE • PERSONNEL COMMAND
            </span>
            <h1 className="text-3xl md:text-4xl font-bold text-white mt-3">
              Officer Management
            </h1>
            <p className="text-slate-300 mt-2 text-sm md:text-base max-w-2xl">
              Manage police officers across districts, track rank distribution,
              and update personnel records.
            </p>
          </div>
        </div>

        {/* STATISTICS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900/85 backdrop-blur-md p-6 rounded-2xl border border-blue-500/35 shadow-xl">
            <p className="text-slate-400 text-sm">Total Officers</p>
            <h2 className="text-4xl font-bold text-blue-400 mt-2">
              {officers.length}
            </h2>
          </div>

          <div className="bg-slate-900/85 backdrop-blur-md p-6 rounded-2xl border border-emerald-500/35 shadow-xl">
            <p className="text-slate-400 text-sm">Districts Covered</p>
            <h2 className="text-4xl font-bold text-emerald-400 mt-2">
              {districts.length}
            </h2>
          </div>

          <div className="bg-slate-900/85 backdrop-blur-md p-6 rounded-2xl border border-amber-500/35 shadow-xl">
            <p className="text-slate-400 text-sm">Officer Ranks</p>
            <h2 className="text-4xl font-bold text-amber-400 mt-2">
              {ranks.length}
            </h2>
          </div>
        </div>

        {/* RANK ANALYSIS CHART */}
        <div className="bg-slate-900/85 backdrop-blur-md border border-blue-500/25 p-6 rounded-2xl shadow-xl">
          <h2 className="text-xl font-bold mb-5">Officer Rank Analysis</h2>

          {rankData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={rankData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="rank" stroke="#e2e8f0" />
                <YAxis stroke="#e2e8f0" allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "1px solid #334155",
                    color: "#ffffff",
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Officers"
                  fill="#3b82f6"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-slate-400 text-center p-10">
              No Officer Data Available
            </p>
          )}
        </div>

        {/* ADD / UPDATE FORM */}
        <div className="bg-slate-900/85 backdrop-blur-md border border-blue-500/25 p-6 rounded-2xl shadow-xl">
          <h2 className="text-xl font-bold mb-5">
            {editId ? "Update Officer Details" : "Add New Officer"}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-blue-400 text-white placeholder-slate-400 outline-none"
              placeholder="Officer ID"
              value={officerId}
              onChange={(e) => setOfficerId(e.target.value)}
            />

            <input
              className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-blue-400 text-white placeholder-slate-400 outline-none"
              placeholder="Officer Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <input
              className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-blue-400 text-white placeholder-slate-400 outline-none"
              placeholder="Officer Rank"
              value={rank}
              onChange={(e) => setRank(e.target.value)}
            />

            <input
              className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-blue-400 text-white placeholder-slate-400 outline-none"
              placeholder="District"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
            />
          </div>

          <div className="flex gap-3 mt-5">
            <button
              onClick={handleSubmit}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 font-semibold px-6 py-3 rounded-xl transition"
            >
              {editId ? "Update Officer" : "Add Officer"}
            </button>

            {editId && (
              <button
                onClick={clearInputs}
                className="bg-slate-700 hover:bg-slate-600 px-6 py-3 rounded-xl"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {/* OFFICER LIST */}
        <div className="bg-slate-900/85 backdrop-blur-md border border-blue-500/25 p-6 rounded-2xl shadow-xl">
          <h2 className="text-xl font-bold mb-5">
            Registered Officers ({filteredOfficers.length})
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
            <input
              className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-blue-400 text-white placeholder-slate-400 w-full outline-none"
              placeholder="Search Officer Name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-blue-400 text-white w-full outline-none"
              value={filterDistrict}
              onChange={(e) => setFilterDistrict(e.target.value)}
            >
              <option value="All">All Districts</option>
              {districts.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-4">
            {filteredOfficers.map((item) => (
              <div
                key={item.id}
                className="bg-slate-950/70 border border-slate-700/80 p-5 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-blue-500/40 transition"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-sm">
                  <p>
                    <span className="text-slate-400">Officer ID:</span>{" "}
                    <span className="text-amber-300 font-semibold">
                      {item.officer_id}
                    </span>
                  </p>
                  <p>
                    <span className="text-slate-400">Name:</span>{" "}
                    <span className="text-white font-semibold">{item.name}</span>
                  </p>
                  <p>
                    <span className="text-slate-400">Rank:</span>{" "}
                    <span className="text-blue-300">{item.officer_rank}</span>
                  </p>
                  <p>
                    <span className="text-slate-400">District:</span>{" "}
                    <span className="text-emerald-300">{item.district}</span>
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => handleEdit(item)}
                    className="bg-amber-600 hover:bg-amber-500 px-5 py-2 rounded-lg text-sm font-semibold"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(item.id)}
                    className="bg-red-600 hover:bg-red-500 px-5 py-2 rounded-lg text-sm font-semibold"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredOfficers.length === 0 && (
            <p className="text-slate-400 text-center p-8 bg-slate-950/60 rounded-xl mt-4">
              No Officers Found
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default OfficerManagement;
