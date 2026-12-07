import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Layers, LifeBuoy, Megaphone, Pencil } from "lucide-react";
import Card from "../../../components/ui/Card";
import usePortalData from "../hooks/usePortalData";
import EditProfileModal from "../components/EditProfileModal";
import { useAuth } from "../../../store/AuthContext";
import { ROUTES } from "../../../constants/routes";

function Stat({ label, value, sub }) {
  return (
    <div className="anim-fade-up rounded-2xl bg-stone-50 p-4 ring-1 ring-black/5 transition-all duration-300 hover:-translate-y-1 dark:bg-white/[0.04] dark:ring-white/10">
      <p className="text-xs text-stone-500 dark:text-stone-400">{label}</p>
      <p className="mt-1 text-xl font-extrabold text-ink dark:text-white">{value ?? "—"}</p>
      {sub && <p className="mt-0.5 text-[11px] text-stone-400">{sub}</p>}
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <dt className="text-xs text-stone-500 dark:text-stone-400">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-ink dark:text-white">{value || "—"}</dd>
    </div>
  );
}

export default function PortalPage() {
  const { user, refreshProfile } = useAuth();
  const { record, courses, attendance, results, assignments, notices, events, feesSummary, loading, reload } =
    usePortalData(user);
  const [editing, setEditing] = useState(false);
  const isTeacher = user.role === "teacher";
  const firstName = user.name?.split(" ")[0] ?? "";

  if (loading) {
    return <Card><p className="py-10 text-center text-stone-500">Loading...</p></Card>;
  }

  if (!record) {
    return (
      <Card>
        <p className="py-10 text-center text-stone-500">
          Your profile record was not found. Please contact the administrator.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="anim-fade-up overflow-hidden bg-gradient-to-br from-stone-800 to-stone-950 text-white dark:from-stone-800 dark:to-stone-950">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-white/60">Welcome back</p>
            <h1 className="mt-1 text-3xl font-extrabold">{firstName}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand/20 px-3 py-1 text-xs font-semibold capitalize text-orange-300">
                {user.role}
              </span>
              <span className="text-xs text-white/60">{record.dept}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {!isTeacher && (
              <Link
                to={ROUTES.portalServices}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-2 text-xs font-bold text-white shadow transition hover:bg-orange-600"
              >
                <LifeBuoy size={14} /> Student Services
              </Link>
            )}
            <Link
              to={ROUTES.portalCms}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/20"
            >
              <Layers size={14} /> Campus Guides (CMS)
            </Link>
          </div>
        </div>
      </Card>

      {/* Live Stats */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={isTeacher ? "Courses teaching" : "Enrolled courses"} value={String(courses.length)} />
        {isTeacher ? (
          <>
            <Stat label="Department" value={record.dept} />
            <Stat label="Assignments" value={String(assignments.length)} />
            <Stat label="Status" value="Active" />
          </>
        ) : (
          <>
            <Stat
              label="Attendance"
              value={attendance.percent != null ? `${attendance.percent}%` : "No records"}
              sub={attendance.total ? `${attendance.present + attendance.late}/${attendance.total} classes` : undefined}
            />
            <Stat label="Results Logged" value={String(results.length)} sub={`Semester ${record.semester}`} />
            <Stat
              label="Pending Fees"
              value={`Rs ${feesSummary.pending.toLocaleString()}`}
              sub={`Paid: Rs ${feesSummary.paid.toLocaleString()}`}
            />
          </>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Profile details */}
        <Card className="anim-fade-up lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">Profile details</h2>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-white transition hover:bg-orange-600"
            >
              <Pencil size={12} /> Edit
            </button>
          </div>
          <dl className="grid grid-cols-2 gap-4">
            <Field label="Full name" value={user.name} />
            <Field label="Login email" value={user.email} />
            <Field label="Department" value={record.dept} />
            <Field label="Phone" value={record.phone} />
            {!isTeacher && (
              <>
                <Field label="Student ID" value={record.student_code} />
                <Field label="Semester" value={String(record.semester)} />
                <Field label="Status" value={record.status} />
                <Field label="Joined" value={record.joined} />
              </>
            )}
            <div className="col-span-2">
              <Field label="Address" value={record.address} />
            </div>
            <div className="col-span-2">
              <Field label="About me" value={record.bio} />
            </div>
          </dl>
        </Card>

        {/* Courses preview */}
        <Card className="anim-fade-up lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">{isTeacher ? "Courses you teach" : "Your courses"}</h2>
            {courses.length > 0 && (
              <Link to={ROUTES.portalCourses} className="text-xs font-semibold text-brand hover:underline">
                View all
              </Link>
            )}
          </div>

          {courses.length === 0 ? (
            <p className="py-8 text-center text-sm text-stone-500 dark:text-stone-400">
              No courses have been assigned yet.
            </p>
          ) : (
            <div className="space-y-2">
              {courses.slice(0, 4).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-3 rounded-2xl bg-stone-50 p-3 ring-1 ring-black/5 transition-all duration-300 hover:translate-x-1 dark:bg-white/[0.04] dark:ring-white/10"
                >
                  <span className="rounded-lg bg-ink px-2 py-1 text-[11px] font-bold text-white">{c.code}</span>
                  <span className="flex-1 truncate text-sm font-semibold text-ink dark:text-white">{c.title}</span>
                  {c.teacher?.name && <span className="text-xs text-stone-500">{c.teacher.name}</span>}
                  {isTeacher && typeof c.students === "number" && (
                    <span className="text-xs text-stone-500">{c.students} students</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Notices & Upcoming Events */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="anim-fade-up">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold">
              <Megaphone size={16} className="text-brand" /> Latest Notices
            </h2>
            <Link to={ROUTES.portalNotices} className="text-xs font-semibold text-brand hover:underline">
              View all
            </Link>
          </div>
          {notices.length === 0 ? (
            <p className="py-6 text-center text-xs text-stone-500 dark:text-stone-400">No notices posted yet.</p>
          ) : (
            <div className="space-y-2">
              {notices.map((n) => (
                <div key={n.id} className="rounded-2xl bg-stone-50 p-3 ring-1 ring-black/5 dark:bg-white/[0.04] dark:ring-white/10">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-ink dark:text-white">{n.title}</p>
                    <span className="text-[10px] text-stone-400">
                      {n.course?.code || "Campus"}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-stone-600 dark:text-stone-300">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="anim-fade-up">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold">
              <CalendarDays size={16} className="text-brand" /> Upcoming Events
            </h2>
            <Link to={ROUTES.portalNotices} className="text-xs font-semibold text-brand hover:underline">
              See calendar
            </Link>
          </div>
          {events.length === 0 ? (
            <p className="py-6 text-center text-xs text-stone-500 dark:text-stone-400">No upcoming events scheduled yet.</p>
          ) : (
            <div className="space-y-2">
              {events.map((ev) => (
                <div key={ev.id} className="flex items-center justify-between gap-3 rounded-2xl bg-stone-50 p-3 ring-1 ring-black/5 dark:bg-white/[0.04] dark:ring-white/10">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink dark:text-white">{ev.title}</p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {ev.location || "Campus"} · {ev.category || "Event"}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-brand/15 px-2.5 py-1 text-[11px] font-bold text-orange-700 dark:text-orange-300">
                    {ev.event_date ? new Date(ev.event_date).toLocaleDateString() : "TBA"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <EditProfileModal
        open={editing}
        onClose={() => setEditing(false)}
        user={user}
        record={record}
        isTeacher={isTeacher}
        onSaved={async () => {
          await refreshProfile();
          reload();
        }}
      />
    </div>
  );
}