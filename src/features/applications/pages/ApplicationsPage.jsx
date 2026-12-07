import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";
import Input from "../../../components/ui/Input";
import useRealtimeRefresh from "../../../hooks/useRealtimeRefresh";
import { formatDate } from "../../../utils/helpers";
import {
  STAGES,
  getApplications,
  addApplication,
  updateApplicationStage,
  deleteApplication,
} from "../services/applications.service";

const selectClass =
  "h-11 w-full rounded-xl border border-stone-200 bg-stone-100 px-3.5 text-sm outline-none ring-1 ring-transparent focus:border-brand focus:ring-brand/20 dark:border-white/10 dark:bg-[#1e2330] dark:text-stone-100";

const tone = {
  applied: "bg-stone-200 text-stone-700 dark:bg-white/10 dark:text-stone-300",
  interviewed: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  admitted: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
  enrolled: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
};

export default function ApplicationsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ applicant_name: "", stage: "applied" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load(silent = false) {
    if (!silent) setLoading(true);
    try {
      setRows(await getApplications());
    } catch (err) {
      setError(err.message || "Unable to load applications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useRealtimeRefresh(["applications"], () => load(true));

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (stageFilter !== "all" && r.stage !== stageFilter) return false;
        return (r.applicant_name ?? "").toLowerCase().includes(query.toLowerCase());
      }),
    [rows, query, stageFilter]
  );

  const counts = useMemo(
    () => Object.fromEntries(STAGES.map((s) => [s.key, rows.filter((r) => r.stage === s.key).length])),
    [rows]
  );

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await addApplication(form);
      setOpen(false);
      setForm({ applicant_name: "", stage: "applied" });
      await load(true);
    } catch (err) {
      setError(err.message || "Unable to add applicant.");
    } finally {
      setBusy(false);
    }
  }

  async function changeStage(id, stage) {
    setError("");
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, stage } : r)));
    try {
      await updateApplicationStage(id, stage);
    } catch (err) {
      setError(err.message || "Unable to update stage.");
      await load(true);
    }
  }

  async function remove(r) {
    if (!window.confirm(`Delete applicant ${r.applicant_name || ""}?`)) return;
    setError("");
    try {
      await deleteApplication(r.id);
      setRows((prev) => prev.filter((x) => x.id !== r.id));
    } catch (err) {
      setError(err.message || "Unable to delete applicant.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STAGES.map((s) => (
          <Card key={s.key} className="anim-fade-up">
            <p className="text-xs text-stone-500 dark:text-stone-400">{s.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-ink dark:text-white">{counts[s.key] ?? 0}</p>
          </Card>
        ))}
      </div>

      <Card>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-bold">Admissions</h1>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="h-10 rounded-full border border-stone-200 bg-stone-100 px-3 text-xs font-semibold outline-none dark:border-white/10 dark:bg-white/[0.06] dark:text-stone-200"
            >
              <option value="all">All stages</option>
              {STAGES.map((s) => (
                <option key={s.key} value={s.key}>{s.label}</option>
              ))}
            </select>
            <label className="flex h-10 items-center gap-2 rounded-full bg-stone-100 px-4 dark:bg-white/[0.06]">
              <Search size={15} className="text-stone-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search applicants"
                className="bg-transparent text-sm outline-none dark:text-stone-100"
              />
            </label>
            <Button
              onClick={() => {
                setError("");
                setOpen(true);
              }}
            >
              <Plus size={16} /> Add applicant
            </Button>
          </div>
        </div>

        {error && !open && <p className="mb-4 text-sm text-red-600 dark:text-red-400">{error}</p>}

        {loading ? (
          <p className="py-10 text-center text-stone-500">Loading applications...</p>
        ) : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-stone-500 dark:text-stone-400">
            {rows.length === 0
              ? "No applicants yet. Click Add applicant, and the Admissions Funnel on the dashboard will update live."
              : "No matching applicants found."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-xs uppercase tracking-wide text-stone-500 dark:border-white/10 dark:text-stone-400">
                  <th className="pb-2 font-semibold">Applicant</th>
                  <th className="pb-2 font-semibold">Applied on</th>
                  <th className="pb-2 font-semibold">Stage</th>
                  <th className="pb-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-b border-stone-100 last:border-0 hover:bg-stone-50 dark:border-white/5 dark:hover:bg-white/[0.04]">
                    <td className="py-3 font-semibold text-ink dark:text-white">{r.applicant_name || "—"}</td>
                    <td className="py-3 text-stone-600 dark:text-stone-300">{r.created_at ? formatDate(r.created_at) : "—"}</td>
                    <td className="py-3">
                      <select
                        value={r.stage}
                        onChange={(e) => changeStage(r.id, e.target.value)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold outline-none ${tone[r.stage] || tone.applied}`}
                      >
                        {STAGES.map((s) => (
                          <option key={s.key} value={s.key} className="text-ink">{s.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3">
                      <div className="flex justify-end">
                        <button
                          onClick={() => remove(r)}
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
        )}

        <Modal open={open} title="Add applicant" onClose={() => setOpen(false)}>
          <form onSubmit={submit} className="space-y-4">
            <Input
              id="app-name"
              label="Applicant name"
              required
              value={form.applicant_name}
              onChange={(e) => setForm({ ...form, applicant_name: e.target.value })}
            />
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Stage</span>
              <select
                value={form.stage}
                onChange={(e) => setForm({ ...form, stage: e.target.value })}
                className={selectClass}
              >
                {STAGES.map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>
            </label>
            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            <Button type="submit" variant="brand" className="w-full" disabled={busy}>
              {busy ? "Saving..." : "Save applicant"}
            </Button>
          </form>
        </Modal>
      </Card>
    </div>
  );
}