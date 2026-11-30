import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import LoginOwnerPage from "./pages/LoginOwnerPage";
import RegisterOwnerPage from "./pages/RegisterOwnerPage";
import DashboardRedirect from "./pages/DashboardRedirect";
import OwnerDashboardPage from "./pages/OwnerDashboardPage";
import UserDashboardPage from "./pages/UserDashboardPage";
import DatasetDetailPage from "./pages/DatasetDetailPage";
import ProfilePage from "./pages/ProfilePage";
import LoginAdminPage from "./pages/LoginAdminPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/login-owner" element={<LoginOwnerPage />} />
      <Route path="/register-owner" element={<RegisterOwnerPage />} />
      <Route path="/login-admin" element={<LoginAdminPage />} />
      <Route path="/dashboard" element={<DashboardRedirect />} />
      <Route path="/dashboard/owner" element={<OwnerDashboardPage />} />
      <Route path="/dashboard/user" element={<UserDashboardPage />} />
      <Route path="/dashboard/admin" element={<AdminDashboardPage />} />
      <Route path="/dataset/:id" element={<DatasetDetailPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
