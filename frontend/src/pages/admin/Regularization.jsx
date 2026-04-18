import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../lib/api";

const STATUS_STYLE = {
  pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  approved: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  rejected: "bg-red-500/10 text-red-400 border-red-500/20",
};

function calcHours(checkIn, checkOut) {
  if (!checkIn || !checkOut) return "—";
  const [inH, inM] = checkIn.split(":").map(Number);
  const [outH, outM] = checkOut.split(":").map(Number);
  const diff = Math.max(0, outH * 60 + outM - (inH * 60 + inM));
  if (diff === 0) return "—";
  const h = Math.floor(diff / 60),
    m = diff % 60;
  return h === 0 ? `${m}m` : m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function timeAgo(d) {
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ── Remark Dialog ─────────────────────────────────────────────────────────────
function RemarkDialog({ action, onConfirm, onCancel }) {
  const [remark, setRemark] = useState("");
  const isApprove = action === "approved";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-[#0d1220] border border-white/10 rounded-2xl p-6 w-full max-w-sm"
      >
        <p className="text-white font-semibold mb-1">
          {isApprove ? "Approve Regularization?" : "Reject Regularization?"}
        </p>
        <p className="text-white/40 text-sm mb-4">
          {isApprove
            ? "Attendance will be updated to Present."
            : "Teacher will remain marked as Half Day."}
        </p>
        <textarea
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          placeholder={
            isApprove
              ? "Add a note (optional)..."
              : "Reason for rejection (optional)..."
          }
          rows={3}
          className="w-full bg-[#080c14] border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-white/20 outline-none resize-none mb-4 focus:border-amber-500/40 transition-all"
        />
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/50 hover:text-white text-sm transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(remark)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              isApprove
                ? "bg-emerald-500/80 hover:bg-emerald-500 text-white"
                : "bg-red-500/80 hover:bg-red-500 text-white"
            }`}
          >
            {isApprove ? "Approve" : "Reject"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function Toast({ message, type }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className={`fixed bottom-6 right-6 rounded-xl px-4 py-3 text-sm shadow-xl z-50 flex items-center gap-2 border ${
        type === "error"
          ? "bg-[#0d1220] border-red-500/20 text-red-400"
          : "bg-[#0d1220] border-white/10 text-white"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${type === "error" ? "bg-red-400" : "bg-emerald-400"}`}
      />
      {message}
    </motion.div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function Regularization() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("pending");
  const [dialog, setDialog] = useState(null); // { id, action }
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/regularization");
      setRequests(data);
    } catch {
      /* silently fail */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAction = async (remark) => {
    try {
      await api.patch(`/regularization/${dialog.id}/status`, {
        status: dialog.action,
        adminRemark: remark,
      });
      showToast(
        dialog.action === "approved"
          ? "Request approved — attendance updated to Present"
          : "Request rejected",
      );
      setDialog(null);
      load();
    } catch {
      showToast("Action failed", "error");
      setDialog(null);
    }
  };

  const counts = {
    all: requests.length,
    pending: requests.filter((r) => r.status === "pending").length,
    approved: requests.filter((r) => r.status === "approved").length,
    rejected: requests.filter((r) => r.status === "rejected").length,
  };

  const filtered =
    filter === "all" ? requests : requests.filter((r) => r.status === filter);

  return (
    <div>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8"
      >
        <div>
          <h1 className="text-xl font-bold text-white">
            Regularization Requests
          </h1>
          <p className="text-white/30 text-xs mt-0.5">
            {counts.pending} pending · Auto-raised when hours &lt; 8
          </p>
        </div>
      </motion.div>

      {/* Info banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="flex items-start gap-3 bg-sky-500/[0.06] border border-sky-500/20 rounded-2xl px-5 py-4 mb-6"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="w-4 h-4 flex-shrink-0 mt-0.5"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <div>
          <p className="text-sky-400 text-xs font-medium">How it works</p>
          <p className="text-white/40 text-xs mt-0.5 leading-relaxed">
            When a teacher clocks out with less than 8 hours worked, they are
            automatically marked as{" "}
            <span className="text-amber-400">Half Day</span>. They can submit a
            regularization request with a reason. Approving will update their
            status to <span className="text-emerald-400">Present</span>.
          </p>
        </div>
      </motion.div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 bg-white/[0.03] border border-white/[0.06] rounded-xl p-1 w-fit mb-6">
        {[
          { key: "pending", label: "Pending" },
          { key: "approved", label: "Approved" },
          { key: "rejected", label: "Rejected" },
          { key: "all", label: "All" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              filter === tab.key
                ? "bg-amber-500 text-black"
                : "text-white/40 hover:text-white/70"
            }`}
          >
            {tab.label}
            <span
              className={`ml-1.5 text-xs ${filter === tab.key ? "text-black/50" : "text-white/20"}`}
            >
              {counts[tab.key]}
            </span>
          </button>
        ))}
      </div>

      {/* Cards */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-6 h-6 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 bg-[#0d1220] border border-white/[0.07] rounded-2xl gap-2">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="w-8 h-8 text-white/10"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          <p className="text-white/20 text-sm">
            No {filter === "all" ? "" : filter} requests
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((req, i) => (
            <motion.div
              key={req.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="bg-[#0d1220] border border-white/[0.07] rounded-2xl p-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                {/* Left info */}
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-amber-400 font-bold text-sm">
                      {(req.teacher?.name || "T").charAt(0).toUpperCase()}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Name + badges */}
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <p className="text-white font-semibold text-sm">
                        {req.teacher?.name}
                      </p>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-medium ${STATUS_STYLE[req.status]}`}
                      >
                        {req.status}
                      </span>
                    </div>

                    {/* Attendance detail */}
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <p className="text-white/40 text-xs">
                        {new Date(req.attendance?.date).toLocaleDateString(
                          "en-IN",
                          {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          },
                        )}
                      </p>
                      {req.attendance?.checkIn && (
                        <div className="flex items-center gap-2 bg-white/[0.04] border border-white/[0.06] rounded-lg px-2.5 py-1">
                          <span className="text-white/30 text-[10px]">In</span>
                          <span className="text-white/60 text-xs font-mono">
                            {req.attendance.checkIn}
                          </span>
                          <span className="text-white/20 text-[10px]">→</span>
                          <span className="text-white/30 text-[10px]">Out</span>
                          <span className="text-white/60 text-xs font-mono">
                            {req.attendance.checkOut || "—"}
                          </span>
                          <span className="text-white/20 text-[10px]">·</span>
                          <span className="text-amber-400 text-xs font-medium">
                            {calcHours(
                              req.attendance.checkIn,
                              req.attendance.checkOut,
                            )}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Reason */}
                    <p className="text-white/50 text-sm leading-relaxed mb-1">
                      {req.reason}
                    </p>

                    {/* Admin remark */}
                    {req.adminRemark && (
                      <p
                        className={`text-xs italic mt-1 ${req.status === "approved" ? "text-emerald-400/60" : "text-red-400/60"}`}
                      >
                        Admin note: {req.adminRemark}
                      </p>
                    )}

                    <p className="text-white/20 text-[10px] mt-2">
                      {timeAgo(req.createdAt)}
                    </p>
                  </div>
                </div>

                {/* Action buttons */}
                {req.status === "pending" && (
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() =>
                        setDialog({ id: req.id, action: "approved" })
                      }
                      className="px-4 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 text-xs font-semibold transition-all"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() =>
                        setDialog({ id: req.id, action: "rejected" })
                      }
                      className="px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-xs font-semibold transition-all"
                    >
                      Reject
                    </button>
                  </div>
                )}

                {req.status !== "pending" && (
                  <div
                    className={`px-3 py-1.5 rounded-xl border text-xs font-medium flex-shrink-0 ${STATUS_STYLE[req.status]}`}
                  >
                    {req.status === "approved" ? "✓ Approved" : "✕ Rejected"}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Dialog */}
      <AnimatePresence>
        {dialog && (
          <RemarkDialog
            action={dialog.action}
            onConfirm={handleAction}
            onCancel={() => setDialog(null)}
          />
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && <Toast message={toast.message} type={toast.type} />}
      </AnimatePresence>
    </div>
  );
}
