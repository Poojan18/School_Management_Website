import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../lib/api";

const STATUS_OPTIONS = [
  { value: "present",  label: "Present",  active: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
  { value: "absent",   label: "Absent",   active: "bg-red-500/20 text-red-400 border-red-500/30" },
  { value: "half_day", label: "Half Day", active: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  { value: "on_leave", label: "On Leave", active: "bg-violet-500/20 text-violet-400 border-violet-500/30" },
];

const INACTIVE = "border-white/[0.06] text-white/20 hover:text-white/50 hover:border-white/20";

function fmt(date) {
  return date.toISOString().split("T")[0];
}

function Toast({ message }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed bottom-6 right-6 bg-[#0d1220] border border-white/10 rounded-xl px-4 py-3 text-white text-sm shadow-xl z-50 flex items-center gap-2"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
      {message}
    </motion.div>
  );
}

export default function Attendance() {
  const [date, setDate]           = useState(fmt(new Date()));
  const [teachers, setTeachers]   = useState([]);
  const [attendance, setAttendance] = useState({}); // { teacherId: status }
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [toast, setToast]         = useState("");

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 3000); };

  const load = async () => {
    setLoading(true);
    try {
      const { data: teacherList } = await api.get("/teachers");
      setTeachers(teacherList);

      // Default everyone to present
      const map = {};
      teacherList.forEach(t => { map[t.id] = "present"; });

      // Try to load existing attendance for this date
      try {
        const { data: attList } = await api.get("/attendance", { params: { date } });
        attList.forEach(a => { map[a.teacherId] = a.status; });
      } catch {
        // No attendance records yet for this date — defaults are fine
      }

      setAttendance(map);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [date]);

  const toggle = (teacherId, status) => {
    setAttendance(p => ({ ...p, [teacherId]: status }));
  };

  const markAll = (status) => {
    const map = {};
    teachers.forEach(t => { map[t.id] = status; });
    setAttendance(map);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const records = teachers.map(t => ({
        teacherId: t.id,
        date,
        status: attendance[t.id] || "present",
      }));
      await api.post("/attendance", { records });
      showToast("Attendance saved successfully");
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to save attendance");
    } finally {
      setSaving(false);
    }
  };

  const counts = STATUS_OPTIONS.map(s => ({
    ...s,
    count: Object.values(attendance).filter(v => v === s.value).length,
  }));

  const avatarColor = (name) => {
    const colors = ["bg-amber-500/20 text-amber-400","bg-sky-500/20 text-sky-400","bg-emerald-500/20 text-emerald-400","bg-violet-500/20 text-violet-400","bg-rose-500/20 text-rose-400"];
    return colors[((name || "?").charCodeAt(0) - 65) % colors.length] || colors[0];
  };

  return (
    <div>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8"
      >
        <div>
          <h1 className="text-xl font-bold text-white">Attendance</h1>
          <p className="text-white/30 text-xs mt-0.5">Mark and save daily attendance</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="bg-white/[0.04] border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500/40 transition-all"
            style={{ colorScheme: "dark" }}
          />
          <button
            onClick={handleSave}
            disabled={saving || loading || teachers.length === 0}
            className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-black text-sm font-semibold px-4 py-2.5 rounded-xl transition-all active:scale-95"
          >
            {saving ? (
              <><div className="w-3.5 h-3.5 rounded-full border-2 border-black/30 border-t-black animate-spin" /> Saving...</>
            ) : "Save Attendance"}
          </button>
        </div>
      </motion.div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {counts.map((s, i) => (
          <motion.div
            key={s.value}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="bg-[#0d1220] border border-white/[0.07] rounded-xl p-4"
          >
            <p className="text-white/30 text-xs mb-2">{s.label}</p>
            <p className="text-2xl font-bold text-white">{s.count}</p>
          </motion.div>
        ))}
      </div>

      {/* Mark all shortcuts */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <span className="text-white/25 text-xs">Mark all:</span>
        {STATUS_OPTIONS.map(s => (
          <button
            key={s.value}
            onClick={() => markAll(s.value)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all hover:opacity-80 ${s.active}`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Attendance table */}
      <div className="bg-[#0d1220] border border-white/[0.07] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-6 h-6 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
          </div>
        ) : teachers.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-2">
            <p className="text-white/20 text-sm">No teachers found</p>
            <p className="text-white/10 text-xs">Add teachers first from the Teachers page</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="text-left text-white/30 text-xs font-medium uppercase tracking-wide px-5 py-4">Teacher</th>
                  <th className="text-left text-white/30 text-xs font-medium uppercase tracking-wide px-5 py-4">Subject</th>
                  <th className="text-left text-white/30 text-xs font-medium uppercase tracking-wide px-5 py-4">Mark Status</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((t, i) => {
                  const current = attendance[t.id] || "present";
                  return (
                    <motion.tr
                      key={t.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.02 }}
                      className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-xs ${avatarColor(t.name)}`}>
                            {(t.name || "?").charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-white text-sm">{t.name}</p>
                            <p className="text-white/25 text-xs">{t.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-white/50 text-sm">{t.subject || "—"}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          {STATUS_OPTIONS.map(s => (
                            <button
                              key={s.value}
                              onClick={() => toggle(t.id, s.value)}
                              className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                                current === s.value ? s.active : INACTIVE
                              }`}
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>

            <div className="px-5 py-3 border-t border-white/[0.04]">
              <p className="text-white/20 text-xs">{teachers.length} teacher{teachers.length !== 1 ? "s" : ""} · {new Date(date).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {toast && <Toast message={toast} />}
      </AnimatePresence>
    </div>
  );
}
