import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

const LINKS = [
  { to: "/admin/dashboard", label: "Dashboard", end: true },
  { to: "/admin/tickets", label: "Ticket Queue" },
];

const TITLES = {
  "/admin/dashboard": "Admin Dashboard",
  "/admin/tickets": "Ticket Queue",
};

export default function AdminLayout() {
  const location = useLocation();
  const title =
    TITLES[location.pathname] || (location.pathname.includes("/tickets/") ? "Ticket Details" : "BookLeaf Admin");

  return (
    <div className="flex">
      <Sidebar links={LINKS} brand="Admin Portal" />
      <div className="flex-1 min-h-screen">
        <Header title={title} />
        <main className="p-6 max-w-7xl mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
