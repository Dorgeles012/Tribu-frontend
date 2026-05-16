import React from "react";
import { Outlet } from "react-router-dom";
import { Menu } from "lucide-react";
import { useSelector } from "react-redux";
import Sidebar from "../components/Sidebar.jsx";
import Loading from "../components/Loading.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";

const Layout = () => {
  const currentUser = useSelector((state) => state.user.value);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [isCollapsed, setIsCollapsed] = usePersistentState(
    "tribu.sidebar.collapsed",
    false
  );

  if (!currentUser) {
    return <Loading />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        isCollapsed={isCollapsed}
        toggleCollapsed={() => setIsCollapsed((prev) => !prev)}
      />

      <div
        className={`min-h-screen transition-[padding-left] duration-300 ${
          isCollapsed ? "lg:pl-24" : "lg:pl-72"
        }`}
      >
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="fixed right-4 top-4 z-30 inline-flex rounded-2xl border border-slate-200 bg-white p-3 text-slate-700 shadow-sm transition hover:bg-slate-100 lg:hidden"
          aria-label="Ouvrir la sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>

        <main className="min-h-screen">
          <Outlet />
        </main>
      </div>

      {mobileOpen && (
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          aria-label="Fermer le menu"
        />
      )}
    </div>
  );
};

export default Layout;
