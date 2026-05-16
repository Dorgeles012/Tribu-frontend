import React from "react";
import { assets } from "../assets/assets";
import MenuItems from "./MenuItems.jsx";
import { useNavigate, Link } from "react-router-dom";
import { CirclePlus, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { UserButton, useUser } from "@clerk/clerk-react";
import { useSelector } from "react-redux";

const Sidebar = ({
  mobileOpen,
  setMobileOpen,
  isCollapsed,
  toggleCollapsed,
}) => {
  const navigate = useNavigate();
  const { user: clerkUser } = useUser();
  const storeUser = useSelector((state) => state.user?.value);
  const user = storeUser || clerkUser || {};

  const fullName =
    user?.full_name ||
    clerkUser?.fullName ||
    [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ") ||
    "Utilisateur";

  const username =
    user?.username ||
    clerkUser?.username ||
    clerkUser?.primaryEmailAddress?.emailAddress?.split("@")[0] ||
    "username";

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 bg-white/95 shadow-xl backdrop-blur transition-all duration-300 ease-out lg:shadow-none ${
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      } ${isCollapsed ? "lg:w-24" : "lg:w-72"} lg:translate-x-0`}
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4">
        <button
          type="button"
          onClick={() => {
            navigate("/");
            setMobileOpen(false);
          }}
          className={`flex items-center gap-3 transition-all ${
            isCollapsed ? "lg:justify-center lg:w-full" : ""
          }`}
        >
          <img src={assets.fav} className="h-10 w-10 rounded-xl object-contain" alt="Tribu icon" />
          {!isCollapsed && <span className="text-lg font-semibold text-slate-900">Tribu</span>}
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleCollapsed}
            className="hidden rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 lg:inline-flex"
            aria-label={isCollapsed ? "Étendre la sidebar" : "Réduire la sidebar"}
            title={isCollapsed ? "Étendre la sidebar" : "Réduire la sidebar"}
          >
            {isCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 lg:hidden"
            aria-label="Fermer la sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between overflow-hidden py-4">
        <div className="space-y-4">
          <MenuItems
            isCollapsed={isCollapsed}
            onNavigate={() => setMobileOpen(false)}
          />

          <div className="px-3">
            <Link
              to="/create-post"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-3 text-sm font-medium text-white transition hover:shadow-lg ${
                isCollapsed ? "justify-center" : "gap-3"
              }`}
              title="Créer un post"
            >
              <CirclePlus className="h-5 w-5 shrink-0" />
              {!isCollapsed && <span>Nouveau post</span>}
            </Link>
          </div>
        </div>

        <div className="border-t border-slate-200 px-3 pt-4">
          <div
            className={`flex items-center rounded-2xl bg-slate-50 p-3 ${
              isCollapsed ? "justify-center" : "gap-3"
            }`}
          >
            <div className={`flex items-center ${isCollapsed ? "" : "gap-3"}`}>
              <div className="relative shrink-0">
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      userButtonAvatarBox: "h-10 w-10",
                    },
                  }}
                />
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{fullName}</p>
                  <p className="truncate text-xs text-slate-500">@{username}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
