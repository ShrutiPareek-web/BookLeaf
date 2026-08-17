import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Spinner } from "./Feedback";

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();

  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) {
    // logged in, but wrong portal -> send them to their own dashboard
    return <Navigate to={user.role === "ADMIN" ? "/admin/dashboard" : "/author/dashboard"} replace />;
  }
  return children;
}
