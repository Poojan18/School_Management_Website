import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../lib/api";

// ── Config ────────────────────────────────────────────────────────────────────
const SCHOOL_LAT = 20.463558905403826;
const SCHOOL_LNG = 72.91589370127215;
const ALLOWED_RADIUS_METERS = 100;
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

const STATUS = {
  present: {
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
    text: "text-emerald-400",
    dot: "bg-emerald-400",
    label: "Present",
  },
  absent: {
    bg: "bg-red-500/10",
    border: "border-red-500/20",
    text: "text-red-400",
    dot: "bg-red-400",
    label: "Absent",
  },
  half_day: {
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
    text: "text-amber-400",
    dot: "bg-amber-400",
    label: "Half Day",
  },
  on_leave: {
    bg: "bg-violet-500/10",
    border: "border-violet-500/20",
    text: "text-violet-400",
    dot: "bg-violet-400",
    label: "On Leave",
  },
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function calcHours(checkIn, checkOut) {
  if (!checkIn || !checkOut) return null;
  const [inH, inM] = checkIn.split(":").map(Number);
  const [outH, outM] = checkOut.split(":").map(Number);
  const diff = Math.max(0, outH * 60 + outM - (inH * 60 + inM));
  if (diff === 0) return null;
  const h = Math.floor(diff / 60),
    m = diff % 60;
  return h === 0 ? `${m}m` : m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function timeAgo(d) {
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return hrs < 24 ? `${hrs}h ago` : `${Math.floor(hrs / 24)}d ago`;
}

// ── Live Clock ────────────────────────────────────────────────────────────────
function LiveClock() {
  const [t, setT] = useState(new Date());
  useEffect(() => {
    const i = setInterval(() => setT(new Date()), 1000);
    return () => clearInterval(i);
  }, []);
  return (
    <div>
      <p className="text-5xl font-bold text-white tracking-tight tabular-nums leading-none">
        {t.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })}
      </p>
      <p className="text-white/30 text-sm mt-2">
        {t.toLocaleDateString("en-IN", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      </p>
    </div>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function Toast({ message, type }) {
  const c = {
    success: "bg-emerald-500/10 border-emerald-500/30 text-emerald-400",
    error: "bg-red-500/10 border-red-500/30 text-red-400",
    warn: "bg-amber-500/10 border-amber-500/30 text-amber-400",
  };
  const d = {
    success: "bg-emerald-400",
    error: "bg-red-400",
    warn: "bg-amber-400",
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl border backdrop-blur-sm whitespace-nowrap ${c[type] || c.success}`}
    >
      <span
        className={`w-2 h-2 rounded-full flex-shrink-0 ${d[type] || d.success}`}
      />
      <span className="text-sm font-medium">{message}</span>
    </motion.div>
  );
}

// ── Regularization Request Modal ──────────────────────────────────────────────
function RegModal({ attendance, onSuccess, onClose }) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!reason.trim()) {
      setError("Please provide a reason");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api.post("/regularization", {
        attendanceId: attendance.id,
        reason: reason.trim(),
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to submit. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const hours = calcHours(attendance.checkIn, attendance.checkOut);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
        className="bg-[#0d1220] border border-white/[0.08] rounded-2xl w-full max-w-md shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.06]">
          <div>
            <h2 className="text-white font-bold text-base">
              Request Regularization
            </h2>
            <p className="text-white/30 text-xs mt-0.5">
              {new Date(attendance.date).toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/[0.04] hover:bg-white/10 flex items-center justify-center text-white/40 hover:text-white transition-all text-lg leading-none"
          >
            ×
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Attendance summary card */}
          <div className="bg-[#080c14] border border-white/[0.07] rounded-2xl p-4">
            <p className="text-white/30 text-[10px] uppercase tracking-widest mb-3">
              Your attendance for this day
            </p>
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center">
                <p className="text-white/25 text-[10px] mb-1">Clock In</p>
                <p className="text-white font-mono font-semibold text-sm">
                  {attendance.checkIn || "—"}
                </p>
              </div>
              <div className="text-center border-x border-white/[0.06]">
                <p className="text-white/25 text-[10px] mb-1">Clock Out</p>
                <p className="text-white font-mono font-semibold text-sm">
                  {attendance.checkOut || "—"}
                </p>
              </div>
              <div className="text-center">
                <p className="text-white/25 text-[10px] mb-1">Duration</p>
                <p
                  className={`font-semibold text-sm ${hours ? "text-amber-400" : "text-white/30"}`}
                >
                  {hours || "—"}
                </p>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-white/[0.05] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <p className="text-amber-400 text-xs">
                Marked as Half Day — less than 8 hours worked
              </p>
            </div>
          </div>

          {/* Reason input */}
          <div>
            <label className="text-white/40 text-xs uppercase tracking-widest mb-2 block font-medium">
              Reason for Regularization *
            </label>
            <textarea
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError("");
              }}
              rows={4}
              placeholder="Explain why you should be marked as Present for this day. E.g. — I attended school events after clocking out, stayed for parent-teacher meetings, etc."
              className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 outline-none focus:border-amber-500/40 transition-all resize-none leading-relaxed"
            />
            <p className="text-white/20 text-xs mt-1">
              {reason.length} characters
            </p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0" />
              <p className="text-red-400 text-sm">{error}</p>
            </motion.div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-white/10 text-white/50 hover:text-white hover:border-white/20 text-sm font-medium transition-all"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={loading || !reason.trim()}
            className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-black font-bold text-sm transition-all active:scale-[0.98]"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-black/30 border-t-black animate-spin" />
                Submitting...
              </span>
            ) : (
              "Submit Request"
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ── Stat Cards ────────────────────────────────────────────────────────────────
function StatCards({ records }) {
  const totalMins = records.reduce((acc, r) => {
    if (!r.checkIn || !r.checkOut) return acc;
    const [inH, inM] = r.checkIn.split(":").map(Number);
    const [outH, outM] = r.checkOut.split(":").map(Number);
    return acc + Math.max(0, outH * 60 + outM - (inH * 60 + inM));
  }, 0);
  const stats = [
    {
      label: "Present",
      value: records.filter((r) => r.status === "present").length,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
    },
    {
      label: "Absent",
      value: records.filter((r) => r.status === "absent").length,
      color: "text-red-400",
      bg: "bg-red-500/10",
      border: "border-red-500/20",
    },
    {
      label: "Half Day",
      value: records.filter((r) => r.status === "half_day").length,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
      border: "border-amber-500/20",
    },
    {
      label: "Hours Worked",
      value:
        totalMins > 0
          ? `${Math.floor(totalMins / 60)}h ${totalMins % 60}m`
          : "—",
      color: "text-sky-400",
      bg: "bg-sky-500/10",
      border: "border-sky-500/20",
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-3">
      {stats.map((s, i) => (
        <motion.div
          key={s.label}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          className={`${s.bg} border ${s.border} rounded-2xl p-4`}
        >
          <p className="text-white/40 text-xs mb-2">{s.label}</p>
          <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
        </motion.div>
      ))}
    </div>
  );
}

// ── Clock Widget ──────────────────────────────────────────────────────────────
function ClockWidget({
  today,
  onClockIn,
  onClockOut,
  clocking,
  geo,
  onRegularize,
}) {
  const isClockedIn = !!today?.checkIn;
  const isClockedOut = !!today?.checkOut;
  const hours = calcHours(today?.checkIn, today?.checkOut);
  const s = today ? STATUS[today.status] || STATUS.present : null;
  const canRegularize = today?.status === "half_day" && !today?.regularization;
  const regStatus = today?.regularization?.status;

  return (
    <div className="bg-[#0d1220] border border-white/[0.07] rounded-2xl overflow-hidden">
      {/* Clock */}
      <div className="px-6 pt-7 pb-6">
        <LiveClock />
      </div>

      {/* Status strip */}
      <div
        className={`px-6 py-2.5 flex items-center gap-2 border-y border-white/[0.05] ${s ? s.bg : "bg-white/[0.02]"}`}
      >
        {s ? (
          <>
            <span
              className={`w-2 h-2 rounded-full ${s.dot} ${isClockedIn && !isClockedOut ? "animate-pulse" : ""}`}
            />
            <span className={`text-xs font-medium ${s.text}`}>
              Today: {s.label}
              {isClockedIn && !isClockedOut ? " · Active" : ""}
            </span>
          </>
        ) : (
          <>
            <span className="w-2 h-2 rounded-full bg-white/20" />
            <span className="text-xs text-white/30">Not marked yet</span>
          </>
        )}
        {hours && (
          <span className="ml-auto text-xs text-white/30 font-medium">
            {hours} worked
          </span>
        )}
      </div>

      {/* Geo strip */}
      <div className="px-6 py-2.5 flex items-center justify-between border-b border-white/[0.05]">
        <div className="flex items-center gap-2">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            className={`w-3.5 h-3.5 ${geo.loading ? "text-white/20" : geo.inZone ? "text-emerald-400" : geo.error ? "text-red-400/70" : "text-white/25"}`}
          >
            <path d="M12 22s-8-4.5-8-11.8A8 8 0 0 1 12 2a8 8 0 0 1 8 8.2c0 7.3-8 11.8-8 11.8z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span
            className={`text-xs ${geo.loading ? "text-white/25" : geo.inZone ? "text-emerald-400" : geo.error ? "text-red-400/70" : "text-white/30"}`}
          >
            {geo.loading
              ? "Locating..."
              : geo.error
                ? geo.error
                : geo.inZone
                  ? `In school premises (${Math.round(geo.distance)}m)`
                  : `Outside school (${Math.round(geo.distance)}m away)`}
          </span>
        </div>
        <button
          onClick={geo.refresh}
          className="text-white/15 hover:text-white/50 transition-colors p-1"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="w-3 h-3"
          >
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
        </button>
      </div>

      {/* Clock In/Out buttons */}
      <div className="p-5 grid grid-cols-2 gap-3">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onClockIn}
          disabled={isClockedIn || clocking || !geo.inZone || geo.loading}
          className={`flex flex-col items-center justify-center gap-3 py-6 rounded-2xl border transition-all ${
            isClockedIn
              ? "border-emerald-500/25 bg-emerald-500/[0.07] cursor-not-allowed"
              : !geo.inZone
                ? "border-white/[0.04] opacity-40 cursor-not-allowed"
                : "border-white/[0.08] hover:border-emerald-500/30 hover:bg-emerald-500/[0.06] cursor-pointer"
          }`}
        >
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center ${isClockedIn ? "bg-emerald-500/20" : "bg-white/[0.04]"}`}
          >
            {clocking ? (
              <div className="w-4 h-4 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                className={`w-5 h-5 ${isClockedIn ? "text-emerald-400" : "text-white/30"}`}
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            )}
          </div>
          <div className="text-center">
            <p
              className={`text-sm font-semibold ${isClockedIn ? "text-emerald-400" : "text-white/40"}`}
            >
              {isClockedIn ? "Clocked In" : "Clock In"}
            </p>
            {today?.checkIn ? (
              <p className="text-emerald-400/60 text-xs mt-0.5 font-mono">
                {today.checkIn}
              </p>
            ) : (
              <p className="text-white/15 text-xs mt-0.5">
                {geo.inZone ? "Tap to mark" : "Not in school"}
              </p>
            )}
          </div>
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onClockOut}
          disabled={!isClockedIn || isClockedOut || clocking || !geo.inZone}
          className={`flex flex-col items-center justify-center gap-3 py-6 rounded-2xl border transition-all ${
            isClockedOut
              ? "border-white/[0.05] bg-white/[0.02] cursor-not-allowed"
              : !isClockedIn
                ? "border-white/[0.04] opacity-30 cursor-not-allowed"
                : !geo.inZone
                  ? "border-white/[0.04] opacity-40 cursor-not-allowed"
                  : "border-amber-500/20 bg-amber-500/[0.07] hover:bg-amber-500/10 cursor-pointer"
          }`}
        >
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center ${isClockedOut ? "bg-white/[0.02]" : isClockedIn ? "bg-amber-500/20" : "bg-white/[0.02]"}`}
          >
            {clocking ? (
              <div className="w-4 h-4 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                className={`w-5 h-5 ${isClockedOut ? "text-white/15" : isClockedIn ? "text-amber-400" : "text-white/15"}`}
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="8" y1="12" x2="16" y2="12" />
              </svg>
            )}
          </div>
          <div className="text-center">
            <p
              className={`text-sm font-semibold ${isClockedOut ? "text-white/20" : isClockedIn ? "text-amber-400" : "text-white/20"}`}
            >
              {isClockedOut ? "Clocked Out" : "Clock Out"}
            </p>
            {today?.checkOut ? (
              <p className="text-amber-400/60 text-xs mt-0.5 font-mono">
                {today.checkOut}
              </p>
            ) : (
              <p className="text-white/15 text-xs mt-0.5">
                {isClockedIn ? "Tap to mark" : "Clock in first"}
              </p>
            )}
          </div>
        </motion.button>
      </div>

      {/* ── Regularization section — appears right in the home tab ── */}
      <AnimatePresence>
        {canRegularize && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mx-5 mb-5 bg-amber-500/[0.06] border border-amber-500/25 rounded-2xl overflow-hidden">
              <div className="px-5 py-4">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 flex items-center justify-center flex-shrink-0">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      className="w-4 h-4"
                    >
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                      <line x1="12" y1="9" x2="12" y2="13" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-amber-400 font-semibold text-sm">
                      Marked as Half Day
                    </p>
                    <p className="text-white/40 text-xs mt-0.5 leading-relaxed">
                      You worked less than 8 hours today ({hours || "0m"}{" "}
                      recorded). You can request regularization to be marked as
                      Present.
                    </p>
                  </div>
                </div>
                <button
                  onClick={onRegularize}
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-black font-bold text-sm transition-all"
                >
                  Request Regularization
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Pending regularization */}
        {regStatus === "pending" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mx-5 mb-5"
          >
            <div className="bg-sky-500/[0.06] border border-sky-500/20 rounded-2xl px-5 py-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-sky-500/15 flex items-center justify-center flex-shrink-0">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  className="w-4 h-4"
                >
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <div>
                <p className="text-sky-400 font-semibold text-sm">
                  Regularization Pending
                </p>
                <p className="text-white/30 text-xs mt-0.5">
                  Your request is under admin review
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Approved regularization */}
        {regStatus === "approved" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mx-5 mb-5"
          >
            <div className="bg-emerald-500/[0.06] border border-emerald-500/20 rounded-2xl px-5 py-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center flex-shrink-0">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="w-4 h-4"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div>
                <p className="text-emerald-400 font-semibold text-sm">
                  Regularization Approved
                </p>
                <p className="text-white/30 text-xs mt-0.5">
                  Your attendance has been updated to Present
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Rejected regularization */}
        {regStatus === "rejected" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mx-5 mb-5"
          >
            <div className="bg-red-500/[0.06] border border-red-500/20 rounded-2xl px-5 py-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-red-500/15 flex items-center justify-center flex-shrink-0">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="w-4 h-4"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </div>
              <div>
                <p className="text-red-400 font-semibold text-sm">
                  Regularization Rejected
                </p>
                {today.regularization?.adminRemark && (
                  <p className="text-white/30 text-xs mt-0.5">
                    "{today.regularization.adminRemark}"
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Home Tab ──────────────────────────────────────────────────────────────────
function HomeTab({
  today,
  onClockIn,
  onClockOut,
  clocking,
  geo,
  records,
  announcements,
  onRegularize,
}) {
  return (
    <div className="space-y-4">
      <ClockWidget
        today={today}
        onClockIn={onClockIn}
        onClockOut={onClockOut}
        clocking={clocking}
        geo={geo}
        onRegularize={onRegularize}
      />

      {records.length > 0 && (
        <div>
          <p className="text-white/25 text-[10px] uppercase tracking-widest mb-3 px-1">
            This Month
          </p>
          <StatCards records={records} />
        </div>
      )}

      {announcements.length > 0 && (
        <div>
          <p className="text-white/25 text-[10px] uppercase tracking-widest mb-3 px-1">
            Announcements
          </p>
          <div className="space-y-2">
            {announcements.slice(0, 3).map((ann, i) => (
              <motion.div
                key={ann.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="bg-[#0d1220] border border-white/[0.07] rounded-2xl px-5 py-4"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      className="w-3.5 h-3.5"
                    >
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium">
                      {ann.title}
                    </p>
                    <p className="text-white/40 text-xs mt-0.5 line-clamp-2">
                      {ann.content}
                    </p>
                    <p className="text-white/20 text-[10px] mt-1.5">
                      {timeAgo(ann.createdAt)}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Records Tab ───────────────────────────────────────────────────────────────
function RecordsTab({ records, month, setMonth, year, loading, onRegularize }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-white font-semibold">Attendance Records</p>
        <select
          value={month}
          onChange={(e) => setMonth(Number(e.target.value))}
          className="bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500/40 transition-all"
          style={{ colorScheme: "dark" }}
        >
          {MONTHS.map((m, i) => (
            <option key={i} value={i + 1}>
              {m} {year}
            </option>
          ))}
        </select>
      </div>

      <StatCards records={records} />

      <div className="mt-4 bg-[#0d1220] border border-white/[0.07] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-5 h-5 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
          </div>
        ) : records.length === 0 ? (
          <div className="flex items-center justify-center h-40">
            <p className="text-white/20 text-sm">
              No records for {MONTHS[month - 1]}
            </p>
          </div>
        ) : (
          <div>
            {records.map((r, i) => {
              const hours = calcHours(r.checkIn, r.checkOut);
              const s = STATUS[r.status] || STATUS.present;
              const canReg = r.status === "half_day" && !r.regularization;
              const regStatus = r.regularization?.status;
              return (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.02 }}
                  className="px-5 py-4 border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="text-center min-w-[36px] flex-shrink-0">
                        <p className="text-white/60 text-sm font-semibold">
                          {new Date(r.date).toLocaleDateString("en-IN", {
                            day: "numeric",
                          })}
                        </p>
                        <p className="text-white/25 text-[10px]">
                          {new Date(r.date).toLocaleDateString("en-IN", {
                            month: "short",
                          })}
                        </p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium border ${s.bg} ${s.text} ${s.border}`}
                          >
                            <span className={`w-1 h-1 rounded-full ${s.dot}`} />
                            {s.label}
                          </span>
                          {regStatus === "pending" && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-sky-500/10 text-sky-400 border border-sky-500/20">
                              Reg. Pending
                            </span>
                          )}
                          {regStatus === "approved" && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              Reg. Approved
                            </span>
                          )}
                          {regStatus === "rejected" && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-red-500/10 text-red-400 border border-red-500/20">
                              Reg. Rejected
                            </span>
                          )}
                        </div>
                        {(r.checkIn || r.checkOut) && (
                          <p className="text-white/25 text-[10px] font-mono">
                            {r.checkIn || "—"} → {r.checkOut || "—"}
                            {hours && (
                              <span className="text-amber-400/60 ml-1.5">
                                · {hours}
                              </span>
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                    {canReg && (
                      <button
                        onClick={() => onRegularize(r)}
                        className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-400 text-[10px] font-semibold transition-all"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          className="w-3 h-3"
                        >
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                        Request
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Profile Tab ───────────────────────────────────────────────────────────────
function ProfileTab({ user, onUpdate }) {
  const [form, setForm] = useState({
    name: user.name || "",
    subject: user.subject || "",
  });
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [msg, setMsg] = useState(null);
  const inputCls =
    "w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 outline-none focus:border-amber-500/40 transition-all";
  const showMsg = (text, type = "success") => {
    setMsg({ text, type });
    setTimeout(() => setMsg(null), 3000);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      showMsg("Name is required", "error");
      return;
    }
    setSaving(true);
    try {
      await api.put(`/teachers/${user.teacherId}`, {
        name: form.name,
        subject: form.subject,
      });
      const stored = JSON.parse(localStorage.getItem("user") || "{}");
      localStorage.setItem(
        "user",
        JSON.stringify({ ...stored, name: form.name }),
      );
      onUpdate(form.name);
      showMsg("Profile updated successfully");
    } catch {
      showMsg("Failed to update", "error");
    } finally {
      setSaving(false);
    }
  };

  const handlePw = async () => {
    if (!pwForm.current || !pwForm.next) {
      showMsg("All fields required", "error");
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      showMsg("Passwords don't match", "error");
      return;
    }
    if (pwForm.next.length < 6) {
      showMsg("Min 6 characters", "error");
      return;
    }
    setSavingPw(true);
    try {
      await api.put("/auth/change-password", {
        currentPassword: pwForm.current,
        newPassword: pwForm.next,
      });
      setPwForm({ current: "", next: "", confirm: "" });
      showMsg("Password changed");
    } catch (err) {
      showMsg(err.response?.data?.message || "Failed", "error");
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-[#0d1220] border border-white/[0.07] rounded-2xl p-6 flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400/20 to-orange-500/10 border border-amber-500/20 flex items-center justify-center flex-shrink-0">
          <span className="text-amber-400 text-2xl font-bold">
            {(user.name || "T").charAt(0).toUpperCase()}
          </span>
        </div>
        <div>
          <p className="text-white font-bold text-lg leading-tight">
            {user.name || "Teacher"}
          </p>
          <p className="text-white/40 text-sm mt-0.5">{user.email}</p>
          <span className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            Teacher
          </span>
        </div>
      </div>
      <AnimatePresence>
        {msg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`px-4 py-3 rounded-xl border text-sm flex items-center gap-2 ${msg.type === "error" ? "bg-red-500/10 border-red-500/20 text-red-400" : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"}`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${msg.type === "error" ? "bg-red-400" : "bg-emerald-400"}`}
            />
            {msg.text}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="bg-[#0d1220] border border-white/[0.07] rounded-2xl p-6 space-y-4">
        <p className="text-white font-semibold text-sm">Edit Profile</p>
        {[
          { label: "Full Name", key: "name", ph: "Your full name" },
          { label: "Subject", key: "subject", ph: "e.g. Mathematics" },
        ].map((f) => (
          <div key={f.key}>
            <label className="text-white/30 text-[10px] uppercase tracking-widest mb-1.5 block">
              {f.label}
            </label>
            <input
              className={inputCls}
              placeholder={f.ph}
              value={form[f.key]}
              onChange={(e) =>
                setForm((p) => ({ ...p, [f.key]: e.target.value }))
              }
            />
          </div>
        ))}
        <div>
          <label className="text-white/30 text-[10px] uppercase tracking-widest mb-1.5 block">
            Email
          </label>
          <input
            className={`${inputCls} opacity-40 cursor-not-allowed`}
            value={user.email}
            disabled
          />
          <p className="text-white/15 text-xs mt-1">Email cannot be changed</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-semibold text-sm transition-all active:scale-[0.98]"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
      <div className="bg-[#0d1220] border border-white/[0.07] rounded-2xl p-6 space-y-4">
        <p className="text-white font-semibold text-sm">Change Password</p>
        {[
          { label: "Current Password", key: "current", ph: "••••••••" },
          { label: "New Password", key: "next", ph: "Min 6 characters" },
          {
            label: "Confirm Password",
            key: "confirm",
            ph: "Re-enter new password",
          },
        ].map((f) => (
          <div key={f.key}>
            <label className="text-white/30 text-[10px] uppercase tracking-widest mb-1.5 block">
              {f.label}
            </label>
            <input
              type="password"
              className={inputCls}
              placeholder={f.ph}
              value={pwForm[f.key]}
              onChange={(e) =>
                setPwForm((p) => ({ ...p, [f.key]: e.target.value }))
              }
            />
          </div>
        ))}
        <button
          onClick={handlePw}
          disabled={savingPw}
          className="w-full py-3 rounded-xl bg-white/[0.05] hover:bg-white/10 disabled:opacity-50 text-white font-semibold text-sm border border-white/10 transition-all active:scale-[0.98]"
        >
          {savingPw ? "Changing..." : "Change Password"}
        </button>
      </div>
    </div>
  );
}

// ── Tabs ──────────────────────────────────────────────────────────────────────
const TABS = [
  {
    id: "home",
    label: "Home",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-5 h-5"
      >
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
  },
  {
    id: "records",
    label: "Attendance",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-5 h-5"
      >
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
  },
  {
    id: "profile",
    label: "Profile",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-5 h-5"
      >
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
];

// ── Main ──────────────────────────────────────────────────────────────────────
export default function TeacherPortal() {
  const navigate = useNavigate();
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "{}"),
  );
  const [activeTab, setActiveTab] = useState("home");
  const [today, setToday] = useState(null);
  const [records, setRecords] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clocking, setClocking] = useState(false);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year] = useState(new Date().getFullYear());
  const [toast, setToast] = useState(null);
  const [regTarget, setRegTarget] = useState(null);
  const [geo, setGeo] = useState({
    inZone: false,
    distance: 0,
    loading: true,
    error: null,
  });

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const checkLocation = () => {
    setGeo((p) => ({ ...p, loading: true, error: null }));
    if (!navigator.geolocation) {
      setGeo({
        inZone: false,
        distance: 0,
        loading: false,
        error: "Location not supported",
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const dist = haversineDistance(
          pos.coords.latitude,
          pos.coords.longitude,
          SCHOOL_LAT,
          SCHOOL_LNG,
        );
        setGeo({
          inZone: dist <= ALLOWED_RADIUS_METERS,
          distance: dist,
          loading: false,
          error: null,
        });
      },
      (err) => {
        setGeo({
          inZone: false,
          distance: 0,
          loading: false,
          error:
            err.code === 1
              ? "Location permission denied"
              : "Could not get location",
        });
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  useEffect(() => {
    checkLocation();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [todayRes, recordsRes, annRes] = await Promise.all([
        api.get("/attendance/my/today"),
        api.get("/attendance/my", { params: { month, year } }),
        api.get("/announcements").catch(() => ({ data: [] })),
      ]);
      setToday(todayRes.data);
      setRecords(recordsRes.data);
      setAnnouncements(annRes.data);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [month]);

  const handleClockIn = async () => {
    if (!geo.inZone) {
      showToast("You must be within school premises to clock in", "warn");
      return;
    }
    setClocking(true);
    try {
      await api.post("/attendance/clock-in");
      showToast("Clocked in successfully!");
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to clock in", "error");
    } finally {
      setClocking(false);
    }
  };

  const handleClockOut = async () => {
    if (!geo.inZone) {
      showToast("You must be within school premises to clock out", "warn");
      return;
    }
    setClocking(true);
    try {
      const { data } = await api.post("/attendance/clock-out");
      if (data.markedAs === "half_day") {
        showToast(
          data.message || "Marked as Half Day — less than 8 hours",
          "warn",
        );
      } else {
        showToast("Clocked out — full day completed!");
      }
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to clock out", "error");
    } finally {
      setClocking(false);
    }
  };

  const handleRegularizeToday = () => {
    if (today) setRegTarget(today);
  };
  const handleRegularizeRecord = (record) => setRegTarget(record);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#080c14]">
      {/* Navbar */}
      <div className="sticky top-0 z-30 bg-[#0a0f1a]/95 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="max-w-lg mx-auto px-5 h-[58px] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-[10px]">GV</span>
            </div>
            <div>
              <p className="text-white text-sm font-semibold leading-tight">
                {user.name || "Teacher"}
              </p>
              <p className="text-white/25 text-[10px]">Teacher Portal</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.07] text-white/25 hover:text-red-400 hover:border-red-500/20 text-xs transition-all"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="w-3 h-3"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Sign out
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-lg mx-auto px-5 py-5 pb-28">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
          >
            {activeTab === "home" && (
              <HomeTab
                today={today}
                onClockIn={handleClockIn}
                onClockOut={handleClockOut}
                clocking={clocking}
                geo={{ ...geo, refresh: checkLocation }}
                records={records}
                announcements={announcements}
                onRegularize={handleRegularizeToday}
              />
            )}
            {activeTab === "records" && (
              <RecordsTab
                records={records}
                month={month}
                setMonth={setMonth}
                year={year}
                loading={loading}
                onRegularize={handleRegularizeRecord}
              />
            )}
            {activeTab === "profile" && (
              <ProfileTab
                user={{ ...user }}
                onUpdate={(name) => setUser((p) => ({ ...p, name }))}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom tabs */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-[#0a0f1a]/95 backdrop-blur-xl border-t border-white/[0.06]">
        <div className="max-w-lg mx-auto px-2 flex items-center justify-around py-2">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col items-center gap-1 px-8 py-2 rounded-xl transition-all duration-200 ${active ? "text-amber-400" : "text-white/20 hover:text-white/40"}`}
              >
                {active && (
                  <motion.div
                    layoutId="tab-pill"
                    className="absolute inset-0 bg-amber-500/10 rounded-xl border border-amber-500/20"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{tab.icon}</span>
                <span className="relative z-10 text-[10px] font-medium">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Regularization modal */}
      <AnimatePresence>
        {regTarget && (
          <RegModal
            attendance={regTarget}
            onSuccess={() => {
              loadAll();
              showToast(
                "Regularization request submitted — admin will review it",
              );
            }}
            onClose={() => setRegTarget(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && <Toast message={toast.message} type={toast.type} />}
      </AnimatePresence>
    </div>
  );
}
