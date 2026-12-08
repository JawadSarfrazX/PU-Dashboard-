import { Link } from "react-router-dom";
import Card from "../../../components/ui/Card";
import usePortalData from "../hooks/usePortalData";
import { useAuth } from "../../../store/AuthContext";
import { ROUTES } from "../../../constants/routes";

function Stat({ label, value, hint }) {
  return (
    <Card>
      <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">{label}</p>
      <p className="mt-2 text-3xl font-extrabold text-ink dark:text-white">{value}</p>
      {hint && <p className="mt-1 text-[11px] text-stone-400">{hint}</p>}
    </Card>
  );
}

function fmt(d) {
  if (!d) return "No date";
  return new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export default function PortalPage() {
  const { user } = useAuth();
  const { courses, attendance, assignments, notices, events, feesSummary, loading } = usePortalData(user);
  const isTeacher = user?.role === "teacher";

  if (loading) {
    return <p className="py-10 text-center text-stone-500">Loading overview...</p>;
  }

  const totalStudents = courses.reduce((s, c) => s + (c.students ?? 0), 0);

  return (
    <div className="space-y-4">
      <Card>
        <h1 className="text-xl font-bold text-ink dark:text-white">Welcome back, {user?.name}</h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          {isTeacher ? "Here is a quick look at your teaching dashboard." : "Here is a quick look at your academic progress."}
        </p>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={isTeacher ? "Courses Teaching" : "Enrolled Courses"} value={courses.length} />
        {isTeacher ? (
          <>
            <Stat label="Total Students" value={totalStudents} />
            <Stat label="Upcoming Assignments" value={assignments.length} />
            <Stat label="Notices" value={notices.length} />
          </>
        ) : (
          <>
            <Stat label="Attendance" value={attendance.percent != null ? `${attendance.percent}%` : "—"} hint={`${attendance.total} classes recorded`} />
            <Stat label="Pending Assignments" value={assignments.length} />
            <Stat label="Fees Pending" value={feesSummary.pending} hint={`Paid: ${feesSummary.paid}`} />
          </>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-ink dark:text-white">Latest Notices</h2>
            <Link to={ROUTES.portalNotices} className="text-xs font-semibold text-brand">View all</Link>
          </div>
          {notices.length === 0 ? (
            <p className="py-4 text-sm text-stone-500">No notices yet.</p>
          ) : (
            <ul className="space-y-3">
              {notices.map((n) => (
                <li key={n.id} className="rounded-xl bg-stone-100/70 p-3 dark:bg-white/[0.05]">
                  <p className="text-sm font-semibold text-ink dark:text-white">{n.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-stone-500 dark:text-stone-400">{n.message}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-ink dark:text-white">Upcoming Events</h2>
            <Link to={ROUTES.portalNotices} className="text-xs font-semibold text-brand">View all</Link>
          </div>
          {events.length === 0 ? (
            <p className="py-4 text-sm text-stone-500">No upcoming events.</p>
          ) : (
            <ul className="space-y-3">
              {events.map((e) => (
                <li key={e.id} className="rounded-xl bg-stone-100/70 p-3 dark:bg-white/[0.05]">
                  <p className="text-sm font-semibold text-ink dark:text-white">{e.title}</p>
                  <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                    {fmt(e.event_date)}{e.location ? ` · ${e.location}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}