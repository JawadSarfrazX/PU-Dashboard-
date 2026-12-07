import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { Plus, Search } from "lucide-react";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";
import Input from "../../../components/ui/Input";
import useDebounce from "../../../hooks/useDebounce";
import { DEPARTMENTS } from "../../../constants/departments";
import useStudents from "../hooks/useStudents";
import StudentTable from "../components/StudentTable";
import { getCourses } from "../../courses/services/courses.service";
import { getStudentCourseIds, syncStudentEnrollments } from "../services/students.service";
import { resetUserPassword, createUserAccount } from "../../admin/services/accounts.service";

const EMPTY = { name: "", dept: "", semester: "1", status: "Active", email: "", password: "" };
const STATUSES = ["Active", "Graduating", "On leave"];
const selectClass =
  "h-11 w-full rounded-xl border border-stone-200 bg-stone-100 px-3.5 text-sm outline-none ring-1 ring-transparent focus:border-brand focus:ring-brand/20 dark:border-white/10 dark:bg-[#1e2330] dark:text-stone-100";

export default function StudentsPage() {
  const location = useLocation();
  const { students, loading, error: loadError, reload, create, update, remove } = useStudents();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [modal, setModal] = useState(null); // null | "new" | student dbId
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Course Enrollment modal
  const [enrollStudent, setEnrollStudent] = useState(null);
  const [allCourses, setAllCourses] = useState([]);
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [enrollBusy, setEnrollBusy] = useState(false);

  // Existing student ke liye login banana
  const [linkFor, setLinkFor] = useState(null);
  const [linkForm, setLinkForm] = useState({ email: "", password: "" });

  // Password reset modal
  const [resetFor, setResetFor] = useState(null);
  const [newPass, setNewPass] = useState("");
  const [resetMsg, setResetMsg] = useState("");

  const q = useDebounce(query);

  useEffect(() => {
    if (location.state?.openAdd) {
      openNew();
    }
  }, [location.state]);

  const rows = useMemo(
    () =>
      students.filter((s) => {
        if (statusFilter !== "All" && s.status !== statusFilter) return false;
        return `${s.name} ${s.dept} ${s.id}`.toLowerCase().includes(q.toLowerCase());
      }),
    [students, q, statusFilter]
  );

  function openNew() {
    setForm(EMPTY);
    setError("");
    setModal("new");
  }

  function openEdit(s) {
    setForm({
      name: s.name,
      dept: s.dept,
      semester: String(s.semester ?? 1),
      status: s.status || "Active",
    });
    setError("");
    setModal(s.dbId);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (modal === "new") await create(form);
      else await update(modal, form);
      setModal(null);
      setForm(EMPTY);
    } catch (err) {
      setError(err.message || "Unable to save student.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(s) {
    if (!window.confirm(`Delete student ${s.name} (${s.id})?`)) return;
    setError("");
    try {
      await remove(s.dbId);
    } catch (err) {
      setError(err.message || "Unable to delete student.");
    }
  }

  async function openEnroll(s) {
    setEnrollStudent(s);
    setEnrollBusy(true);
    setError("");
    try {
      const [courses, enrolledIds] = await Promise.all([
        getCourses(),
        getStudentCourseIds(s.dbId),
      ]);
      setAllCourses(courses);
      setSelectedCourses(enrolledIds);
    } catch (err) {
      setError(err.message || "Unable to load courses.");
    } finally {
      setEnrollBusy(false);
    }
  }

  function toggleCourse(courseId) {
    setSelectedCourses((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  }

  async function saveEnrollments(e) {
    e.preventDefault();
    if (!enrollStudent) return;
    setEnrollBusy(true);
    setError("");
    try {
      await syncStudentEnrollments(enrollStudent.dbId, selectedCourses);
      setEnrollStudent(null);
    } catch (err) {
      setError(err.message || "Unable to save enrollments.");
    } finally {
      setEnrollBusy(false);
    }
  }

  function openLink(s) {
    setLinkFor(s);
    setLinkForm({ email: "", password: "" });
    setError("");
  }

  async function submitLink(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await createUserAccount({
        role: "student",
        record_id: linkFor.dbId,
        name: linkFor.name,
        dept: linkFor.dept,
        semester: linkFor.semester,
        email: linkForm.email,
        password: linkForm.password,
      });
      setLinkFor(null);
      await reload(true);
    } catch (err) {
      setError(err.message || "Unable to create login.");
    } finally {
      setBusy(false);
    }
  }

  function openReset(s) {
    setResetFor(s);
    setNewPass("");
    setResetMsg("");
  }

  async function submitReset(e) {
    e.preventDefault();
    setBusy(true);
    setResetMsg("");
    try {
      await resetUserPassword(resetFor.profile_id, newPass);
      setResetMsg("Password updated successfully. Share the new password with the student.");
      setNewPass("");
    } catch (err) {
      setResetMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">Students</h1>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-full border border-stone-200 bg-stone-100 px-3 text-xs font-semibold outline-none dark:border-white/10 dark:bg-white/[0.06] dark:text-stone-200"
          >
            <option value="All">All statuses</option>
            {STATUSES.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>

          <label className="flex h-10 items-center gap-2 rounded-full bg-stone-100 px-4 dark:bg-white/[0.06]">
            <Search size={15} className="text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search students"
              className="bg-transparent text-sm outline-none dark:text-stone-100"
            />
          </label>
          <Button onClick={openNew}>
            <Plus size={16} /> Add student
          </Button>
        </div>
      </div>

      {(error || loadError) && (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400">{error || loadError}</p>
      )}

      {loading ? (
        <p className="py-10 text-center text-stone-500">Loading students...</p>
      ) : (
        <StudentTable
          rows={rows}
          onEdit={openEdit}
          onDelete={handleDelete}
          onEnroll={openEnroll}
          onResetPassword={openReset}
          onCreateLogin={openLink}
        />
      )}

      {/* Add / Edit Student */}
      <Modal
        open={modal !== null}
        title={modal === "new" ? "Add student" : "Edit student"}
        onClose={() => setModal(null)}
      >
        <form onSubmit={submit} className="space-y-4">
          <Input
            id="st-name"
            label="Full name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Department</span>
            <select
              required
              value={form.dept}
              onChange={(e) => setForm({ ...form, dept: e.target.value })}
              className={selectClass}
            >
              <option value="" disabled>Select department</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Semester</span>
              <select
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
                className={selectClass}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>Semester {n}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Status</span>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={selectClass}
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </label>
          </div>
          {modal === "new" && (
            <>
              <Input
                id="st-email"
                type="email"
                label="Login email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <Input
                id="st-pass"
                type="password"
                label="Login password (minimum 6 characters)"
                minLength={6}
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </>
          )}
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <Button type="submit" variant="brand" className="w-full" disabled={busy}>
            {busy ? "Saving..." : "Save student"}
          </Button>
        </form>
      </Modal>

      {/* Course Enrollments Modal */}
      <Modal
        open={enrollStudent !== null}
        title={`Enrollments: ${enrollStudent?.name ?? ""}`}
        onClose={() => setEnrollStudent(null)}
      >
        <form onSubmit={saveEnrollments} className="space-y-4">
          {enrollBusy && allCourses.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone-500">Loading courses...</p>
          ) : allCourses.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone-500">
              No courses available yet. Create a course on the Courses page first.
            </p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {allCourses.map((c) => {
                const checked = selectedCourses.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl p-3 ring-1 transition ${
                      checked
                        ? "bg-brand/10 ring-brand/40"
                        : "bg-stone-50 ring-black/5 hover:bg-stone-100 dark:bg-white/[0.04] dark:ring-white/10"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCourse(c.id)}
                      className="size-4 accent-brand"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink dark:text-white">
                        {c.code} - {c.title}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        {c.teacher?.name ? `Teacher: ${c.teacher.name}` : "No teacher assigned"}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
          <Button type="submit" variant="brand" className="w-full" disabled={enrollBusy}>
            {enrollBusy ? "Saving..." : `Save enrollments (${selectedCourses.length})`}
          </Button>
        </form>
      </Modal>

      {/* Create login for existing student */}
      <Modal open={linkFor !== null} title={`Create login: ${linkFor?.name ?? ""}`} onClose={() => setLinkFor(null)}>
        <form onSubmit={submitLink} className="space-y-4">
          <Input id="sl-email" type="email" label="Login email" required value={linkForm.email} onChange={(e) => setLinkForm({ ...linkForm, email: e.target.value })} />
          <Input id="sl-pass" type="password" label="Password (minimum 6 characters)" minLength={6} required value={linkForm.password} onChange={(e) => setLinkForm({ ...linkForm, password: e.target.value })} />
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <Button type="submit" variant="brand" className="w-full" disabled={busy}>
            {busy ? "Creating..." : "Create login"}
          </Button>
        </form>
      </Modal>

      {/* Password reset */}
      <Modal
        open={resetFor !== null}
        title={`Password reset: ${resetFor?.name ?? ""}`}
        onClose={() => setResetFor(null)}
      >
        <form onSubmit={submitReset} className="space-y-4">
          <Input
            id="st-new-pass"
            type="password"
            label="New password (minimum 6 characters)"
            minLength={6}
            required
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
          />
          {resetMsg && <p className="text-sm text-stone-600 dark:text-stone-300">{resetMsg}</p>}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Updating..." : "Update password"}
          </Button>
        </form>
      </Modal>
    </Card>
  );
}