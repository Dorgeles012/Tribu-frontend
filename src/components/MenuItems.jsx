import React from "react";
import { menuItemsData } from "../assets/assets";
import { NavLink } from "react-router-dom";

const MenuItems = ({ isCollapsed, onNavigate }) => {
  return (
    <nav className="space-y-1 px-3 text-sm font-medium text-slate-600">
      {menuItemsData.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          onClick={onNavigate}
          title={label}
          className={({ isActive }) =>
            `flex items-center rounded-2xl px-4 py-3 transition ${
              isCollapsed ? "justify-center" : "gap-3"
            } ${isActive ? "bg-slate-900 text-white shadow-sm" : "hover:bg-slate-100"}`
          }
        >
          <Icon className="h-5 w-5 shrink-0" />
          {!isCollapsed && <span>{label}</span>}
        </NavLink>
      ))}
    </nav>
  );
};

export default MenuItems;
