import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

const LINKS = [
  { to: "/author/dashboard", label: "Dashboard", end: true },
  { to: "/author/books", label: "My Books" },
  { to: "/author/tickets", label: "My Tickets" },
  { to: "/author/tickets/new", label: "Create Ticket" },
];

const TITLES = {
  "/author/dashboard": "Dashboard",
  "/author/books": "My Books",
  "/author/tickets": "My Tickets",
  "/author/tickets/new": "Create Support Ticket",
};

export default function AuthorLayout() {
  const location = useLocation();
  const title =
    TITLES[location.pathname] || (location.pathname.includes("/tickets/") ? "Ticket Details" : "BookLeaf");

  return (
    <div className="flex">
      <Sidebar links={LINKS} brand="Author Portal" />
      <div className="flex-1 min-h-screen">
        <Header title={title} />
        <main className="p-6 max-w-6xl mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
