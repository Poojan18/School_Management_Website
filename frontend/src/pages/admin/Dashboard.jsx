import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";
import api from "../../lib/api";

function StatCard({ label, value, sub, icon, accent, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className="bg-[#0d1220] border border-white/[0.07] rounded-2xl p-5 flex flex-col gap-3"
    >
      <div className="flex items-start justify-between">
        <p className="text-white/40 text-xs font-medium uppercase tracking-wide">{label}</p>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${accent}`}>
          {icon}
        </div>
      </div>
      <div>
        <p className="text-3xl font-bold text-white tracking-tight">
          {value ?? <span className="text-white/20">—</span>}
        </p>
        {sub && <p className="text-white/30 text-xs mt-1">{sub}</p>}
      </div>
    </motion.div>
  );
}

function AttendanceDonut({ data }) {
  const total = Object.values(data).reduce((a, b) => a + b, 0);
  if (total === 0) return (
    <div className="flex items-center justify-center h-32">
      <p className="text-white/20 text-sm">No attendance recorded today</p>
    </div>
  );
  const segments = [
    { key: "present",  label: "Present",  color: "#10b981", value: data.present  || 0 },
    { key: "absent",   label: "Absent",   color: "#ef4444", value: data.absent   || 0 },
    { key: "half_day", label: "Half Day", color: "#f59e0b", value: data.half_day || 0 },
    { key: "on_leave", label: "On Leave", color: "#6366f1", value: data.on_leave || 0 },
  ];
  const r = 40, cx = 60, cy = 60, stroke = 14;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex items-center gap-6">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth={stroke}/>
        {segments.map((seg) => {
          const pct = seg.value / total;
          const dash = pct * circumference;
          const gap = circumference - dash;
          const cur = offset;
          offset += dash;
          return (
            <circle key={seg.key} cx={cx} cy={cy} r={r} fill="none"
              stroke={seg.color} strokeWidth={stroke}
              strokeDasharray={`${dash} ${gap}`} strokeDashoffset={-cur}
              style={{ transform: "rotate(-90deg)", transformOrigin: "60px 60px" }}
            />
          );
        })}
        <text x={cx} y={cy - 4} textAnchor="middle" fill="white" fontSize="18" fontWeight="700">{total}</text>
        <text x={cx} y={cy + 12} textAnchor="middle" fill="rgba(255,255,255,0.3)" fontSize="9">TOTAL</text>
      </svg>
      <div className="flex flex-col gap-2">
        {segments.map(seg => (
          <div key={seg.key} className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: seg.color }} />
            <span className="text-white/40 text-xs">{seg.label}</span>
            <span className="text-white/80 text-xs font-medium ml-auto pl-3">{seg.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0d1220] border border-white/10 rounded-xl px-3 py-2 text-xs">
      <p className="text-white/40 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }} className="font-medium">{p.name}: {p.value}</p>
      ))}
    </div>
  );
}

function actionLabel(action) {
  const map = {
    TEACHER_CREATED: "Added a new teacher",
    TEACHER_UPDATED: "Updated teacher profile",
    TEACHER_DELETED: "Removed a teacher",
    LEAVE_APPROVED:  "Approved a leave request",
    LEAVE_REJECTED:  "Rejected a leave request",
  };
  return map[action] || action;
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function Dashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/dashboard/stats")
      .then(r => setStats(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const chartData = (() => {
    if (!stats?.monthAttendance) return [];
    const byDate = {};
    stats.monthAttendance.forEach(({ date, status, _count }) => {
      const d = new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      if (!byDate[d]) byDate[d] = { date: d, Present: 0, Absent: 0 };
      if (status === "present") byDate[d].Present += _count.status;
      if (status === "absent")  byDate[d].Absent  += _count.status;
    });
    return Object.values(byDate).slice(-14);
  })();

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8"
      >
        <div>
          <p className="text-white/30 text-xs mb-1">{today}</p>
          <h1 className="text-xl font-bold text-white">
            Good {greeting},{" "}
            <span className="text-amber-400">{user.name?.split(" ")[0] || "Admin"}</span>
          </h1>
        </div>
        <Link
          to="/teachers"
          className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-black text-sm font-semibold px-4 py-2.5 rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-amber-500/20 self-start sm:self-auto"
        >
          + Add Teacher
        </Link>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Teachers"  delay={0.05} value={loading ? null : stats?.totalTeachers}  sub="All departments"    accent="bg-amber-500/10"   icon={<svg viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeLinecap="round" className="w-4 h-4"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>}/>
        <StatCard label="Active Staff"    delay={0.1}  value={loading ? null : stats?.activeTeachers}  sub="Currently active"  accent="bg-emerald-500/10" icon={<svg viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="1.5" strokeLinecap="round" className="w-4 h-4"><polyline points="20 6 9 17 4 12"/></svg>}/>
        <StatCard label="Pending Leaves"  delay={0.15} value={loading ? null : stats?.pendingLeaves}   sub="Awaiting approval" accent="bg-violet-500/10"  icon={<svg viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="1.5" strokeLinecap="round" className="w-4 h-4"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>}/>
        <StatCard label="Present Today"   delay={0.2}  value={loading ? null : stats?.todayAttendance?.present} sub={`Absent: ${stats?.todayAttendance?.absent ?? 0}`} accent="bg-sky-500/10" icon={<svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" className="w-4 h-4"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>}/>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.25 }} className="lg:col-span-2 bg-[#0d1220] border border-white/[0.07] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="text-white font-semibold text-sm">Attendance Trend</p>
              <p className="text-white/30 text-xs mt-0.5">Last 14 days</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-white/40"><span className="w-2 h-2 rounded-full bg-emerald-400 inline-block"/>Present</span>
              <span className="flex items-center gap-1.5 text-white/40"><span className="w-2 h-2 rounded-full bg-red-400 inline-block"/>Absent</span>
            </div>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gPresent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="gAbsent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.15}/><stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false}/>
                <XAxis dataKey="date" tick={{ fill: "rgba(255,255,255,0.25)", fontSize: 11 }} axisLine={false} tickLine={false}/>
                <YAxis tick={{ fill: "rgba(255,255,255,0.25)", fontSize: 11 }} axisLine={false} tickLine={false}/>
                <Tooltip content={<ChartTooltip />}/>
                <Area type="monotone" dataKey="Present" stroke="#10b981" strokeWidth={2} fill="url(#gPresent)" dot={false}/>
                <Area type="monotone" dataKey="Absent"  stroke="#ef4444" strokeWidth={2} fill="url(#gAbsent)"  dot={false}/>
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[180px] flex items-center justify-center">
              <p className="text-white/20 text-sm">No attendance data yet — start marking attendance</p>
            </div>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }} className="bg-[#0d1220] border border-white/[0.07] rounded-2xl p-5">
          <p className="text-white font-semibold text-sm mb-1">Today's Summary</p>
          <p className="text-white/30 text-xs mb-5">{new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
          {stats?.todayAttendance ? <AttendanceDonut data={stats.todayAttendance} /> : <div className="h-32 flex items-center justify-center"><p className="text-white/20 text-sm">No data</p></div>}
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.35 }} className="lg:col-span-2 bg-[#0d1220] border border-white/[0.07] rounded-2xl p-5">
          <p className="text-white font-semibold text-sm mb-5">Recent Activity</p>
          {stats?.recentActivity?.length > 0 ? (
            <div>
              {stats.recentActivity.map((log, i) => (
                <motion.div key={log.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.04 }} className="flex items-start gap-3 py-3 border-b border-white/[0.04] last:border-0">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-amber-400 text-[10px] font-bold uppercase">{(log.actor?.email || "S").charAt(0)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white/70 text-xs">{actionLabel(log.action)}</p>
                    <p className="text-white/25 text-[10px] mt-0.5">{log.actor?.email}</p>
                  </div>
                  <span className="text-white/20 text-[10px] flex-shrink-0">{timeAgo(log.createdAt)}</span>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="h-40 flex items-center justify-center">
              <p className="text-white/20 text-sm">No activity yet</p>
            </div>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.4 }} className="bg-[#0d1220] border border-white/[0.07] rounded-2xl p-5">
          <p className="text-white font-semibold text-sm mb-5">Quick Actions</p>
          <div className="space-y-2">
            {[
              { label: "Add Teacher",        to: "/teachers",      color: "text-amber-400",   bg: "bg-amber-500/10"  },
              { label: "Mark Attendance",    to: "/attendance",    color: "text-emerald-400", bg: "bg-emerald-500/10"},
              { label: "Review Leaves",      to: "/leaves",        color: "text-violet-400",  bg: "bg-violet-500/10" },
              { label: "Post Announcement",  to: "/announcements", color: "text-sky-400",     bg: "bg-sky-500/10"    },
            ].map((action, i) => (
              <motion.div key={action.to} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.45 + i * 0.05 }}>
                <Link to={action.to} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/[0.04] transition-colors group">
                  <div className={`w-8 h-8 rounded-lg ${action.bg} flex items-center justify-center flex-shrink-0`}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`w-3.5 h-3.5 ${action.color}`}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  </div>
                  <span className="text-white/50 text-sm group-hover:text-white/80 transition-colors">{action.label}</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="w-3.5 h-3.5 text-white/20 ml-auto group-hover:text-white/40 transition-all"><polyline points="9 18 15 12 9 6"/></svg>
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
