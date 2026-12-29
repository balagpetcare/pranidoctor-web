"use client";

import { SlidersHorizontal } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminIconButton } from "@/components/admin-ui/AdminRowActions";
import { technicianDate, TechnicianIdentity, TechnicianSearch, useAdminList } from "@/components/admin/ai-technicians/technician-ui";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { Field } from "./Field";
import { PagedTable } from "./PagedTable";
import { PageModal } from "./PageModal";
import { dhakaDate, MEMBER_STATE, numberOrNull, PACKAGES_URL, useSave, type Member, type Paged, type PartnerKind } from "./shared";

export function MembersTab({ kind, onChanged }: Readonly<{ kind: PartnerKind; onChanged: () => Promise<void> }>) {
  const { lang, pick, n } = useAdminI18n();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Member | null>(null);
  const params = new URLSearchParams({ kind, page: String(page) });
  if (q) params.set("q", q);
  const list = useAdminList<Paged<Member>>(`${PACKAGES_URL}/members?${params}`);
  const doctor = kind === "DOCTOR";

  return (
    <AdminCard flush>
      <div className="border-b border-[var(--pd-admin-border)] px-6 py-4">
        <TechnicianSearch
          applied={q}
          placeholder={pick("নাম, ফোন বা ইমেইল", "Name, phone or email")}
          onApply={(next) => {
            setQ(next);
            setPage(1);
          }}
        />
      </div>
      <PagedTable
        list={list}
        caption={doctor ? pick("ডাক্তারের প্যাকেজ", "Doctor packages") : pick("টেকনিশিয়ানের বিল", "Technician bills")}
        empty={pick("কাউকে পাওয়া যায়নি", "Nobody found")}
        onPage={setPage}
        headers={[
          doctor ? pick("ডাক্তার", "Doctor") : pick("টেকনিশিয়ান", "Technician"),
          pick("ইউজার অ্যাপের তালিকায়", "In the customer app"),
          doctor ? pick("প্যাকেজ", "Package") : pick("বাকি বিল", "Bills due"),
          pick("বিশেষ ব্যবস্থা", "Special deal"),
          pick("কাজ", "Actions"),
        ]}
        row={(m) => {
          const state = MEMBER_STATE[m.state];
          return [
            <TechnicianIdentity
              key="who"
              name={m.name}
              phone={m.phone}
              email={m.email}
              href={doctor ? `/admin/doctors/${m.id}` : `/admin/ai-technicians/${m.id}`}
            />,
            <AdminBadge key="state" variant={state?.variant ?? "neutral"}>
              {state ? pick(...state.words) : m.state}
            </AdminBadge>,
            doctor ? (
              <span key="package" className="block whitespace-nowrap">
                {m.packageNameBn ? pick(m.packageNameBn, m.packageNameEn ?? m.packageNameBn) : "—"}
                {m.visibleUntil ? (
                  <span className="block text-xs text-[var(--pd-admin-muted)]">
                    {pick(`${technicianDate(m.visibleUntil, lang, false)} পর্যন্ত`, `Until ${technicianDate(m.visibleUntil, lang, false)}`)}
                  </span>
                ) : null}
              </span>
            ) : (
              <span key="due" className="whitespace-nowrap tabular-nums">{m.openBillsBdt > 0 ? `৳ ${n(m.openBillsBdt)}` : "—"}</span>
            ),
            <span key="deal" className="block min-w-[8rem] text-sm">
              {m.customFeeBdt === null ? null : <span className="block">{pick(`ফি ৳ ${n(m.customFeeBdt)}`, `Fee ৳ ${n(m.customFeeBdt)}`)}</span>}
              {m.freeUntil && Date.parse(m.freeUntil) > Date.now() ? (
                <span className="block">
                  {pick(`${technicianDate(lastFreeDay(m.freeUntil), lang, false)} পর্যন্ত ফ্রি`, `Free until ${technicianDate(lastFreeDay(m.freeUntil), lang, false)}`)}
                </span>
              ) : null}
              {m.adminNote ? <span className="block text-xs text-[var(--pd-admin-muted)]">{m.adminNote}</span> : null}
            </span>,
            <AdminIconButton key="edit" icon={SlidersHorizontal} tone="primary" label={pick("বিশেষ ব্যবস্থা", "Special deal")} onClick={() => setEditing(m)} />,
          ];
        }}
      />
      {editing ? (
        <MemberModal
          member={editing}
          kind={kind}
          onClose={() => setEditing(null)}
          onDone={async () => {
            setEditing(null);
            await Promise.all([list.reload(), onChanged()]);
          }}
        />
      ) : null}
    </AdminCard>
  );
}

