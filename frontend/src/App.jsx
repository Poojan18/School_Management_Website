import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import PublicLayout from "./components/layout/PublicLayout";
import AdminLayout from "./components/layout/AdminLayout";
import Home from "./pages/public/Home";
import Login from "./pages/Login";
import Dashboard from "./pages/admin/Dashboard";
import Teachers from "./pages/admin/Teachers";
import Attendance from "./pages/admin/Attendance";
import AttendanceReport from "./pages/admin/AttendanceReport";
import Leaves from "./pages/admin/Leaves";
import Announcements from "./pages/admin/Announcements";
import Regularization from "./pages/admin/Regularization";
import TeacherPortal from "./pages/teacher/TeacherPortal";

function ProtectedRoute({ children, role }) {
  const token = localStorage.getItem("token");
  if (!token) return <Navigate to="/login" replace />;
  if (role) {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    if ((user.role || "").toUpperCase() !== role.toUpperCase())
      return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
        </Route>

        <Route path="/login" element={<Login />} />

        <Route
          path="/portal"
          element={
            <ProtectedRoute role="TEACHER">
              <TeacherPortal />
            </ProtectedRoute>
          }
        />

        <Route
          element={
            <ProtectedRoute role="ADMIN">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/teachers" element={<Teachers />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/attendance/report" element={<AttendanceReport />} />
          <Route path="/leaves" element={<Leaves />} />
          <Route path="/announcements" element={<Announcements />} />
          <Route path="/regularization" element={<Regularization />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
