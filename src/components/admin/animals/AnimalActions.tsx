"use client";

import { Undo2, UserRoundX } from "lucide-react";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminActionModal, AdminField, adminFieldInput } from "@/components/admin-ui/AdminActionModal";
import { errorText } from "@/components/admin/customers/customer-ui";
import { adminPost } from "@/components/admin/portal/api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { showToast } from "@/lib/admin/toast";

import { animalName, type AnimalDetail } from "./animal-api";

const MIN_REASON = 10;
const dhakaToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

/** Take an animal out of the herd, or bring it back after a mistake. */
export function AnimalStatusButton({ animal, onChanged }: Readonly<{ animal: AnimalDetail; onChanged: () => void }>) {
  const { pick } = useAdminI18n();
  const [open, setOpen] = useState(false);
  if (!animal.can.leave && !animal.can.restore) return null;
  return (
    <>
      <AdminActionButton type="button" variant={animal.can.restore ? "success" : "secondary"} onClick={() => setOpen(true)}>
        {animal.can.restore ? <Undo2 className="size-4" aria-hidden /> : <UserRoundX className="size-4" aria-hidden />}
        {animal.can.restore ? pick("আবার সক্রিয় করুন", "Make active again") : pick("বিক্রি, মৃত্যু বা হস্তান্তর", "Sold, died or given away")}
      </AdminActionButton>
      {open ? <StatusDialog animal={animal} onClose={() => setOpen(false)} onChanged={onChanged} /> : null}
    </>
  );
}

function StatusDialog({ animal, onClose, onChanged }: Readonly<{ animal: AnimalDetail; onClose: () => void; onChanged: () => void }>) {
  const { pick, n } = useAdminI18n();
  const restore = animal.can.restore;
  const [action, setAction] = useState("SOLD");
  const [date, setDate] = useState(dhakaToday);
  const [reason, setReason] = useState("");

  const submit = async () => {
    try {
      await adminPost(`animals/${animal.id}/status`, { action: restore ? "RESTORE" : action, ...(restore ? {} : { date }), reason: reason.trim() });
    } catch (e) {
      throw new Error(errorText(e));
    }
    showToast(restore ? pick("প্রাণীটি আবার সক্রিয় হয়েছে", "The animal is active again") : pick("প্রাণীর অবস্থা বদলানো হয়েছে", "Status changed"), "success");
    onClose();
    onChanged();
  };

  return (
    <AdminActionModal
      title={`${restore ? pick("আবার সক্রিয় করুন", "Make active again") : pick("খামার ছেড়েছে", "Left the herd")}: ${animalName(animal, pick)}`}
      description={
        restore
          ? pick("প্রাণীটি খামারির সক্রিয় তালিকায় ফিরবে। বিক্রির আয় লেখা থাকলে তা হিসাব থেকে বাদ যাবে। মোটাতাজাকরণ ব্যাচে খামারিকে আবার যোগ করতে হবে।", "The animal returns to the farmer's active list. A recorded sale is taken out of the books. The farmer must add it to its fattening batch again.")
          : pick("প্রাণীটি খামারির সক্রিয় তালিকা ও ব্যাচ থেকে সরে যাবে, পুরোনো রেকর্ড থাকবে। এখান থেকে বিক্রির দাম লেখা হয় না; দাম খামারি নিজের অ্যাপে লেখেন।", "The animal leaves the farmer's active list and batches; its records stay. No sale price is recorded here: the farmer enters that in the app.")
      }
      submitLabel={restore ? pick("সক্রিয় করুন", "Make active") : pick("অবস্থা বদলান", "Change status")}
      submitBusyLabel={pick("হচ্ছে…", "Working…")}
      cancelLabel={pick("থাক", "Cancel")}
      danger={!restore}
      submitDisabled={reason.trim().length < MIN_REASON || (!restore && !date)}
      onClose={onClose}
      onSubmit={submit}
    >
      {restore ? null : (
        <>
          <AdminField label={pick("কী হয়েছে", "What happened")} htmlFor="animal-status-action">
            <select id="animal-status-action" className={adminFieldInput} value={action} onChange={(e) => setAction(e.target.value)}>
              <option value="SOLD">{pick("বিক্রি হয়েছে", "Sold")}</option>
              <option value="DECEASED">{pick("মারা গেছে", "Died")}</option>
              <option value="TRANSFERRED">{pick("অন্য কাউকে দেওয়া হয়েছে", "Given to someone else")}</option>
            </select>
          </AdminField>
          <AdminField label={pick("তারিখ", "Date")} htmlFor="animal-status-date">
            <input id="animal-status-date" type="date" required max={dhakaToday()} className={adminFieldInput} value={date} onChange={(e) => setDate(e.target.value)} />
          </AdminField>
        </>
      )}
      <AdminField label={pick("কারণ", "Reason")} hint={pick(`কমপক্ষে ${n(MIN_REASON)} অক্ষর। শুধু অ্যাডমিন লগে থাকবে।`, `At least ${MIN_REASON} characters. Kept only in the admin log.`)} htmlFor="animal-status-reason">
        <textarea id="animal-status-reason" rows={3} maxLength={500} required className={adminFieldInput} value={reason} onChange={(e) => setReason(e.target.value)} />
      </AdminField>
    </AdminActionModal>
  );
}
