import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Award,
  BookOpen,
  CalendarCheck,
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Megaphone,
  X,
} from "lucide-react";
import { useAuth } from "../../../store/AuthContext";
import { ROUTES } from "../../../constants/routes";
import Topbar from "../../../components/layout/Topbar";
import ChatWidget from "../../chat/components/ChatWidget";

const STUDENT_ITEMS = [
  { label: "Overview", to: ROUTES.portal, icon: LayoutDashboard, end: true },
  { label: "My Courses", to: ROUTES.portalCourses, icon: BookOpen },
  { label: "Assignments", to: ROUTES.portalAssignments, icon: FileText },
  { label: "Attendance & Results", to: ROUTES.portalAcademics, icon: Award },
  { label: "Student Services", to: ROUTES.portalServices, icon: LifeBuoy },
  { label: "Notices & Events", to: ROUTES.portalNotices, icon: Megaphone },
  { label: "Campus CMS", to: ROUTES.portalCms, icon: Layers },
];

const TEACHER_ITEMS = [
  { label: "Overview", to: ROUTES.portal, icon: LayoutDashboard, end: true },
  { label: "My Courses", to: ROUTES.portalCourses, icon: BookOpen },
  { label: "Attendance", to: ROUTES.portalAttendance, icon: CalendarCheck },
  { label: "Results", to: ROUTES.portalResults, icon: Award },
  { label: "Assignments", to: ROUTES.portalAssignments, icon: FileText },
  { label: "Notices & Events", to: ROUTES.portalNotices, icon: Megaphone },
  { label: "Campus CMS", to: ROUTES.portalCms, icon: Layers },
];

function initials(name = "") {
  const letters = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  return letters || "?";
}

function PortalSidebarContent({ items, user, logout, onNavigate }) {
  const linkClass = ({ isActive }) =>
    `group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all duration-200 ${
      isActive
        ? "bg-ink text-white shadow-md shadow-black/10 dark:bg-white/15"
        : "text-stone-600 hover:translate-x-1 hover:bg-stone-100/80 dark:text-stone-400 dark:hover:bg-white/[0.06]"
    }`;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-2 py-2">
        <span className="flex size-9 items-center justify-center rounded-xl bg-brand text-white shadow-md shadow-brand/30">
          <GraduationCap size={20} strokeWidth={2.2} />
        </span>
        <div className="flex flex-col">
          <span className="text-base font-extrabold tracking-tight text-ink dark:text-white">PUPC-Manage system</span>
          <span className="text-[10px] font-medium capitalize text-stone-400">{user?.role} Portal</span>
        </div>
      </div>

      <nav className="mt-4 flex-1 space-y-1 overflow-y-auto pr-1">
        {items.map(({ label, to, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate} className={linkClass}>
            {({ isActive }) => (
              <>
                <span
                  className={`absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand transition-all duration-300 ${
                    isActive ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0"
                  }`}
                />
                <Icon size={16} className={isActive ? "text-brand" : "text-stone-400"} />
                <span className="truncate">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-3 flex items-center gap-2.5 rounded-2xl border border-stone-200/70 bg-stone-100/80 p-2.5 dark:border-white/10 dark:bg-white/[0.05]">
        <div className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-orange-600 text-[11px] font-bold text-white">
          {initials(user?.name)}
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-xs font-bold text-ink dark:text-white">{user?.name}</p>
          <p className="truncate text-[10px] capitalize text-stone-400">{user?.role}</p>
        </div>
        <button
          onClick={logout}
          aria-label="Log out"
          title="Sign out"
          className="flex size-7 items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 dark:hover:text-red-400"
        >
          <LogOut size={14} />
        </button>
      </div>
    </div>
  );
}

export default function PortalLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const items = user?.role === "teacher" ? TEACHER_ITEMS : STUDENT_ITEMS;

  return (
    <div className="app-shell relative min-h-screen w-full overflow-x-hidden bg-stone-100 transition-colors duration-300 dark:bg-[#0c0d11]">
      <div className="pointer-events-none fixed -top-40 left-1/4 h-[500px] w-[500px] rounded-full bg-orange-400/15 blur-[120px] dark:bg-orange-500/10" />
      <div className="pointer-events-none fixed top-1/2 -right-32 h-[450px] w-[450px] rounded-full bg-amber-400/10 blur-[130px] dark:bg-amber-500/[0.07]" />

      <div className="relative z-10 mx-auto flex max-w-[1440px] gap-3 p-2.5 sm:gap-4 sm:p-4 md:p-5 lg:gap-5">
        {/* Desktop sidebar */}
        <aside className="anim-fade-up sticky top-4 hidden h-[calc(100vh-2rem)] w-60 shrink-0 flex-col rounded-3xl border border-stone-200/80 bg-white/80 p-3.5 shadow-xl backdrop-blur-xl lg:flex dark:border-white/10 dark:bg-[#13151b]/80">
          <PortalSidebarContent items={items} user={user} logout={logout} />
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 flex bg-black/50 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <aside
              className="relative flex h-full w-64 flex-col border-r border-stone-200 bg-white p-3.5 shadow-2xl dark:border-white/10 dark:bg-[#13151b]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="absolute right-3 top-4 rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 dark:hover:bg-white/10"
              >
                <X size={16} />
              </button>
              <PortalSidebarContent
                items={items}
                user={user}
                logout={logout}
                onNavigate={() => setMobileOpen(false)}
              />
            </aside>
          </div>
        )}

        <main className="flex min-w-0 flex-1 flex-col space-y-3.5 sm:space-y-4">
          <Topbar onOpenMenu={() => setMobileOpen(true)} showQuickAdd={false} />
          <div key={location.pathname} className="flex-1 animate-in fade-in duration-300">
            <Outlet />
          </div>
        </main>
      </div>

      <ChatWidget />
    </div>
  );
}