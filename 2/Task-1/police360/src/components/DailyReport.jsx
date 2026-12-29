import { useEffect, useState } from "react";
import { API } from "../config/api";
import dailyReportBg from "../assets/daily-report-card.jpg";

const DailyReport = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getReport = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API}/api/daily-report`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Report loading failed");
      }

      setReport(data);
    } catch (err) {
      setError(err.message || "Backend connection failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getReport();
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const stats = [
    {
      title: "Today's Crimes",
      value: report?.crime ?? 0,
      icon: "⚠",
      color: "text-red-400",
      border: "border-red-500",
    },
    {
      title: "Cybercrime Reports",
      value: report?.cybercrime ?? 0,
      icon: "⌘",
      color: "text-cyan-400",
      border: "border-cyan-500",
    },
    {
      title: "Women Safety",
      value: report?.women ?? 0,
      icon: "♙",
      color: "text-pink-400",
      border: "border-pink-500",
    },
    {
      title: "Traffic Reports",
      value: report?.traffic ?? 0,
      icon: "▣",
      color: "text-amber-400",
      border: "border-amber-500",
    },
  ];

  return (
    <div
      className="relative min-h-screen bg-slate-950 bg-cover bg-center bg-fixed text-white print-container"
      style={{ backgroundImage: `url(${dailyReportBg})` }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/92 via-slate-950/82 to-sky-950/70 pointer-events-none no-print" />

      <div className="relative z-10 p-5 md:p-8 space-y-6">
        {/* HERO BANNER */}
        <div className="relative overflow-hidden rounded-2xl border border-sky-500/35 shadow-2xl shadow-sky-950/40">
          <img
            src={dailyReportBg}
            alt="Daily Intelligence Report"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-55 no-print"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-sky-950/40 no-print" />
          <div className="relative p-6 md:p-10 flex flex-wrap justify-between items-center gap-4">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-200 text-xs font-bold tracking-[2px]">
                TAMIL NADU POLICE • DAILY BRIEFING
              </span>
              <h1 className="text-3xl md:text-4xl font-bold mt-3">
                Daily Intelligence Report
              </h1>
              <p className="text-slate-300 mt-2 text-sm md:text-base">
                Statewide Crime & Safety Monitoring Summary
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={getReport}
                disabled={loading}
                className="bg-slate-800/90 hover:bg-slate-700 border border-slate-600 disabled:opacity-50 px-5 py-3 rounded-xl font-medium"
              >
                ↻ Refresh
              </button>

              <button
                onClick={handlePrint}
                disabled={!report || loading}
                className="bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 disabled:opacity-50 px-5 py-3 rounded-xl font-semibold"
              >
                Print Report
              </button>
            </div>
          </div>
        </div>

        {/* REPORT STATUS */}
        <div className="bg-slate-900/85 backdrop-blur-md border border-sky-500/25 rounded-2xl p-5 flex flex-wrap justify-between gap-3 shadow-xl">
          <div>
            <p className="text-slate-400 text-xs uppercase tracking-wider">
              Generated Date
            </p>
            <h2 className="text-lg font-bold mt-1">
              {report?.date || new Date().toLocaleDateString("en-IN")}
            </h2>
          </div>

          <div>
            <p className="text-slate-400 text-xs uppercase tracking-wider">
              Report Status
            </p>
            <p className="text-emerald-400 font-semibold mt-1">
              ● DATABASE REPORT
            </p>
          </div>

          <div>
            <p className="text-slate-400 text-xs uppercase tracking-wider">
              System
            </p>
            <p className="text-sky-400 font-semibold mt-1">POLICE360 v1.0</p>
          </div>
        </div>

        {/* LOADING */}
        {loading && (
          <div className="bg-slate-900/85 backdrop-blur-md rounded-2xl p-10 text-center border border-slate-700">
            <p className="text-sky-400">Loading Intelligence Report...</p>
          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="bg-red-950/60 backdrop-blur-md border border-red-500/40 rounded-2xl p-6">
            <p className="text-red-300 font-semibold">Report Loading Failed</p>
            <p className="text-slate-200 text-sm mt-2">{error}</p>
            <button
              onClick={getReport}
              className="bg-red-700 hover:bg-red-600 px-5 py-2 rounded-lg mt-4"
            >
              Try Again
            </button>
          </div>
        )}

        {/* REPORT CONTENT */}
        {!loading && !error && report && (
          <>
            <div>
              <h2 className="text-xl font-bold mb-4">Daily Crime Statistics</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                {stats.map((item) => (
                  <div
                    key={item.title}
                    className={`bg-slate-900/85 backdrop-blur-md border border-slate-700/80 border-l-4 ${item.border} rounded-2xl p-6 shadow-xl`}
                  >
                    <div className="flex justify-between items-center">
                      <p className="text-slate-300 text-sm">{item.title}</p>
                      <span className="text-2xl">{item.icon}</span>
                    </div>

                    <h2 className={`text-4xl font-bold mt-4 ${item.color}`}>
                      {item.value}
                    </h2>

                    <p className="text-slate-400 text-xs mt-2">
                      Registered reports today
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* HIGH RISK LOCATIONS */}
            <div className="bg-slate-900/85 backdrop-blur-md border border-sky-500/25 rounded-2xl p-6 shadow-xl">
              <div className="flex justify-between items-center flex-wrap gap-3 mb-5">
                <div>
                  <h2 className="text-xl font-bold">High-Risk Locations</h2>
                  <p className="text-slate-400 text-sm mt-1">
                    Areas requiring additional monitoring
                  </p>
                </div>

                <span className="bg-red-500/20 border border-red-400/40 text-red-300 px-4 py-1.5 rounded-full text-xs font-bold">
                  RISK ANALYSIS
                </span>
              </div>

              {report.high_risk_locations?.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-slate-700/80">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-950/90 text-sky-200 text-sm">
                        <th className="p-4">S.No</th>
                        <th className="p-4">Area Name</th>
                        <th className="p-4">Crime Count</th>
                        <th className="p-4">Risk Level</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-800">
                      {report.high_risk_locations.map((item, index) => (
                        <tr
                          key={item.area_name || index}
                          className="hover:bg-slate-800/60 transition"
                        >
                          <td className="p-4 text-slate-400">{index + 1}</td>
                          <td className="p-4 font-semibold text-white">
                            {item.area_name}
                          </td>
                          <td className="p-4 text-slate-200">
                            {item.crime_count}
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold ${
                                item.risk_level?.toLowerCase() === "critical"
                                  ? "bg-purple-500/20 border border-purple-400/40 text-purple-300"
                                  : "bg-red-500/20 border border-red-400/40 text-red-300"
                              }`}
                            >
                              {item.risk_level}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-slate-400 text-center py-10">
                  No High-Risk Locations Found
                </p>
              )}
            </div>

            {/* SUMMARY */}
            <div className="bg-slate-900/85 backdrop-blur-md border border-sky-500/30 rounded-2xl p-6 shadow-xl">
              <h2 className="text-xl font-bold mb-3">Intelligence Summary</h2>

              <p className="text-slate-200 leading-7">
                Daily report contains {report.crime ?? 0} crime reports,{" "}
                {report.cybercrime ?? 0} cybercrime reports,{" "}
                {report.women ?? 0} women safety reports and{" "}
                {report.traffic ?? 0} traffic reports.
              </p>

              <p className="text-amber-300 text-sm mt-4">
                Note: This report is generated from the POLICE360 demonstration
                database. It is not an official Tamil Nadu Police intelligence
                report.
              </p>
            </div>

            <div className="text-center text-slate-400 text-xs py-4">
              POLICE360 | TAMIL NADU STATE COMMAND CENTRE
              <p className="mt-1">
                Daily Intelligence Report - Hackathon Demonstration
              </p>
            </div>
          </>
        )}
      </div>

      {/* PRINT CSS */}
      <style>{`
        @media print {
          body {
            background: white !important;
            color: black !important;
          }

          aside,
          header,
          button,
          .no-print {
            display: none !important;
          }

          .print-container {
            background: white !important;
            background-image: none !important;
          }

          main,
          main > div {
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          * {
            color: black !important;
            box-shadow: none !important;
            background-color: transparent !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>
    </div>
  );
};

export default DailyReport;
