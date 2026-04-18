import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../lib/api";

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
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

// ── Create Modal ──────────────────────────────────────────────────────────────
function CreateModal({ onSave, onClose }) {
  const [form, setForm]     = useState({ title: "", content: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState("");

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const inputCls = "w-full bg-[#080c14] border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-white/20 outline-none focus:border-amber-500/40 transition-all";

  const handleSave = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      setError("Title and content are required.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api.post("/announcements", form);
      onSave();
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || "Failed to post announcement.");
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
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06]">
          <h2 className="text-white font-semibold">New Announcement</h2>
          <button onClick={onClose} className="text-white/30 hover:text-white text-2xl leading-none transition-colors">×</button>
        </div>

        <div className="p-6 flex flex-col gap-4">
          <div>
            <label className="text-white/40 text-xs uppercase tracking-wide mb-1.5 block">Title *</label>
            <input
              className={inputCls}
              placeholder="e.g. School closed on Monday"
              value={form.title}
              onChange={set("title")}
              autoFocus
            />
          </div>
          <div>
            <label className="text-white/40 text-xs uppercase tracking-wide mb-1.5 block">Content *</label>
            <textarea
              className={`${inputCls} resize-none`}
              rows={5}
              placeholder="Write the full announcement here..."
              value={form.content}
              onChange={set("content")}
            />
          </div>
          {error && (
            <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{error}</p>
          )}
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/50 hover:text-white text-sm transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-semibold text-sm transition-colors"
          >
            {loading ? "Posting..." : "Post Announcement"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ── Delete Confirm ────────────────────────────────────────────────────────────
function DeleteDialog({ onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-[#0d1220] border border-white/10 rounded-2xl p-6 w-full max-w-sm"
      >
        <p className="text-white font-semibold mb-2">Delete announcement?</p>
        <p className="text-white/40 text-sm mb-6">This action cannot be undone.</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/50 hover:text-white text-sm transition-colors">Cancel</button>
          <button onClick={onConfirm} className="flex-1 py-2.5 rounded-xl bg-red-500/80 hover:bg-red-500 text-white text-sm font-semibold transition-colors">Delete</button>
        </div>
      </motion.div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast]       = useState("");

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 3000); };

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/announcements");
      // Sort newest first
      setAnnouncements([...data].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSave = () => {
    setShowModal(false);
    showToast("Announcement posted successfully");
    load();
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/announcements/${deleteTarget}`);
      showToast("Announcement deleted");
      setDeleteTarget(null);
      load();
    } catch {
      showToast("Failed to delete announcement");
      setDeleteTarget(null);
    }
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
          <h1 className="text-xl font-bold text-white">Announcements</h1>
          <p className="text-white/30 text-xs mt-0.5">
            {loading ? "Loading..." : `${announcements.length} announcement${announcements.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-black text-sm font-semibold px-4 py-2.5 rounded-xl transition-all hover:shadow-lg hover:shadow-amber-500/20 self-start sm:self-auto active:scale-95"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="w-4 h-4">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          New Announcement
        </button>
      </motion.div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-6 h-6 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
        </div>
      ) : announcements.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 bg-[#0d1220] border border-white/[0.07] rounded-2xl gap-3">
          <p className="text-white/20 text-sm">No announcements yet</p>
          <button onClick={() => setShowModal(true)} className="text-amber-400 hover:text-amber-300 text-xs transition-colors">
            + Post your first announcement
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((ann, i) => (
            <motion.div
              key={ann.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="bg-[#0d1220] border border-white/[0.07] rounded-2xl p-5 group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  {/* Icon */}
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeLinecap="round" className="w-4 h-4">
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                    </svg>
                  </div>

                  {/* Text */}
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-semibold text-sm mb-1">{ann.title}</p>
                    <p className="text-white/50 text-sm leading-relaxed">{ann.content}</p>
                    <p className="text-white/20 text-xs mt-2">{timeAgo(ann.createdAt)}</p>
                  </div>
                </div>

                {/* Delete button */}
                <button
                  onClick={() => setDeleteTarget(ann.id)}
                  className="p-2 rounded-lg text-white/20 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100 flex-shrink-0"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="w-4 h-4">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                    <path d="M10 11v6"/><path d="M14 11v6"/>
                    <path d="M9 6V4h6v2"/>
                  </svg>
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Modals */}
      <AnimatePresence>
        {showModal && <CreateModal onSave={handleSave} onClose={() => setShowModal(false)} />}
        {deleteTarget && <DeleteDialog onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && <Toast message={toast} />}
      </AnimatePresence>
    </div>
  );
}
