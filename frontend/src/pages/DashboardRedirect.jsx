import { Navigate } from "react-router-dom";
import { getSession } from "../utils/session";

export default function DashboardRedirect() {
  const session = getSession();

  if (!session) return <Navigate to="/login" replace />;
  if (session.role === "DATA_OWNER") return <Navigate to="/dashboard/owner" replace />;
  if (session.role === "USER") return <Navigate to="/dashboard/user" replace />;
  if (session.role === "ADMIN") return <Navigate to="/dashboard/admin" replace />;

  return <Navigate to="/login" replace />;
}
