import { BookOpen, KeyRound, Pencil, Trash2, UserPlus } from "lucide-react";
import { formatDate } from "../../../utils/helpers";

const tone = {
  Active: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  Graduating: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
  "On leave": "bg-stone-200 text-stone-700 dark:bg-white/10 dark:text-stone-300",
};

export default function StudentTable({ rows, onEdit, onDelete, onEnroll, onResetPassword, onCreateLogin }) {
  if (!rows.length) {
    return (
      <p className="py-10 text-center text-sm text-stone-500 dark:text-stone-400">
        No students found. Try adjusting your search or filter.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-stone-200 text-xs uppercase tracking-wide text-stone-500 dark:border-white/10 dark:text-stone-400">
            <th className="pb-2 font-semibold">Student</th>
            <th className="pb-2 font-semibold">Department</th>
            <th className="pb-2 font-semibold">Semester</th>
            <th className="pb-2 font-semibold">Joined</th>
            <th className="pb-2 font-semibold">Login</th>
            <th className="pb-2 font-semibold">Status</th>
            <th className="pb-2 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr
              key={s.dbId || s.id}
              className="border-b border-stone-100 last:border-0 hover:bg-stone-50 dark:border-white/5 dark:hover:bg-white/[0.04]"
            >
              <td className="py-3">
                <p className="font-semibold text-ink dark:text-white">{s.name}</p>
                <p className="text-xs text-stone-500 dark:text-stone-400">{s.id}</p>
              </td>
              <td className="py-3 text-stone-600 dark:text-stone-300">{s.dept}</td>
              <td className="py-3 text-stone-600 dark:text-stone-300">Sem {s.semester}</td>
              <td className="py-3 text-stone-600 dark:text-stone-300">
                {s.joined ? formatDate(s.joined) : "—"}
              </td>
              <td className="py-3">
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                    s.profile_id
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                      : "bg-stone-100 text-stone-500 dark:bg-white/10 dark:text-stone-400"
                  }`}
                >
                  {s.profile_id ? "Linked" : "No account"}
                </span>
              </td>
              <td className="py-3">
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${tone[s.status] || tone.Active}`}>
                  {s.status}
                </span>
              </td>
              <td className="py-3">
                <div className="flex justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onEnroll(s)}
                    title="Manage enrolled courses"
                    aria-label="Enroll courses"
                    className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-brand dark:hover:bg-white/10"
                  >
                    <BookOpen size={15} />
                  </button>
                  {!s.profile_id && (
                    <button
                      type="button"
                      onClick={() => onCreateLogin(s)}
                      title="Create login account"
                      aria-label="Create login"
                      className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-brand dark:hover:bg-white/10"
                    >
                      <UserPlus size={15} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onResetPassword(s)}
                    disabled={!s.profile_id}
                    title={s.profile_id ? "Reset password" : "No login account linked"}
                    aria-label="Reset password"
                    className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 disabled:opacity-30 dark:hover:bg-white/10"
                  >
                    <KeyRound size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(s)}
                    aria-label="Edit"
                    className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 dark:hover:bg-white/10"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(s)}
                    aria-label="Delete"
                    className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}