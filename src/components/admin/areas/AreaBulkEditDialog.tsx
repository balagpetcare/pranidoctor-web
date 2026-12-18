"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";

import { AreaDialog } from "./AreaDialog";
import { bnNumber, postAreaBulk } from "./area-api";

type Status = "keep" | "active" | "inactive";

/** Edit several checked areas at once (status and sort order). */
export function AreaBulkEditDialog({
  ids,
  onClose,
  onDone,
}: Readonly<{ ids: string[]; onClose: () => void; onDone: () => void }>) {
  const [status, setStatus] = useState<Status>("keep");
  const [sortOrder, setSortOrder] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sortParsed = sortOrder.trim() === "" ? undefined : Number.parseInt(sortOrder, 10);
  const sortInvalid = sortOrder.trim() !== "" && !Number.isFinite(sortParsed);
  const hasChange = status !== "keep" || sortParsed !== undefined;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!hasChange || sortInvalid) return;
    setSaving(true);
    setError(null);
    try {
      const r = await postAreaBulk({
        ids,
        patch: {
          ...(status === "keep" ? {} : { isActive: status === "active" }),
          ...(sortParsed === undefined ? {} : { sortOrder: sortParsed }),
        },
        activateAncestors: status === "active",
      });
      toast.success(`${bnNumber(r.updated ?? 0)} টি এলাকা আপডেট হয়েছে`);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "আপডেট ব্যর্থ");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AreaDialog
      title="একাধিক এলাকা সম্পাদনা"
      description={`${bnNumber(ids.length)} টি নির্বাচিত এলাকা। যা বদলাতে চান শুধু সেটাই বাছুন।`}
      onClose={onClose}
    >
      <form onSubmit={(e) => void submit(e)} className="space-y-4">
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">অবস্থা</legend>
          {(
            [
              ["keep", "অপরিবর্তিত"],
              ["active", "সক্রিয় করুন"],
              ["inactive", "নিষ্ক্রিয় করুন"],
            ] as const
          ).map(([v, l]) => (
            <label key={v} className="flex items-center gap-2 text-sm">
              <input type="radio" name="bulk-status" checked={status === v} onChange={() => setStatus(v)} />
              {l}
            </label>
          ))}
        </fieldset>
        <label className="block text-sm font-medium">
          সাজানোর ক্রম
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            placeholder="অপরিবর্তিত রাখতে ফাঁকা রাখুন"
            className="mt-1 block w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-3 py-2 text-sm"
          />
        </label>
        <AdminToastNotice message={error} kind="error" />
        <div className="flex justify-end gap-2">
          <AdminActionButton type="button" variant="secondary" onClick={onClose} disabled={saving}>
            বাতিল
          </AdminActionButton>
          <AdminActionButton type="submit" variant="primary" disabled={saving || !hasChange || sortInvalid}>
            {saving ? "সংরক্ষণ…" : "প্রয়োগ করুন"}
          </AdminActionButton>
        </div>
      </form>
    </AreaDialog>
  );
}
