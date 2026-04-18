import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../lib/api";

const LEAVE_TYPES = ["sick", "casual", "earned", "maternity", "other"];

const LEAVE_LABEL = {
  sick: "Sick Leave", casual: "Casual Leave", earned: "Earned Leave",
  maternity: "Maternity Leave", other: "Other",
};

const STATUS_STYLE = {
  pending:  "bg-amber-500/10 text-amber-400 border-amber-500/20",
  approved: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  rejected: "bg-red-500/10 text-red-400 border-red-500/20",
};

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

// ── Reject dialog ─────────────────────────────────────────────────────────────
function RejectDialog({ onConfirm, onCancel }) {
  const [reason, setReason] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-[#0d1220] border border-white/10 rounded-2xl p-6 w-full max-w-sm"
      >
        <p className="text-white font-semibold mb-1">Reject Leave Request</p>
        <p className="text-white/40 text-sm mb-4">Provide a reason (optional)</p>
        <textarea
          value={reason}
          onChange={e => setReason(e.target.value)}
          placeholder="e.g. Insufficient leave balance..."
          rows={3}
          className="w-full bg-[#080c14] border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-white/20 outline-none focus:border-red-500/40 transition-all resize-none mb-4"
        />
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/50 hover:text-white text-sm transition-colors">Cancel</button>
          <button onClick={() => onConfirm(reason)} className="flex-1 py-2.5 rounded-xl bg-red-500/80 hover:bg-red-500 text-white text-sm font-semibold transition-colors">Reject</button>
        </div>
      </motion.div>
    </div>
  );
}

// ── Main Leaves Page ──────────────────────────────────────────────────────────
export default function Leaves() {
  const [leaves, setLeaves]         = useState([]);
  const [loading, setLoading]       = useState(true);
  const [filter, setFilter]         = useState("pending");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [toast, setToast]           = useState("");

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 3000); };

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/leaves");
      setLeaves(data);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleApprove = async (id) => {
    try {
      await api.patch(`/leaves/${id}/status`, { status: "approved" });
      showToast("Leave request approved");
      load();
    } catch { showToast("Failed to approve"); }
  };

  const handleReject = async (id, reason) => {
    try {
      await api.patch(`/leaves/${id}/status`, { status: "rejected", rejectionReason: reason });
      showToast("Leave request rejected");
      setRejectTarget(null);
      load();
    } catch { showToast("Failed to reject"); }
  };

  const counts = {
    all:      leaves.length,
    pending:  leaves.filter(l => l.status === "pending").length,
    approved: leaves.filter(l => l.status === "approved").length,
    rejected: leaves.filter(l => l.status === "rejected").length,
  };

  const filtered = filter === "all" ? leaves : leaves.filter(l => l.status === filter);

  return (
    <div>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8"
      >
        <div>
          <h1 className="text-xl font-bold text-white">Leave Requests</h1>
          <p className="text-white/30 text-xs mt-0.5">
            {counts.pending} pending approval
          </p>
        </div>
      </motion.div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 bg-white/[0.03] border border-white/[0.06] rounded-xl p-1 w-fit mb-6 flex-wrap">
        {[
          { key: "pending",  label: "Pending"  },
          { key: "approved", label: "Approved" },
          { key: "rejected", label: "Rejected" },
          { key: "all",      label: "All"      },
        ].map(tab => (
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
            <span className={`ml-1.5 text-xs ${filter === tab.key ? "text-black/50" : "text-white/20"}`}>
              {counts[tab.key]}
            </span>
          </button>
        ))}
      </div>

      {/* Leave cards */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-6 h-6 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex items-center justify-center h-48 bg-[#0d1220] border border-white/[0.07] rounded-2xl">
          <p className="text-white/20 text-sm">No {filter === "all" ? "" : filter} leave requests</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((leave, i) => (
            <motion.div
              key={leave.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="bg-[#0d1220] border border-white/[0.07] rounded-2xl p-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                {/* Info */}
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-violet-400 text-sm font-bold">
                      {(leave.teacher?.name || "T").charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <p className="text-white font-semibold text-sm">
                        {leave.teacher?.name || "Unknown Teacher"}
                      </p>
                      <span className={`px-2 py-0.5 rounded-md border text-[10px] font-medium ${STATUS_STYLE[leave.status]}`}>
                        {leave.status}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-white/40 text-[10px]">
                        {LEAVE_LABEL[leave.leaveType] || leave.leaveType}
                      </span>
                    </div>
                    <p className="text-white/40 text-xs mb-2">
                      {new Date(leave.fromDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      {" → "}
                      {new Date(leave.toDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                    <p className="text-white/50 text-sm leading-relaxed">{leave.reason}</p>
                    {leave.rejectionReason && (
                      <p className="text-red-400/70 text-xs mt-2 italic">
                        Rejection reason: {leave.rejectionReason}
                      </p>
                    )}
                    <p className="text-white/20 text-[10px] mt-2">
                      Applied {new Date(leave.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                </div>

                {/* Approve / Reject buttons */}
                {leave.status === "pending" && (
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => handleApprove(leave.id)}
                      className="px-4 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 text-xs font-semibold transition-all"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => setRejectTarget(leave.id)}
                      className="px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-xs font-semibold transition-all"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {rejectTarget && (
          <RejectDialog
            onConfirm={(reason) => handleReject(rejectTarget, reason)}
            onCancel={() => setRejectTarget(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && <Toast message={toast} />}
      </AnimatePresence>
    </div>
  );
}
