import { useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";
import Modal from "../../../components/ui/Modal";
import { getSubmissionsForAssignment, openFile } from "../services/submissions.service";

const fmtSize = (b) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round((b || 0) / 1024)} KB`);

export default function SubmissionsModal({ assignment, onClose }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!assignment) return;
    setLoading(true);
    setError("");
    getSubmissionsForAssignment(assignment.id)
      .then(setRows)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [assignment]);

  return (
    <Modal open={!!assignment} title={`Submissions: ${assignment?.title ?? ""}`} onClose={onClose}>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      {loading ? (
        <p className="py-6 text-center text-stone-500">Loading...</p>
      ) : rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-stone-500">No student has submitted yet.</p>
      ) : (
        <div className="max-h-[60vh] space-y-2 overflow-y-auto">
          <p className="text-xs text-stone-500">{rows.length} submission(s)</p>
          {rows.map((s) => {
            const late = assignment.due_date && s.submitted_at.slice(0, 10) > assignment.due_date;
            return (
              <div key={s.id} className="flex items-center gap-3 rounded-xl bg-stone-50 p-3 ring-1 ring-black/5 dark:bg-white/[0.04] dark:ring-white/10">
                <FileText size={16} className="shrink-0 text-brand" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold dark:text-white">
                    {s.student?.name ?? "—"} <span className="text-xs font-normal text-stone-500">({s.student?.student_code})</span>
                  </p>
                  <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                    {s.file_name} · {fmtSize(s.file_size)} · {new Date(s.submitted_at).toLocaleString()}
                    {late && <span className="ml-1 font-bold text-amber-600">· Late</span>}
                  </p>
                </div>
                <button
                  onClick={() => openFile(s.file_path, s.file_name).catch((e) => setError(e.message))}
                  className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 dark:hover:bg-white/10"
                  aria-label="Download"
                >
                  <Download size={15} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}