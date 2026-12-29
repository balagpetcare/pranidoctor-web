"use client";

import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminInputClass } from "@/components/admin-ui/form-styles";
import { adminGet } from "@/components/admin/portal/api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { ACCOUNT_KIND, statusVariant, type CustomerDetail } from "./customer-api";
import { availableActions, CustomerActionButtons } from "./CustomerActions";
import { CustomerActivity } from "./CustomerActivity";
import { LoadingRows, RecordTable } from "./CustomerRecords";
import { SECTIONS, visibleSections, type Section } from "./customer-sections";
import { errorText, CustomerAvatar, Facts, KindBadges, StatusBadge, useCustomerFormat } from "./customer-ui";

export function useCustomerDetail(userId: string) {
  const [detail, setDetail] = useState<CustomerDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    adminGet<CustomerDetail>(`customers/${userId}`)
      .then((d) => {
        if (!live) return;
        setDetail(d);
        setError(null);
      })
      .catch((e: unknown) => live && setError(errorText(e)));
    return () => {
      live = false;
    };
  }, [userId, attempt]);
  const reload = useCallback(() => setAttempt((a) => a + 1), []);
  return { detail, error, reload };
}

/** One person: identity on top, every kind of record behind a menu on the left. The open section is in the address. */
export function CustomerDetailView({ userId }: Readonly<{ userId: string }>) {
  const { pick } = useAdminI18n();
  const { detail, error, reload } = useCustomerDetail(userId);
  const pathname = usePathname();
  const wanted = useSearchParams().get("section");

  if (!detail) {
    return (
      <div className="space-y-6">
        <AdminPageHeader title={pick("ব্যবহারকারীর বিস্তারিত", "User details")} />
        <AdminCard flush>
          {error ? (
            <div className="space-y-3 p-5">
              <p role="alert" className="text-sm">{error}</p>
              <AdminErrorState message={error} onRetry={reload} />
            </div>
          ) : (
            <LoadingRows />
          )}
        </AdminCard>
      </div>
    );
  }

  const sections = visibleSections(SECTIONS, detail);
  const section = sections.find((s) => s.id === wanted) ?? sections[0]!;
  // Next.js follows native history calls, so a section change does not reload the person.
  const open = (id: string) => window.history.pushState(null, "", id === "overview" ? pathname : `${pathname}?section=${id}`);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={detail.name || pick("নাম দেওয়া হয়নি", "No name given")}
        actions={
          <>
            <AdminActionButton href="/admin/customers" variant="secondary">
              <ArrowLeft className="size-4" aria-hidden />
              {pick("তালিকা", "List")}
            </AdminActionButton>
            {detail.can.edit ? (
              <AdminActionButton href={`/admin/customers/${detail.id}/edit`}>
                <Pencil className="size-4" aria-hidden />
                {pick("সম্পাদনা", "Edit")}
              </AdminActionButton>
            ) : null}
          </>
        }
      />
      <IdentityCard detail={detail} onChanged={reload} />
      <div className="grid items-start gap-6 lg:grid-cols-[16.5rem_minmax(0,1fr)]">
        <SectionMenu sections={sections} detail={detail} active={section.id} label={pick("ব্যবহারকারীর তথ্যের মেনু", "User record menu")} onOpen={open} />
        <div key={section.id} className="min-w-0 space-y-6">
          <SectionBody section={section} detail={detail} onOpen={open} onChanged={reload} />
        </div>
      </div>
    </div>
  );
}

function IdentityCard({ detail: d, onChanged }: Readonly<{ detail: CustomerDetail; onChanged: () => void }>) {
  const { pick } = useAdminI18n();
  const f = useCustomerFormat();
  return (
    <AdminCard>
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <CustomerAvatar name={d.name} src={d.photoUrl} large />
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={d.status} />
              <KindBadges kinds={d.accountKinds} />
            </div>
            <p className="break-all text-sm text-[var(--pd-admin-app-fg)]">{[d.phone, d.email].filter(Boolean).join(" · ") || "—"}</p>
            <p className="text-xs text-[var(--pd-admin-muted)]">
              {pick("যোগদান", "Joined")} {f.date(d.createdAt)} · {pick("শেষ ব্যবহার", "Last seen")} {d.lastSeenAt ? f.date(d.lastSeenAt, true) : pick("জানা নেই", "unknown")}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <CustomerActionButtons detail={d} only={["lock", "suspend", "unlock", "revealPhone"]} onChanged={onChanged} />
        </div>
      </div>
      {d.status === "LOCKED" || d.status === "SUSPENDED" ? (
        <p className="mt-4 rounded-lg bg-[#ef5f5f]/10 px-4 py-3 text-sm text-[var(--pd-admin-app-fg)]">
          {d.status === "LOCKED" ? pick(`${f.date(d.lockedUntil, true)} পর্যন্ত লক।`, `Locked until ${f.date(d.lockedUntil, true)}.`) : pick("অ্যাকাউন্টটি স্থগিত।", "This account is suspended.")}{" "}
          {d.lockReason ? `${pick("কারণ", "Reason")}: ${d.lockReason}` : ""} {d.lockedBy ? `(${d.lockedBy})` : ""}
        </p>
      ) : null}
    </AdminCard>
  );
}

