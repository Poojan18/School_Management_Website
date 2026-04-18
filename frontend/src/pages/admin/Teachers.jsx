import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../lib/api";

// ── Confirm Delete Dialog ─────────────────────────────────────────────────────
function ConfirmDialog({ name, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-[#0d1220] border border-white/10 rounded-2xl p-6 w-full max-w-sm"
      >
        <p className="text-white font-semibold mb-2">Delete teacher?</p>
        <p className="text-white/50 text-sm mb-6">
          This will permanently delete <span className="text-white">{name}</span>. This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/50 hover:text-white text-sm transition-colors">
            Cancel
          </button>
          <button onClick={onConfirm} className="flex-1 py-2.5 rounded-xl bg-red-500/80 hover:bg-red-500 text-white text-sm font-semibold transition-colors">
            Delete
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ── Add / Edit Modal ──────────────────────────────────────────────────────────
function TeacherModal({ teacher, onSave, onClose }) {
  const isEdit = !!teacher?.id;
  const [form, setForm] = useState({
    name:    teacher?.name    || "",
    email:   teacher?.email   || "",
    subject: teacher?.subject || "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const inputCls = "w-full bg-[#080c14] border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-white/20 outline-none focus:border-amber-500/40 transition-all";

  const handleSave = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.subject.trim()) {
      setError("All fields are required.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      if (isEdit) {
        await api.put(`/teachers/${teacher.id}`, form);
      } else {
        await api.post("/teachers", form);
      }
      onSave();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || "Failed to save. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        className="bg-[#0d1220] border border-white/[0.08] rounded-2xl w-full max-w-md"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06]">
          <h2 className="text-white font-semibold">{isEdit ? "Edit Teacher" : "Add New Teacher"}</h2>
          <button onClick={onClose} className="text-white/30 hover:text-white transition-colors text-2xl leading-none">×</button>
        </div>

        {/* Fields */}
        <div className="p-6 flex flex-col gap-4">
          <div>
            <label className="text-white/40 text-xs uppercase tracking-wide mb-1.5 block">Full Name *</label>
            <input
              className={inputCls}
              placeholder="e.g. Priya Sharma"
              value={form.name}
              onChange={set("name")}
              autoFocus
            />
          </div>
          <div>
            <label className="text-white/40 text-xs uppercase tracking-wide mb-1.5 block">Email *</label>
            <input
              className={inputCls}
              type="email"
              placeholder="teacher@gandhividhyalaya.in"
              value={form.email}
              onChange={set("email")}
              disabled={isEdit}
            />
            {isEdit && <p className="text-white/20 text-xs mt-1">Email cannot be changed</p>}
          </div>
          <div>
            <label className="text-white/40 text-xs uppercase tracking-wide mb-1.5 block">Subject *</label>
            <input
              className={inputCls}
              placeholder="e.g. Mathematics"
              value={form.subject}
              onChange={set("subject")}
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
              {error}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/50 hover:text-white text-sm transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-semibold text-sm transition-colors"
          >
            {loading ? "Saving..." : isEdit ? "Save Changes" : "Add Teacher"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────────────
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

// ── Main Teachers Page ────────────────────────────────────────────────────────
export default function Teachers() {
  const [teachers, setTeachers]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState("");
  const [modal, setModal]             = useState(null); // null | "add" | teacher object
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast]             = useState("");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/teachers");
      setTeachers(data);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSave = () => {
    setModal(null);
    showToast(modal?.id ? "Teacher updated successfully" : "Teacher added successfully");
    load();
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/teachers/${deleteTarget.id}`);
      showToast("Teacher deleted");
      setDeleteTarget(null);
      load();
    } catch {
      showToast("Failed to delete teacher");
      setDeleteTarget(null);
    }
  };

  // Client-side search filter
  const filtered = teachers.filter(t =>
    (t.name  || "").toLowerCase().includes(search.toLowerCase()) ||
    (t.email || "").toLowerCase().includes(search.toLowerCase()) ||
    (t.subject || "").toLowerCase().includes(search.toLowerCase())
  );

  // Avatar color based on first letter
  const avatarColor = (name) => {
    const colors = [
      "bg-amber-500/20 text-amber-400",
      "bg-sky-500/20 text-sky-400",
      "bg-emerald-500/20 text-emerald-400",
      "bg-violet-500/20 text-violet-400",
      "bg-rose-500/20 text-rose-400",
      "bg-orange-500/20 text-orange-400",
    ];
    const idx = ((name || "?").charCodeAt(0) - 65) % colors.length;
    return colors[Math.abs(idx)] || colors[0];
  };

  return (
    <div>
      {/* Page header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8"
      >
        <div>
          <h1 className="text-xl font-bold text-white">Teachers</h1>
          <p className="text-white/30 text-xs mt-0.5">
            {loading ? "Loading..." : `${teachers.length} staff member${teachers.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        <button
          onClick={() => setModal("add")}
          className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-black text-sm font-semibold px-4 py-2.5 rounded-xl transition-all hover:shadow-lg hover:shadow-amber-500/20 self-start sm:self-auto active:scale-95"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="w-4 h-4">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add Teacher
        </button>
      </motion.div>

      {/* Search bar */}
      <div className="relative mb-6">
        <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
        </svg>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, email or subject..."
          className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-white/20 outline-none focus:border-amber-500/40 transition-all"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/30 hover:text-white transition-colors"
          >
            ×
          </button>
        )}
      </div>

      {/* Table card */}
      <div className="bg-[#0d1220] border border-white/[0.07] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-6 h-6 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-3">
            <p className="text-white/20 text-sm">
              {search ? `No teachers matching "${search}"` : "No teachers yet"}
            </p>
            {!search && (
              <button
                onClick={() => setModal("add")}
                className="text-amber-400 hover:text-amber-300 text-xs transition-colors"
              >
                + Add your first teacher
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  {["Teacher", "Subject", "Email", "Joined", "Actions"].map(h => (
                    <th key={h} className="text-left text-white/30 text-xs font-medium uppercase tracking-wide px-5 py-4">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((t, i) => {
                  const initial = (t.name || t.email || "?").charAt(0).toUpperCase();
                  const color   = avatarColor(t.name);
                  return (
                    <motion.tr
                      key={t.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors"
                    >
                      {/* Name + avatar */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-xs ${color}`}>
                            {initial}
                          </div>
                          <p className="text-white text-sm font-medium">{t.name || "—"}</p>
                        </div>
                      </td>

                      {/* Subject */}
                      <td className="px-5 py-4">
                        <span className="text-white/60 text-sm">{t.subject || "—"}</span>
                      </td>

                      {/* Email */}
                      <td className="px-5 py-4">
                        <span className="text-white/40 text-sm">{t.email}</span>
                      </td>

                      {/* Joined */}
                      <td className="px-5 py-4">
                        <span className="text-white/30 text-sm">
                          {t.createdAt
                            ? new Date(t.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                            : "—"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setModal(t)}
                            title="Edit"
                            className="p-2 rounded-lg text-white/30 hover:text-amber-400 hover:bg-amber-500/10 transition-all"
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="w-4 h-4">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                          </button>
                          <button
                            onClick={() => setDeleteTarget(t)}
                            title="Delete"
                            className="p-2 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-all"
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="w-4 h-4">
                              <polyline points="3 6 5 6 21 6"/>
                              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                              <path d="M10 11v6"/><path d="M14 11v6"/>
                              <path d="M9 6V4h6v2"/>
                            </svg>
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>

            {/* Row count footer */}
            <div className="px-5 py-3 border-t border-white/[0.04]">
              <p className="text-white/20 text-xs">
                Showing {filtered.length} of {teachers.length} teacher{teachers.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <AnimatePresence>
        {modal && (
          <TeacherModal
            teacher={modal === "add" ? null : modal}
            onSave={handleSave}
            onClose={() => setModal(null)}
          />
        )}
        {deleteTarget && (
          <ConfirmDialog
            name={deleteTarget.name}
            onConfirm={handleDelete}
            onCancel={() => setDeleteTarget(null)}
          />
        )}
      </AnimatePresence>

      {/* Toast notification */}
      <AnimatePresence>
        {toast && <Toast message={toast} />}
      </AnimatePresence>
    </div>
  );
}
