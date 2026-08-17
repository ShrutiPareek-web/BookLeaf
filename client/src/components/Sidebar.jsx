import { NavLink } from "react-router-dom";

export default function Sidebar({ links, brand }) {
  return (
    <aside className="w-60 bg-white border-r border-slate-200 h-screen sticky top-0 flex flex-col shrink-0">
      <div className="px-5 py-5 border-b border-slate-100">
        <p className="font-bold text-lg text-brand-600">BookLeaf</p>
        <p className="text-xs text-slate-400">{brand}</p>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `block px-3 py-2 rounded-lg text-sm font-medium ${
                isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-50"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