/** Free time is stored as the moment after the last free day. */
const lastFreeDay = (freeUntil: string) => new Date(Date.parse(freeUntil) - 1).toISOString();

function MemberModal({
  member,
  kind,
  onClose,
  onDone,
}: Readonly<{ member: Member; kind: PartnerKind; onClose: () => void; onDone: () => Promise<void> }>) {
  const { pick } = useAdminI18n();
  const { busy, save } = useSave();
  const doctor = kind === "DOCTOR";
  const [extendDays, setExtendDays] = useState("");
  const [freeUntil, setFreeUntil] = useState(member.freeUntil ? dhakaDate(lastFreeDay(member.freeUntil)) : "");
  const [fee, setFee] = useState(member.customFeeBdt === null ? "" : String(member.customFeeBdt));
  const [note, setNote] = useState(member.adminNote ?? "");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const body = {
      extendDays: numberOrNull(extendDays) ?? 0,
      freeUntil: freeUntil || null,
      customFeeBdt: numberOrNull(fee),
      adminNote: note.trim() || null,
    };
    if (await save(`${PACKAGES_URL}/members/${kind}/${member.id}`, "PUT", body, pick("সংরক্ষিত হয়েছে।", "Saved."))) await onDone();
  }

  return (
    <PageModal title={pick("বিশেষ ব্যবস্থা", "Special deal")} description={member.name ?? undefined} onClose={onClose}>
      <form className="space-y-4" onSubmit={(event) => void submit(event)}>
        <Field
          className="block"
          type="date"
          label={pick("এই তারিখ পর্যন্ত ফ্রি", "Free until this date")}
          hint={
            doctor
              ? pick("এই সময়ে প্যাকেজ ছাড়াই তালিকায় দেখাবে। তুলে নিতে ঘরটি খালি করুন।", "Listed without a package during this time. Clear the field to remove it.")
              : pick("এই সময়ে মাসিক ফি লাগবে না, বিল বাকি থাকলেও তালিকায় দেখাবে। প্রতি সেবার ফি লাগবে।", "No monthly fee and always listed during this time. The per-service fee still applies.")
          }
          value={freeUntil}
          onChange={(event) => setFreeUntil(event.target.value)}
        />
        {doctor ? (
          <Field
            className="block"
            type="number"
            min={0}
            max={366}
            step={1}
            label={pick("প্যাকেজের মেয়াদ বাড়ান (দিন)", "Extend the package (days)")}
            hint={pick("এখনকার মেয়াদের সাথে যোগ হবে।", "Added to the current period.")}
            value={extendDays}
            onChange={(event) => setExtendDays(event.target.value)}
          />
        ) : null}
        <Field
          className="block"
          type="number"
          min={doctor ? 1 : 0}
          max={1000000}
          step="any"
          label={doctor ? pick("এই ডাক্তারের জন্য প্যাকেজের দাম (টাকা)", "Package price for this doctor (BDT)") : pick("এই টেকনিশিয়ানের মাসিক ফি (টাকা)", "Monthly fee for this technician (BDT)")}
          hint={pick("খালি রাখলে সাধারণ দাম থাকবে।", "Leave empty for the normal price.")}
          value={fee}
          onChange={(event) => setFee(event.target.value)}
        />
        <Field
          className="block"
          label={pick("নোট (শুধু অ্যাডমিন দেখবেন)", "Note (admins only)")}
          maxLength={400}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        <div className="flex justify-end gap-2">
          <AdminActionButton type="button" variant="secondary" onClick={onClose}>
            {pick("বাতিল", "Cancel")}
          </AdminActionButton>
          <AdminActionButton type="submit" disabled={busy}>
            {pick("সংরক্ষণ", "Save")}
          </AdminActionButton>
        </div>
      </form>
    </PageModal>
  );
}
