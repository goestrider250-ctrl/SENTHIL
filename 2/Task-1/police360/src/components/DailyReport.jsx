
import { useEffect, useState } from "react";

const DailyReport = () => {

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getReport = async () => {

    setLoading(true);
    setError("");

    try {
      const res = await fetch(
        "http://127.0.0.1:5000/api/daily-report"
      );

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
      border: "border-red-500"
    },
    {
      title: "Cybercrime Reports",
      value: report?.cybercrime ?? 0,
      icon: "⌘",
      color: "text-blue-400",
      border: "border-blue-500"
    },
    {
      title: "Women Safety",
      value: report?.women ?? 0,
      icon: "♙",
      color: "text-pink-400",
      border: "border-pink-500"
    },
    {
      title: "Traffic Reports",
      value: report?.traffic ?? 0,
      icon: "▣",
      color: "text-yellow-400",
      border: "border-yellow-500"
    }
  ];

  return (

    <div className="p-5 md:p-8 text-white space-y-7">

      {/* HEADER */}

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <p className="text-blue-400 text-xs font-bold tracking-[3px]">
            TAMIL NADU POLICE
          </p>

          <h1 className="text-3xl font-bold mt-2">
            Daily Intelligence Report
          </h1>

          <p className="text-slate-400 mt-2">
            Statewide Crime & Safety Monitoring
          </p>
        </div>

        <div className="flex gap-3">

          <button
            onClick={getReport}
            disabled={loading}
            className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 px-5 py-3 rounded-lg"
          >
            ↻ Refresh
          </button>

          <button
            onClick={handlePrint}
            disabled={!report || loading}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-5 py-3 rounded-lg"
          >
            Print Report
          </button>

        </div>

      </div>

      {/* REPORT STATUS */}

      <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 flex flex-wrap justify-between gap-3">

        <div>
          <p className="text-slate-400 text-sm">
            GENERATED DATE
          </p>

          <h2 className="text-lg font-bold mt-2">
            {new Date().toLocaleDateString("en-IN")}
          </h2>
        </div>

        <div>
          <p className="text-slate-400 text-sm">
            REPORT STATUS
          </p>

          <p className="text-green-400 font-semibold mt-2">
            ● DATABASE REPORT
          </p>
        </div>

        <div>
          <p className="text-slate-400 text-sm">
            SYSTEM
          </p>

          <p className="text-blue-400 font-semibold mt-2">
            POLICE360 v1.0
          </p>
        </div>

      </div>

      {/* LOADING */}

      {loading && (
        <div className="bg-slate-900 rounded-xl p-10 text-center">
          <p className="text-blue-400">
            Loading Intelligence Report...
          </p>
        </div>
      )}

      {/* ERROR */}

      {!loading && error && (
        <div className="bg-red-950/30 border border-red-800 rounded-xl p-6">

          <p className="text-red-400 font-semibold">
            Report Loading Failed
          </p>

          <p className="text-slate-300 text-sm mt-2">
            {error}
          </p>

          <button
            onClick={getReport}
            className="bg-red-700 px-5 py-2 rounded-lg mt-4"
          >
            Try Again
          </button>

        </div>
      )}

      {/* REPORT CONTENT */}

      {!loading && !error && report && (
        <>

          {/* STATISTICS */}

          <div>

            <h2 className="text-xl font-bold mb-5">
              Daily Crime Statistics
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

              {stats.map((item) => (

                <div
                  key={item.title}
                  className={`bg-slate-900 border border-slate-700 border-l-4 ${item.border} rounded-xl p-6`}
                >

                  <div className="flex justify-between items-center">

                    <p className="text-slate-400 text-sm">
                      {item.title}
                    </p>

                    <span className="text-2xl">
                      {item.icon}
                    </span>

                  </div>

                  <h2 className={`text-4xl font-bold mt-5 ${item.color}`}>
                    {item.value}
                  </h2>

                  <p className="text-slate-500 text-xs mt-3">
                    Registered reports today
                  </p>

                </div>

              ))}

            </div>

          </div>

          {/* HIGH RISK LOCATIONS */}

          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">

            <div className="flex justify-between items-center flex-wrap gap-3 mb-6">

              <div>
                <h2 className="text-xl font-bold">
                  High-Risk Locations
                </h2>

                <p className="text-slate-400 text-sm mt-2">
                  Areas requiring additional monitoring
                </p>
              </div>

              <span className="bg-red-950 text-red-400 px-4 py-2 rounded-lg text-sm">
                RISK ANALYSIS
              </span>

            </div>

            {report.high_risk_locations?.length > 0 ? (

              <div className="overflow-x-auto">

                <table className="w-full text-left">

                  <thead>
                    <tr className="border-b border-slate-700 text-slate-400 text-sm">
                      <th className="p-4">S.No</th>
                      <th className="p-4">Area Name</th>
                      <th className="p-4">Crime Count</th>
                      <th className="p-4">Risk Level</th>
                    </tr>
                  </thead>

                  <tbody>

                    {report.high_risk_locations.map((item, index) => (

                      <tr
                        key={item.area_name || index}
                        className="border-b border-slate-800 hover:bg-slate-800"
                      >

                        <td className="p-4 text-slate-400">
                          {index + 1}
                        </td>

                        <td className="p-4 font-semibold">
                          {item.area_name}
                        </td>

                        <td className="p-4">
                          {item.crime_count}
                        </td>

                        <td className="p-4">

                          <span className={`px-3 py-1 rounded-lg text-xs font-bold ${
                            item.risk_level?.toLowerCase() === "critical"
                              ? "bg-purple-950 text-purple-400"
                              : "bg-red-950 text-red-400"
                          }`}>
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

          <div className="bg-slate-900 border border-blue-500/30 rounded-xl p-6">

            <h2 className="text-xl font-bold mb-4">
              Intelligence Summary
            </h2>

            <p className="text-slate-300 leading-7">
              Daily report contains {report.crime ?? 0} crime reports,
              {" "}{report.cybercrime ?? 0} cybercrime reports,
              {" "}{report.women ?? 0} women safety reports
              and {report.traffic ?? 0} traffic reports.
            </p>

            <p className="text-yellow-400 text-sm mt-5">
              Note: This report is generated from the POLICE360
              demonstration database. It is not an official Tamil Nadu
              Police intelligence report.
            </p>

          </div>

          {/* FOOTER */}

          <div className="text-center text-slate-500 text-xs py-5">

            POLICE360 | TAMIL NADU STATE COMMAND CENTRE

            <p className="mt-2">
              Daily Intelligence Report - Hackathon Demonstration
            </p>

          </div>

        </>
      )}

      {/* PRINT CSS */}

      <style>{`
        @media print {

          body {
            background: white !important;
            color: black !important;
          }

          aside,
          header,
          button {
            display: none !important;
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
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }

          .bg-slate-900,
          .bg-slate-800 {
            background: white !important;
          }

        }
      `}</style>

    </div>
  );
};

export default DailyReport;
