import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/auth/Login";

import AuthorLayout from "./layouts/AuthorLayout";
import AuthorDashboard from "./pages/author/Dashboard";
import MyBooks from "./pages/author/Books";
import MyTickets from "./pages/author/Tickets";
import NewTicket from "./pages/author/NewTicket";
import AuthorTicketDetail from "./pages/author/TicketDetail";

import AdminLayout from "./layouts/AdminLayout";
import AdminDashboard from "./pages/admin/Dashboard";
import TicketQueue from "./pages/admin/TicketQueue";
import AdminTicketDetail from "./pages/admin/TicketDetail";

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "ADMIN" ? "/admin/dashboard" : "/author/dashboard"} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<Login />} />

          <Route
            path="/author"
            element={
              <ProtectedRoute role="AUTHOR">
                <AuthorLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<AuthorDashboard />} />
            <Route path="books" element={<MyBooks />} />
            <Route path="tickets" element={<MyTickets />} />
            <Route path="tickets/new" element={<NewTicket />} />
            <Route path="tickets/:id" element={<AuthorTicketDetail />} />
          </Route>

          <Route
            path="/admin"
            element={
              <ProtectedRoute role="ADMIN">
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="tickets" element={<TicketQueue />} />
            <Route path="tickets/:id" element={<AdminTicketDetail />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