/** The menu on the left of a detail page; a select on narrow screens. */
export function SectionMenu<D>({ sections, detail, active, label, onOpen }: Readonly<{ sections: Section<D>[]; detail: D; active: string; label: string; onOpen: (id: string) => void }>) {
  const { pick, n } = useAdminI18n();
  const groups = [...new Set(sections.map((s) => s.group))];
  return (
    <>
      <select aria-label={label} className={adminInputClass("lg:hidden")} value={active} onChange={(e) => onOpen(e.target.value)}>
        {groups.map((g) => (
          <optgroup key={g[1]} label={pick(g[0], g[1])}>
            {sections.filter((s) => s.group === g).map((s) => <option key={s.id} value={s.id}>{pick(s.label[0], s.label[1])}</option>)}
          </optgroup>
        ))}
      </select>
      <nav aria-label={label} className="hidden rounded-[var(--pd-admin-radius)] bg-[var(--pd-admin-surface)] p-3 shadow-[var(--pd-admin-card-shadow)] lg:block">
        {groups.map((g) => (
          <div key={g[1]} className="mb-3 last:mb-0">
            <p className="px-3 pb-1 pt-1.5 text-xs font-semibold text-[var(--pd-admin-muted)]">{pick(g[0], g[1])}</p>
            <ul className="space-y-0.5">
              {sections.filter((s) => s.group === g).map((s) => {
                const Icon = s.icon;
                const count = s.count?.(detail) ?? 0;
                const on = s.id === active;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      aria-current={on ? "page" : undefined}
                      onClick={() => onOpen(s.id)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#ff6c2f]",
                        on ? "bg-[#ff6c2f]/10 text-[#c2410c] dark:text-[#ff6c2f]" : "text-[var(--pd-admin-muted)] hover:bg-[var(--pd-admin-app-bg)] hover:text-[var(--pd-admin-app-fg)]",
                      )}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden />
                      <span className="min-w-0 flex-1">{pick(s.label[0], s.label[1])}</span>
                      {count > 0 ? <span className={cn("rounded-md px-1.5 text-xs tabular-nums", s.alert?.(detail) ? "bg-red-600 text-white" : "bg-[var(--pd-admin-app-bg)] text-[var(--pd-admin-app-fg)]")}>{n(count)}</span> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </>
  );
}

function SectionBody({ section, detail: d, onOpen, onChanged }: Readonly<{ section: Section; detail: CustomerDetail; onOpen: (id: string) => void; onChanged: () => void }>) {
  switch (section.id) {
    case "overview":
      return <Overview detail={d} onOpen={onOpen} />;
    case "activity":
      return <CustomerActivity userId={d.id} seePrivate={d.can.seePrivate} />;
    case "accounts":
      return <Accounts detail={d} />;
    case "manage":
      return <Manage detail={d} onChanged={onChanged} />;
    default:
      return (
        <>
          {section.id === "wallet" ? <Balance detail={d} /> : null}
          {section.datasets?.map((view) => <RecordTable key={view.key} path={`customers/${d.id}/records/${view.key}`} view={view} />)}
        </>
      );
  }
}

function Overview({ detail: d, onOpen }: Readonly<{ detail: CustomerDetail; onOpen: (id: string) => void }>) {
  const { pick, n } = useAdminI18n();
  const f = useCustomerFormat();
  const p = d.profile;
  const tiles: [id: string, label: string, value: string][] = [
    ["farm", pick("খামার", "Farms"), n(d.counts.farms)],
    ["animals", pick("পশু-পাখি", "Animals"), n(d.counts.animals)],
    ["services", pick("সেবার অনুরোধ", "Service requests"), n(d.counts.services)],
    ["telemed", pick("অনলাইন পরামর্শ", "Consultations"), n(d.counts.consultations)],
    ["wallet", pick("ওয়ালেট ব্যালেন্স", "Wallet balance"), f.taka(d.money.walletBdt ?? "0")],
    ["orders", pick("শপে কেনাকাটা", "Shop purchases"), f.taka(d.money.shopSpentBdt)],
    ["support", pick("খোলা টিকেট", "Open tickets"), n(d.counts.openTickets)],
    ["security", pick("চালু সেশন", "Active sessions"), n(d.counts.activeSessions)],
  ];
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map(([id, label, value]) => (
          <button key={id} type="button" onClick={() => onOpen(id)} className="rounded-[var(--pd-admin-radius)] bg-[var(--pd-admin-surface)] p-4 text-start shadow-[var(--pd-admin-card-shadow)] transition-colors hover:bg-[#ff6c2f]/5 focus-visible:outline-2 focus-visible:outline-[#ff6c2f]">
            <span className="block text-xs text-[var(--pd-admin-muted)]">{label}</span>
            <span className="mt-1 block text-xl font-semibold tabular-nums text-[var(--pd-admin-app-fg)]">{value}</span>
          </button>
        ))}
      </div>
      <AdminCard title={pick("পরিচিতি ও ঠিকানা", "Identity and address")}>
        <Facts
          items={[
            [pick("নাম", "Name"), d.name],
            [pick("ফোন", "Phone"), d.phone],
            [pick("ইমেইল", "Email"), d.email],
            [pick("মূল ভূমিকা", "Main role"), f.code(d.role)],
            [pick("এলাকা", "Area"), p?.area ? pick(p.area.bn, p.area.en) : p?.villageName],
            [pick("খামারের ঠিকানা", "Farm address"), p?.farmSite ? [p.farmSite.name, p.farmSite.address].filter(Boolean).join(", ") : null],
            [
              pick("ম্যাপে অবস্থান", "Map location"),
              p?.location ? (
                <a key="map" className="text-[#c2410c] underline underline-offset-4 dark:text-[#ff6c2f]" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${p.location.lat}&mlon=${p.location.lng}#map=15/${p.location.lat}/${p.location.lng}`}>
                  {pick("ম্যাপে দেখুন", "Open map")} ({f.date(p.location.at)})
                </a>
              ) : null,
            ],
            [pick("প্রোফাইল পূর্ণ", "Profile completed"), p?.completedAt ? f.date(p.completedAt) : pick("হয়নি", "Not yet")],
            [pick("অপঠিত নোটিফিকেশন", "Unread notifications"), n(d.counts.unread)],
            [pick("ব্যবহারকারী আইডি", "User ID"), <code key="id" className="text-xs">{d.id}</code>],
          ]}
        />
      </AdminCard>
      <CustomerActivity userId={d.id} seePrivate={d.can.seePrivate} limit={8} compact />
    </>
  );
}

const PROVIDER_PAGE: Record<CustomerDetail["accounts"][number]["kind"], (id: string) => string> = {
  DOCTOR: (id) => `/admin/doctors/${id}`,
  AI_TECHNICIAN: (id) => `/admin/ai-technicians/${id}`,
  HEALTH_WORKER: (id) => `/admin/partner-verifications/HEALTH_WORKER/${id}`,
};

function Accounts({ detail: d }: Readonly<{ detail: CustomerDetail }>) {
  const { pick, n } = useAdminI18n();
  const f = useCustomerFormat();
  const card = "flex flex-wrap items-center justify-between gap-3 px-6 py-4";
  return (
    <>
      <AdminCard flush title={pick("যেসব অ্যাকাউন্ট চালান", "Accounts this person runs")} subtitle={pick("একই ফোন বা ইমেইল দিয়ে লগইন করা সব প্রোফাইল।", "Every profile behind the same sign-in.")}>
        <ul className="divide-y divide-[var(--pd-admin-border)]">
          {d.profile ? (
            <li className={card}>
              <div>
                <p className="font-medium text-[var(--pd-admin-app-fg)]">{pick(...ACCOUNT_KIND.CUSTOMER)}</p>
                <p className="text-sm text-[var(--pd-admin-muted)]">{d.profile.displayName}</p>
              </div>
              <StatusBadge status={d.status} />
            </li>
          ) : null}
          {d.accounts.map((a) => (
            <li key={a.kind} className={card}>
              <div className="min-w-0">
                <p className="font-medium text-[var(--pd-admin-app-fg)]">{pick(...ACCOUNT_KIND[a.kind])}</p>
                <p className="break-words text-sm text-[var(--pd-admin-muted)]">{[a.name, a.title].filter(Boolean).join(" · ")}</p>
                <p className="text-xs text-[var(--pd-admin-muted)]">
                  {a.verifiedAt ? `${pick("যাচাই", "Verified")} ${f.date(a.verifiedAt)}` : pick("যাচাইয়ের তারিখ নেই", "No verification date")} · {pick("রেটিং", "Rating")} {n(Number(a.rating))} ({n(a.ratingCount)})
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AdminBadge variant={statusVariant(a.status)}>{f.code(a.status)}</AdminBadge>
                <AdminActionButton variant="secondary" href={PROVIDER_PAGE[a.kind](a.profileId)}>{pick("প্রোফাইল", "Profile")}</AdminActionButton>
                {a.kind === "HEALTH_WORKER" ? null : <AdminActionButton variant="secondary" href={`/admin/partner-verifications/${a.kind}/${a.profileId}`}>{pick("যাচাই", "Verification")}</AdminActionButton>}
              </div>
            </li>
          ))}
          {d.organizations.map((o) => (
            <li key={o.id} className={card}>
              <div>
                <p className="font-medium text-[var(--pd-admin-app-fg)]">{pick(o.nameBn, o.nameEn)}</p>
                <p className="text-sm text-[var(--pd-admin-muted)]">{f.code(o.type)} · {f.code(o.role)}</p>
              </div>
              <div className="flex items-center gap-2">
                <AdminBadge variant={o.active ? "success" : "neutral"}>{o.active ? pick("সক্রিয়", "Active") : pick("নিষ্ক্রিয়", "Inactive")}</AdminBadge>
                {d.can.seePrivate ? <Link className="text-sm font-medium text-[#c2410c] underline-offset-4 hover:underline dark:text-[#ff6c2f]" href={`/admin/organizations/${o.id}`}>{pick("প্রতিষ্ঠান", "Organisation")}</Link> : null}
              </div>
            </li>
          ))}
        </ul>
      </AdminCard>
      {d.farmJobs.length ? (
        <AdminCard flush title={pick("অন্যের খামারে কাজ", "Works on other farms")}>
          <ul className="divide-y divide-[var(--pd-admin-border)]">
            {d.farmJobs.map((j) => (
              <li key={j.id} className={card}>
                <div>
                  <p className="font-medium text-[var(--pd-admin-app-fg)]">{j.farm}</p>
                  <p className="text-sm text-[var(--pd-admin-muted)]">{f.code(j.farmType)} · {f.code(j.role)}</p>
                </div>
                <AdminBadge variant={statusVariant(j.status)}>{f.code(j.status)}</AdminBadge>
              </li>
            ))}
          </ul>
        </AdminCard>
      ) : null}
    </>
  );
}

function Balance({ detail: d }: Readonly<{ detail: CustomerDetail }>) {
  const { pick } = useAdminI18n();
  const f = useCustomerFormat();
  return (
    <AdminCard title={pick("ব্যালেন্স", "Balance")} action={d.can.seePrivate ? <AdminActionButton variant="secondary" href="/admin/service-wallet">{pick("ওয়ালেটে টাকা যোগ", "Add wallet credit")}</AdminActionButton> : null}>
      <Facts
        items={[
          [pick("ওয়ালেটে আছে", "In wallet"), d.money.walletBdt === null ? pick("ওয়ালেট এখনো খোলা হয়নি", "No wallet yet") : f.taka(d.money.walletBdt)],
          [pick("শপে মোট কেনাকাটা (পৌঁছানো অর্ডার)", "Shop purchases (delivered)"), f.taka(d.money.shopSpentBdt)],
          ...(d.money.earnedBdt !== null ? ([[pick("ডাক্তার হিসেবে টেলিমেডিসিন আয়", "Telemedicine earnings as doctor"), f.taka(d.money.earnedBdt)]] as [string, string][]) : []),
        ]}
      />
    </AdminCard>
  );
}

function Manage({ detail: d, onChanged }: Readonly<{ detail: CustomerDetail; onChanged: () => void }>) {
  const { pick } = useAdminI18n();
  const none = availableActions(d).length === 0 && !d.can.edit;
  return (
    <AdminCard title={pick("অ্যাকাউন্ট নিয়ন্ত্রণ", "Manage account")} subtitle={pick("প্রতিটি কাজের কারণ লিখতে হয় এবং কে কখন করেছেন তা অ্যাডমিন লগে থাকে।", "Every action needs a reason, and the admin log keeps who did it and when.")}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-[var(--pd-admin-muted)]">{pick("এখনকার অবস্থা", "Current status")}</span>
          <StatusBadge status={d.status} />
        </div>
        {none ? <p className="text-sm">{pick("এই অ্যাকাউন্টে আপনার করার মতো কোনো কাজ নেই।", "There is nothing you can change on this account.")}</p> : null}
        <div className="flex flex-wrap gap-2">
          {d.can.edit ? <AdminActionButton href={`/admin/customers/${d.id}/edit`}><Pencil className="size-4" aria-hidden />{pick("তথ্য সম্পাদনা", "Edit details")}</AdminActionButton> : null}
          <CustomerActionButtons detail={d} onChanged={onChanged} />
        </div>
        {d.accounts.length ? <p className="text-sm text-[var(--pd-admin-muted)]">{pick("শুধু সেবাদাতা প্রোফাইল অনুমোদন বা বন্ধ করতে \"অ্যাকাউন্টসমূহ\" থেকে যাচাই পেজে যান। এখানকার স্থগিত পুরো লগইন বন্ধ করে।", "To approve or stop only a provider profile, open its verification page under Accounts. Suspending here stops the whole sign-in.")}</p> : null}
      </div>
    </AdminCard>
  );
}
