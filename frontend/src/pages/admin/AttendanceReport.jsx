import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import api from "../../lib/api";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const STATUS_STYLE = {
  present: "bg-emerald-500/10 text-emerald-400",
  absent: "bg-red-500/10 text-red-400",
  half_day: "bg-amber-500/10 text-amber-400",
  on_leave: "bg-violet-500/10 text-violet-400",
};

export default function AttendanceReport() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/attendance/report", {
        params: { month, year },
      });
      setReport(data);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [month, year]);

  const exportCSV = () => {
    if (!report) return;

    const rows = [
      [
        "Teacher",
        "Subject",
        "Email",
        "Present",
        "Absent",
        "Half Day",
        "On Leave",
        "Total Days",
      ],
    ];

    report.summary.forEach((s) => {
      rows.push([
        s.teacher.name,
        s.teacher.subject,
        s.teacher.email,
        s.present,
        s.absent,
        s.half_day,
        s.on_leave,
        s.total,
      ]);
    });

    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance-${MONTHS[month - 1]}-${year}.csv`;
    a.click();

    URL.revokeObjectURL(url);
  };

  const totalPresent = report?.summary.reduce((a, s) => a + s.present, 0) || 0;
  const totalAbsent = report?.summary.reduce((a, s) => a + s.absent, 0) || 0;

  return (
    <div>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row justify-between gap-4 mb-8"
      >
        <div>
          <h1 className="text-xl font-bold text-white">Attendance Report</h1>
          <p className="text-white/30 text-xs mt-0.5">
            Monthly summary for all staff
          </p>
        </div>

        <div className="flex gap-3 flex-wrap">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-sm text-white"
          >
            {MONTHS.map((m, i) => (
              <option key={i} value={i + 1}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-sm text-white"
          >
            {[2024, 2025, 2026].map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>

          <button
            onClick={exportCSV}
            disabled={!report || loading}
            className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 px-4 py-2 rounded-xl text-sm disabled:opacity-40"
          >
            Export CSV
          </button>
        </div>
      </motion.div>

      {/* Stats */}
      {report && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Teachers", value: report.summary.length },
            { label: "Present", value: totalPresent },
            { label: "Absent", value: totalAbsent },
            { label: "Records", value: report.allRecords.length },
          ].map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-[#0d1220] p-4 rounded-xl border border-white/[0.07]"
            >
              <p className="text-white/30 text-xs">{s.label}</p>
              <p className="text-xl text-white font-bold">{s.value}</p>
            </motion.div>
          ))}
        </div>
      )}

      {/* Table */}
      <div className="bg-[#0d1220] rounded-xl overflow-hidden border border-white/[0.07]">
        {loading ? (
          <div className="p-10 text-center text-white/30">Loading...</div>
        ) : !report || report.summary.length === 0 ? (
          <div className="p-10 text-center text-white/30">
            No data for {MONTHS[month - 1]} {year}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-white/30 text-xs border-b border-white/[0.06]">
                  <th className="p-4 text-left">Teacher</th>
                  <th>Subject</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Half Day</th>
                  <th>On Leave</th>
                  <th>Total</th>
                  <th>Details</th>
                </tr>
              </thead>

              {report.summary.map((s, i) => (
                <motion.tbody
                  key={s.teacher.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  {/* Main Row */}
                  <tr className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center">
                          <span className="text-amber-400 text-xs font-bold">
                            {s.teacher.name.charAt(0)}
                          </span>
                        </div>
                        <span className="text-white text-sm">
                          {s.teacher.name}
                        </span>
                      </div>
                    </td>

                    <td className="text-white/50 text-sm">
                      {s.teacher.subject}
                    </td>
                    <td className="text-emerald-400 font-semibold">
                      {s.present}
                    </td>
                    <td className="text-red-400 font-semibold">{s.absent}</td>
                    <td className="text-amber-400 font-semibold">
                      {s.half_day}
                    </td>
                    <td className="text-violet-400 font-semibold">
                      {s.on_leave}
                    </td>
                    <td className="text-white/50">{s.total}</td>

                    <td>
                      <button
                        onClick={() =>
                          setExpanded(
                            expanded === s.teacher.id ? null : s.teacher.id,
                          )
                        }
                        className="text-xs text-amber-400 hover:text-amber-300"
                      >
                        {expanded === s.teacher.id ? "Hide ↑" : "View ↓"}
                      </button>
                    </td>
                  </tr>

                  {/* Expanded Row */}
                  {expanded === s.teacher.id && s.records.length > 0 && (
                    <tr>
                      <td colSpan={8} className="p-4 bg-white/[0.02]">
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                          {s.records.map((r) => (
                            <div
                              key={r.id}
                              className={`px-3 py-2 rounded text-xs flex justify-between ${
                                STATUS_STYLE[r.status] || ""
                              }`}
                            >
                              <span>
                                {new Date(r.date).toLocaleDateString("en-IN", {
                                  day: "numeric",
                                  month: "short",
                                })}
                              </span>
                              <span>{r.status?.replace("_", " ")}</span>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </motion.tbody>
              ))}
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
