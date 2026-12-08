import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  Bell,
  Moon,
  Sun,
  BookOpen,
  UserPlus,
  FileText,
  Megaphone,
  Clock,
  Menu,
  Layers,
} from "lucide-react";
import useTheme from "../../hooks/useTheme";
import { supabase } from "../../services/supabase";
import { ROUTES } from "../../constants/routes";
import { useAuth } from "../../store/AuthContext";
import useDebounce from "../../hooks/useDebounce";

const QUICK_ACTIONS = [
  { key: "student", label: "Add Student", icon: UserPlus, to: ROUTES.students },
  { key: "course", label: "New Course", icon: BookOpen, to: ROUTES.courses },
  { key: "assignment", label: "New Assignment", icon: FileText, to: ROUTES.assignments },
  { key: "announcement", label: "Notice / Announcement", icon: Megaphone, to: ROUTES.announcements },
  { key: "cms", label: "New CMS Page", icon: Layers, to: ROUTES.cms },
];

export default function Topbar({ onOpenMenu, showQuickAdd = true }) {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const debouncedQuery = useDebounce(searchQuery.trim(), 250);
  const quickAddRef = useRef(null);
  const notifRef = useRef(null);
  const searchRef = useRef(null);

  const isAdmin = user?.role === "admin";

  // Menus ke bahar click karne par band
  useEffect(() => {
    const onClick = (e) => {
      if (quickAddRef.current && !quickAddRef.current.contains(e.target)) setQuickAddOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  // Live Global Search
  useEffect(() => {
    let alive = true;
    if (!debouncedQuery || !supabase) {
      setSearchResults([]);
      return;
    }

    async function runSearch() {
      setSearching(true);
      try {
        const pattern = `%${debouncedQuery}%`;
        const queries = [
          supabase
            .from("courses")
            .select("id, code, title")
            .or(`code.ilike.${pattern},title.ilike.${pattern}`)
            .limit(4),
          supabase
            .from("announcements")
            .select("id, title")
            .ilike("title", pattern)
            .limit(4),
        ];

        if (isAdmin) {
          queries.push(
            supabase
              .from("students")
              .select("id, name, student_code")
              .or(`name.ilike.${pattern},student_code.ilike.${pattern}`)
              .limit(4),
            supabase
              .from("teachers")
              .select("id, name, dept")
              .ilike("name", pattern)
              .limit(4)
          );
        }

        const results = await Promise.all(queries);
        if (!alive) return;

        const items = [];
        for (const c of results[0].data ?? []) {
          items.push({
            id: `c-${c.id}`,
            label: `${c.code} - ${c.title}`,
            tag: "Course",
            to: isAdmin ? ROUTES.courses : ROUTES.portalCourses,
          });
        }
        for (const a of results[1].data ?? []) {
          items.push({
            id: `a-${a.id}`,
            label: a.title,
            tag: "Notice",
            to: isAdmin ? ROUTES.announcements : ROUTES.portalNotices,
          });
        }
        if (isAdmin) {
          for (const s of results[2]?.data ?? []) {
            items.push({
              id: `s-${s.id}`,
              label: `${s.name} (${s.student_code})`,
              tag: "Student",
              to: ROUTES.students,
            });
          }
          for (const t of results[3]?.data ?? []) {
            items.push({
              id: `t-${t.id}`,
              label: `${t.name} · ${t.dept}`,
              tag: "Teacher",
              to: ROUTES.teachers,
            });
          }
        }
        setSearchResults(items);
      } catch {
        if (alive) setSearchResults([]);
      } finally {
        if (alive) setSearching(false);
      }
    }

    runSearch();
    return () => { alive = false; };
  }, [debouncedQuery, isAdmin]);

  // Notifications: sirf database se (table na ho to khali)
  useEffect(() => {
    if (!supabase) return;
    let alive = true;

    async function load() {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, title, message, created_at, read")
        .order("created_at", { ascending: false })
        .limit(10);
      if (!error && alive) setNotifications(data ?? []);
    }
    load();

    const channel = supabase
      .channel("notifications-live-" + Math.random().toString(36).slice(2))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, (payload) => {
        setNotifications((prev) => [payload.new, ...prev]);
      })
      .subscribe();

    return () => {
      alive = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await supabase?.from("notifications").update({ read: true }).eq("read", false);
  };

  const runAction = (action) => {
    setQuickAddOpen(false);
    navigate(action.to, { state: { openAdd: true } });
  };

  const iconBtn =
    "relative flex size-9 items-center justify-center rounded-xl border border-stone-200/80 bg-white/90 text-stone-600 shadow-sm backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:bg-stone-50 hover:text-stone-900 active:scale-95 dark:border-white/10 dark:bg-[#1a1d26] dark:text-stone-300 dark:hover:bg-white/10 dark:hover:text-white";

  return (
    <header className="flex w-full items-center justify-between gap-2.5 py-1">
      <div className="flex flex-1 items-center gap-2">
        {onOpenMenu && (
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            className={`${iconBtn} lg:hidden`}
          >
            <Menu size={17} />
          </button>
        )}

        <div className="relative w-full max-w-[260px]" ref={searchRef}>
          <label className="group flex h-9 w-full items-center gap-2 rounded-xl border border-stone-200/80 bg-white/80 px-3 shadow-sm backdrop-blur-md transition-all duration-200 hover:border-stone-300 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15 dark:border-white/10 dark:bg-[#1a1d26]">
            <Search size={15} className="shrink-0 text-stone-400 group-focus-within:text-brand" />
            <input
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search campus..."
              className="w-full bg-transparent text-xs font-medium text-ink outline-none placeholder:text-stone-400 dark:text-stone-100 dark:placeholder:text-stone-500"
            />
          </label>

          {searchOpen && debouncedQuery && (
            <div className="absolute left-0 top-full z-50 mt-1.5 w-72 overflow-hidden rounded-2xl border border-stone-200/90 bg-white/95 p-1.5 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#151720]/95">
              {searching ? (
                <p className="px-3 py-3 text-xs text-stone-400">Searching...</p>
              ) : searchResults.length === 0 ? (
                <p className="px-3 py-3 text-xs text-stone-500 dark:text-stone-400">
                  No results found for "{debouncedQuery}".
                </p>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery("");
                      navigate(item.to);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-stone-700 transition hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-white/10"
                  >
                    <span className="truncate">{item.label}</span>
                    <span className="shrink-0 rounded-md bg-brand/15 px-1.5 py-0.5 text-[10px] font-bold text-brand">
                      {item.tag}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Quick Add (Admin) */}
        {showQuickAdd && isAdmin && (
          <div className="relative" ref={quickAddRef}>
            <button
              type="button"
              onClick={() => setQuickAddOpen((o) => !o)}
              className="flex h-9 items-center gap-1.5 rounded-xl bg-brand px-3 text-xs font-bold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-95"
            >
              <Plus size={15} strokeWidth={2.5} className={`transition-transform duration-200 ${quickAddOpen ? "rotate-45" : ""}`} />
              <span className="hidden sm:inline">Quick Add</span>
            </button>

            {quickAddOpen && (
              <div className="absolute right-0 top-full z-50 mt-1.5 w-56 overflow-hidden rounded-2xl border border-stone-200/90 bg-white/95 p-1.5 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#151720]/95">
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-stone-400 dark:text-stone-500">
                  Quick Actions
                </div>
                {QUICK_ACTIONS.map((a) => {
                  const Icon = a.icon;
                  return (
                    <button
                      key={a.key}
                      type="button"
                      onClick={() => runAction(a)}
                      className="group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-stone-700 transition-all hover:bg-stone-100 hover:text-brand dark:text-stone-300 dark:hover:bg-white/10 dark:hover:text-brand"
                    >
                      <Icon size={15} className="text-stone-400 group-hover:text-brand" />
                      <span>{a.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button type="button" onClick={() => setNotifOpen((o) => !o)} className={iconBtn} aria-label="Notifications">
            <Bell size={16} />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-brand ring-2 ring-white dark:ring-[#1a1d26]" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-stone-200/90 bg-white/95 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#151720]/95">
              <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3 dark:border-white/10">
                <h4 className="text-xs font-bold text-stone-900 dark:text-white">
                  Notifications {unreadCount > 0 && <span className="text-brand">({unreadCount} new)</span>}
                </h4>
                {unreadCount > 0 && (
                  <button type="button" onClick={markAllRead} className="text-[11px] font-semibold text-brand hover:underline">
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-72 divide-y divide-stone-100 overflow-y-auto dark:divide-white/[0.06]">
                {notifications.length === 0 ? (
                  <p className="py-8 text-center text-xs text-stone-500 dark:text-stone-400">No notifications yet.</p>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className={`flex items-start gap-3 p-3 ${!n.read ? "bg-orange-50/50 dark:bg-brand/[0.04]" : ""}`}>
                      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${!n.read ? "bg-brand" : "bg-transparent"}`} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-stone-900 dark:text-white">{n.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-stone-500 dark:text-stone-400">{n.message}</p>
                        <span className="mt-1 flex items-center gap-1 text-[10px] text-stone-400">
                          <Clock size={11} />
                          {new Date(n.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Theme */}
        <button type="button" onClick={toggle} className={iconBtn} aria-label="Toggle theme">
          {theme === "dark" ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}
