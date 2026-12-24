
import { useState, useEffect } from "react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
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
      const res = await fetch("http://127.0.0.1:5000/api/officers");
      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Unable to load officers");
        return;
      }

      setOfficers(data);

    } catch (error) {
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
      district: district.trim()
    };

    try {

      const res = await fetch(
        editId
          ? `http://127.0.0.1:5000/api/officers/${editId}`
          : "http://127.0.0.1:5000/api/officers",
        {
          method: editId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(officerData)
        }
      );

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Operation failed");
        return;
      }

      alert(
        editId
          ? "Officer Updated Successfully"
          : "Officer Added Successfully"
      );

      clearInputs();
      getOfficers();

    } catch (error) {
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
      behavior: "smooth"
    });
  };

  // DELETE OFFICER
  const handleDelete = async (id) => {

    if (!window.confirm("Are you sure you want to delete?")) {
      return;
    }

    try {

      const res = await fetch(
        `http://127.0.0.1:5000/api/officers/${id}`,
        {
          method: "DELETE"
        }
      );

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

    } catch (error) {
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
      filterDistrict === "All" ||
      item.district === filterDistrict;

    return searchMatch && districtMatch;
  });

  // DISTRICT LIST
  const districts = [
    ...new Set(
      officers.map((item) => item.district).filter(Boolean)
    )
  ];

  // RANK LIST
  const ranks = [
    ...new Set(
      officers.map((item) => item.officer_rank).filter(Boolean)
    )
  ];

  // RANK CHART DATA
  const rankData = ranks.map((item) => ({
    rank: item,
    count: officers.filter(
      (officer) => officer.officer_rank === item
    ).length
  }));

  return (

    <div className="p-6 text-white">

      {/* PAGE TITLE */}
      <h1 className="text-2xl font-bold mb-6">
        Officer Management
      </h1>

      {/* STATISTICS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">

        <div className="bg-slate-800 p-5 rounded-xl border border-blue-500">
          <p className="text-gray-400">
            Total Officers
          </p>

          <h2 className="text-3xl font-bold text-blue-400 mt-2">
            {officers.length}
          </h2>
        </div>

        <div className="bg-slate-800 p-5 rounded-xl border border-green-500">
          <p className="text-gray-400">
            Districts Covered
          </p>

          <h2 className="text-3xl font-bold text-green-400 mt-2">
            {districts.length}
          </h2>
        </div>

        <div className="bg-slate-800 p-5 rounded-xl border border-yellow-500">
          <p className="text-gray-400">
            Officer Ranks
          </p>

          <h2 className="text-3xl font-bold text-yellow-400 mt-2">
            {ranks.length}
          </h2>
        </div>

      </div>

      {/* RANK ANALYSIS CHART */}
      <div className="bg-slate-800 p-5 rounded-xl mb-6">

        <h2 className="text-xl font-bold mb-5">
          Officer Rank Analysis
        </h2>

        {rankData.length > 0 ? (

          <ResponsiveContainer width="100%" height={300}>

            <BarChart data={rankData}>

              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#475569"
              />

              <XAxis
                dataKey="rank"
                stroke="#ffffff"
              />

              <YAxis
                stroke="#ffffff"
                allowDecimals={false}
              />

              <Tooltip
                contentStyle={{
                  backgroundColor: "#1e293b",
                  border: "1px solid #475569",
                  color: "#ffffff"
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

          <p className="text-gray-400 text-center p-10">
            No Officer Data Available
          </p>

        )}

      </div>

      {/* ADD / UPDATE FORM */}
      <div className="bg-slate-800 p-5 rounded-xl">

        <h2 className="text-xl font-bold mb-5">
          {editId ? "Update Officer Details" : "Add New Officer"}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          <input
            className="p-3 rounded bg-slate-700 outline-none"
            placeholder="Officer ID"
            value={officerId}
            onChange={(e) => setOfficerId(e.target.value)}
          />

          <input
            className="p-3 rounded bg-slate-700 outline-none"
            placeholder="Officer Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <input
            className="p-3 rounded bg-slate-700 outline-none"
            placeholder="Officer Rank"
            value={rank}
            onChange={(e) => setRank(e.target.value)}
          />

          <input
            className="p-3 rounded bg-slate-700 outline-none"
            placeholder="District"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
          />

        </div>

        <div className="flex gap-3 mt-5">

          <button
            onClick={handleSubmit}
            className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg"
          >
            {editId ? "Update Officer" : "Add Officer"}
          </button>

          {editId && (

            <button
              onClick={clearInputs}
              className="bg-gray-600 hover:bg-gray-700 px-6 py-3 rounded-lg"
            >
              Cancel
            </button>

          )}

        </div>

      </div>

      {/* OFFICER LIST */}
      <div className="mt-8">

        <h2 className="text-xl font-bold mb-5">
          Registered Officers ({filteredOfficers.length})
        </h2>

        {/* SEARCH */}
        <input
          className="p-3 rounded bg-slate-700 w-full mb-4 outline-none"
          placeholder="Search Officer Name or ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {/* DISTRICT FILTER */}
        <select
          className="p-3 rounded bg-slate-700 w-full mb-5 outline-none"
          value={filterDistrict}
          onChange={(e) => setFilterDistrict(e.target.value)}
        >

          <option value="All">
            All Districts
          </option>

          {districts.map((item) => (

            <option key={item} value={item}>
              {item}
            </option>

          ))}

        </select>

        {/* OFFICER DETAILS */}
        {filteredOfficers.map((item) => (

          <div
            key={item.id}
            className="bg-slate-800 p-5 rounded-xl mb-4 flex flex-col md:flex-row justify-between gap-4"
          >

            <div className="space-y-2">

              <p>
                <span className="text-gray-400">
                  Officer ID:
                </span>{" "}
                {item.officer_id}
              </p>

              <p>
                <span className="text-gray-400">
                  Name:
                </span>{" "}
                {item.name}
              </p>

              <p>
                <span className="text-gray-400">
                  Rank:
                </span>{" "}
                {item.officer_rank}
              </p>

              <p>
                <span className="text-gray-400">
                  District:
                </span>{" "}
                {item.district}
              </p>

            </div>

            <div className="flex gap-3">

              <button
                onClick={() => handleEdit(item)}
                className="bg-yellow-600 hover:bg-yellow-700 px-5 py-2 rounded-lg"
              >
                Edit
              </button>

              <button
                onClick={() => handleDelete(item.id)}
                className="bg-red-600 hover:bg-red-700 px-5 py-2 rounded-lg"
              >
                Delete
              </button>

            </div>

          </div>

        ))}

        {filteredOfficers.length === 0 && (

          <p className="text-gray-400 text-center p-8 bg-slate-800 rounded-xl">
            No Officers Found
          </p>

        )}

      </div>

    </div>

  );
};

export default OfficerManagement;
