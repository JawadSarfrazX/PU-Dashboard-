import { useEffect, useState } from "react";
import Modal from "../../../components/ui/Modal";
import Input from "../../../components/ui/Input";
import Button from "../../../components/ui/Button";
import { DEPARTMENTS } from "../../../constants/departments";
import { supabase } from "../../../services/supabase";

const fieldClass =
  "w-full rounded-xl bg-stone-100 px-3.5 py-2.5 text-sm outline-none ring-1 ring-transparent focus:ring-brand dark:bg-[#1e2330] dark:text-stone-100";

export default function EditProfileModal({ open, onClose, user, record, isTeacher, onSaved }) {
  const [form, setForm] = useState({ name: "", phone: "", address: "", bio: "", dept: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm({
      name: user?.name ?? "",
      phone: record?.phone ?? "",
      address: record?.address ?? "",
      bio: record?.bio ?? "",
      dept: record?.dept ?? "",
    });
    setError("");
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error: err } = await supabase.rpc("update_my_profile", {
      p_name: form.name,
      p_phone: form.phone,
      p_address: form.address,
      p_bio: form.bio,
      p_dept: isTeacher ? form.dept : null,
    });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    await onSaved?.();
    onClose();
  }

  return (
    <Modal open={open} title="Edit my profile" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Input id="p-name" label="Full name" required value={form.name} onChange={set("name")} />
        {isTeacher && (
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">Department</span>
            <select required value={form.dept} onChange={set("dept")} className={`${fieldClass} h-11`}>
              <option value="" disabled>Select department</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </label>
        )}
        <Input id="p-phone" label="Phone" value={form.phone} onChange={set("phone")} />
        <Input id="p-address" label="Address" value={form.address} onChange={set("address")} />
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">About me</span>
          <textarea rows={3} value={form.bio} onChange={set("bio")} className={fieldClass} />
        </label>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Saving..." : "Save changes"}
        </Button>
      </form>
    </Modal>
  );
}