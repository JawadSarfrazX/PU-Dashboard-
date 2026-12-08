import { useEffect, useRef, useState } from "react";
import { Download, FileText, Trash2, Upload, CheckCircle2, Clock, AlertTriangle } from "lucide-react";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import { useAuth } from "../../../store/AuthContext";
import {
  ACCEPT,
  getStudentAssignments,
  openFile,
  removeSubmission,
  submitAssignment,
  validateFile,
} from "../services/submissions.service";

const fmtSize = (b) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round((b || 0) / 1024)} KB`);
const today = () => new Date().toISOString().slice(0, 10);

function statusOf(a) {
  if (a.submission) {
    const late = a.due_date && a.submission.submitted_at.slice(0, 10) > a.due_date;
    return late ? "late" : "submitted";
  }
  return a.due_date && a.due_date < today() ? "overdue" : "pending";
}

const BADGE = {
  submitted: { text: "Submitted", cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300", Icon: CheckCircle2 },
  late: { text: "Submitted late", cls: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300", Icon: AlertTriangle },
  pending: { text: "Pending", cls: "bg-stone-100 text-stone-600 dark:bg-white/10 dark:text-stone-300", Icon: Clock },
  overdue: { text: "Overdue", cls: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300", Icon: AlertTriangle },
};

function AssignmentRow({ a, student, onChanged, setError }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const status = statusOf(a);
  const { text, cls, Icon } = BADGE[status];

  function accept(f) {
    if (!f) return;
    const msg = validateFile(f);
    if (msg) {
      setError(msg);
      return;
    }
    setError("");
    setFile(f);
  }

  function pick(e) {
    accept(e.target.files?.[0]);
    e.target.value = "";
  }

  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    accept(e.dataTransfer.files?.[0]);
  }

  function onPaste(e) {
    const f = e.clipboardData?.files?.[0];
    if (f) {
      e.preventDefault();
      accept(f);
    }
  }

  async function upload() {
    setBusy(true);
    setError("");
    try {
      await submitAssignment({ assignment: a, student, file });
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      await onChanged();
    } catch (err) {
      setError(err.message || "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("Remove your submitted file?")) return;
    try {
      await removeSubmission(a.submission);
      await onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="rounded-2xl bg-stone-50 p-4 ring-1 ring-black/5 dark:bg-white/[0.04] dark:ring-white/10">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink dark:text-white">{a.title}</p>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
            {a.course?.code} · {a.course?.title} · Teacher: {a.course?.teacher?.name ?? "Not assigned"}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">Due: {a.due_date || "Not set"}</p>
        </div>
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${cls}`}>
          <Icon size={12} /> {text}
        </span>
      </div>

      {a.submission && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-white p-2.5 text-xs ring-1 ring-black/5 dark:bg-white/[0.05] dark:ring-white/10">
          <FileText size={14} className="text-brand" />
          <span className="min-w-0 flex-1 truncate font-medium dark:text-stone-200">
            {a.submission.file_name} · {fmtSize(a.submission.file_size)} · {new Date(a.submission.submitted_at).toLocaleString()}
          </span>
          <button onClick={() => openFile(a.submission.file_path, a.submission.file_name).catch((e) => setError(e.message))} className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 dark:hover:bg-white/10" aria-label="Download">
            <Download size={14} />
          </button>
          <button onClick={remove} className="rounded-lg p-1.5 text-stone-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15" aria-label="Remove">
            <Trash2 size={14} />
          </button>
        </div>
      )}

      <div
        tabIndex={0}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onPaste={onPaste}
        className={`mt-3 rounded-2xl border-2 border-dashed p-4 text-center outline-none transition-colors ${
          dragging
            ? "border-brand bg-brand/10"
            : "border-stone-300 bg-white/60 focus:border-brand dark:border-white/15 dark:bg-white/[0.03]"
        }`}
      >
        <input ref={inputRef} type="file" accept={ACCEPT} onChange={pick} className="hidden" id={`file-${a.id}`} />
        <Upload size={20} className="mx-auto text-stone-400" />
        <p className="mt-1 text-sm font-medium text-ink dark:text-white">
          Drag & drop your file here, or{" "}
          <label htmlFor={`file-${a.id}`} className="cursor-pointer font-semibold text-brand underline">
            browse
          </label>
        </p>
        <p className="text-[11px] text-stone-400">
          You can also click here and press Ctrl+V to paste a copied file · PDF, Word, PowerPoint · max 10 MB
        </p>
        {file && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <FileText size={14} className="text-brand" />
            <span className="max-w-[240px] truncate text-xs text-stone-600 dark:text-stone-300">{file.name} ({fmtSize(file.size)})</span>
            <Button variant="brand" onClick={upload} disabled={busy}>
              {busy ? "Uploading..." : a.submission ? "Replace submission" : "Submit assignment"}
            </Button>
            <button onClick={() => setFile(null)} className="text-xs text-stone-500 underline">Cancel</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function StudentAssignmentsPage() {
  const { user } = useAuth();
  const [state, setState] = useState({ student: null, rows: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    try {
      setState(await getStudentAssignments(user));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  return (
    <Card>
      <h1 className="text-xl font-bold">My Assignments</h1>
      <p className="mb-5 mt-1 text-xs text-stone-500 dark:text-stone-400">
        Upload your work as PDF, Word or PowerPoint (max 10 MB). It goes directly to the teacher of that course.
      </p>

      {error && <p className="mb-4 text-sm text-red-600 dark:text-red-400">{error}</p>}

      {loading ? (
        <p className="py-10 text-center text-stone-500">Loading...</p>
      ) : !state.student ? (
        <p className="py-10 text-center text-sm text-stone-500">Your student record was not found. Contact admin.</p>
      ) : state.rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-stone-500 dark:text-stone-400">No assignments yet for your enrolled courses.</p>
      ) : (
        <div className="space-y-3">
          {state.rows.map((a) => (
            <AssignmentRow key={a.id} a={a} student={state.student} onChanged={load} setError={setError} />
          ))}
        </div>
      )}
    </Card>
  );
}