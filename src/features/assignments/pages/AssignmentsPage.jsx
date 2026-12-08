import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { Inbox, Plus, Search, Trash2 } from "lucide-react";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";
import Input from "../../../components/ui/Input";
import { useAuth } from "../../../store/AuthContext";
import { getMyCourses } from "../../../services/academic.service";
import { getAssignments, addAssignment, deleteAssignment } from "../services/assignments.service";
import SubmissionsModal from "../components/SubmissionsModal";

const selectClass =
  "h-11 w-full rounded-xl border border-stone-200 bg-stone-100 px-3.5 text-sm outline-none ring-1 ring-transparent focus:border-brand focus:ring-brand/20 dark:border-white/10 dark:bg-[#1e2330] dark:text-stone-100";
const EMPTY = { course_id: "", title: "", due_date: "" };

export default function AssignmentsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [rows, setRows] = useState([]);
  const [courses, setCourses] = useState([]);
  const [query, setQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState(null);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [a, c] = await Promise.all([getAssignments(), getMyCourses(user)]);
      const allowedIds = new Set(c.map((course) => course.id));
      const scoped = user.role === "admin" ? a : a.filter((item) => allowedIds.has(item.course_id));
      setRows(scoped);
      setCourses(c);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.role]);

  // Quick Add se aaye to form khul jaye
  useEffect(() => {
    if (location.state?.openAdd) {
      setForm(EMPTY);
      setError("");
      setOpen(true);
    }
  }, [location.state]);

  const filtered = useMemo(
    () =>
      rows.filter((a) => {
        if (courseFilter !== "all" && a.course_id !== courseFilter) return false;
        return `${a.title} ${a.course?.code ?? ""} ${a.course?.title ?? ""}`
          .toLowerCase()
          .includes(query.toLowerCase());
      }),
    [rows, query, courseFilter]
  );

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await addAssignment(form);
      setOpen(false);
      setForm(EMPTY);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(a) {
    if (!window.confirm(`Delete assignment "${a.title}"?`)) return;
    try {
      await deleteAssignment(a.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Card>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">Assignments</h1>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="h-10 rounded-full border border-stone-200 bg-stone-100 px-3 text-xs font-semibold outline-none dark:border-white/10 dark:bg-white/[0.06] dark:text-stone-200"
          >
            <option value="all">All courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.code}</option>
            ))}
          </select>
          <label className="flex h-10 items-center gap-2 rounded-full bg-stone-100 px-4 dark:bg-white/[0.06]">
            <Search size={15} className="text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search assignments"
              className="bg-transparent text-sm outline-none dark:text-stone-100"
            />
          </label>
          <Button onClick={() => { setForm(EMPTY); setError(""); setOpen(true); }}>
            <Plus size={16} /> New assignment
          </Button>
        </div>
      </div>

      {error && <p className="mb-4 text-sm text-red-600 dark:text-red-400">{error}</p>}

      {loading ? (
        <p className="py-10 text-center text-stone-500">Loading...</p>
      ) : filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-stone-500 dark:text-stone-400">
          {rows.length === 0 ? "No assignments created yet." : "No matching assignments found."}
        </p>
      ) : (
        <div className="space-y-2">
          {filtered.map((a) => (
            <div key={a.id} className="flex items-center gap-3 rounded-2xl bg-stone-50 p-4 ring-1 ring-black/5 dark:bg-white/[0.04] dark:ring-white/10">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink dark:text-white">{a.title}</p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {a.course?.code ?? "—"} · Due: {a.due_date || "Not set"}
                </p>
              </div>
              <button onClick={() => setViewing(a)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand/15 px-3 text-xs font-bold text-orange-700 hover:bg-brand/25 dark:text-orange-300">
                <Inbox size={14} /> Submissions
              </button>
              <button onClick={() => remove(a)} aria-label="Delete" className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 dark:hover:text-red-400">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      <SubmissionsModal assignment={viewing} onClose={() => setViewing(null)} />

      <Modal open={open} title="New assignment" onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Course</span>
            <select required value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })} className={selectClass}>
              <option value="" disabled>Select a course</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.code} - {c.title}</option>
              ))}
            </select>
          </label>
          <Input id="as-title" label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Input id="as-due" type="date" label="Due date (optional)" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Saving..." : "Save assignment"}</Button>
        </form>
      </Modal>
    </Card>
  );
}