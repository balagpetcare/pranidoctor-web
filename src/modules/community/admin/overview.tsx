"use client";

import { BadgeDollarSign, CalendarClock, Flag, GraduationCap, MessagesSquare, Newspaper, Trash2, UserX } from "lucide-react";
import Link from "next/link";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";

import { useCommunity, type Overview } from "./client";
import { cardClass, LoadState, useFormat } from "./ui";

export default function CommunityOverview() {
  const state = useCommunity<Overview>("overview");
  const { pick, n, money } = useFormat();
  return (
    <>
      <AdminPageHeader
        title={pick("কমিউনিটি", "Community")}
        description={pick("যেগুলোতে আপনার সিদ্ধান্ত দরকার সেগুলো আগে।", "What needs your decision comes first.")}
        actions={state.data ? <AdminBadge variant={state.data.enabled ? "success" : "warning"}>{state.data.enabled ? pick("অ্যাপে চালু", "Live in the apps") : pick("অ্যাপে বন্ধ", "Off in the apps")}</AdminBadge> : null}
      />
      <LoadState state={state}>
        {(d) => (
          <div className="space-y-6">
            {d.restrictions === null ? (
              <div role="alert" className="rounded-lg border border-amber-500 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
                {pick("সদস্যের বিধিনিষেধের টেবিল এখনও তৈরি হয়নি। ব্যাকএন্ডের ফোল্ডারে npx prisma migrate deploy, তারপর npx prisma generate চালিয়ে ব্যাকএন্ড আবার চালু করুন। এর আগে সদস্য ও অডিট লগ পেজ কাজ করবে না, বাকি সব চলবে।", "The member restrictions table does not exist yet. In the backend folder run npx prisma migrate deploy, then npx prisma generate, and restart the backend. Until then the Members and Audit pages will not work; everything else does.")}
              </div>
            ) : null}
            <section aria-label={pick("সিদ্ধান্ত দরকার", "Needs a decision")} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <AdminStatCard title={pick("নতুন অভিযোগ", "Open reports")} value={n(d.openReports)} icon={Flag} tone="red" href="/admin/community/reports" description={pick("পোস্ট, মন্তব্য, প্রোফাইল ও বার্তা", "Posts, comments, profiles, messages")} />
              <AdminStatCard title={pick("কোর্স পর্যালোচনা", "Courses to review")} value={n(d.reviewQueue)} icon={GraduationCap} tone="orange" href="/admin/community/courses" description={pick("নতুন কোর্স বা বদলানো পাঠ", "New courses or changed lessons")} />
              <AdminStatCard title={pick("বার্তা মোছার আবেদন", "Deletion requests")} value={n(d.purgeRequests)} icon={Trash2} tone="yellow" href="/admin/community/messages/retention" description={pick("২ বছর পার হওয়া বার্তা", "Messages older than 2 years")} />
              <AdminStatCard title={pick("চালু বিধিনিষেধ", "Active restrictions")} value={d.restrictions === null ? "—" : n(d.restrictions)} icon={UserX} tone="purple" href="/admin/community/members" description={pick("যাদের পোস্ট, মন্তব্য বা বার্তা বন্ধ", "Members stopped from posting, commenting or messaging")} />
            </section>
            <section aria-label={pick("কার্যক্রম", "Activity")} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <AdminStatCard title={pick("প্রকাশিত পোস্ট", "Published posts")} value={n(d.posts)} icon={Newspaper} tone="green" description={`${pick("গত ৭ দিনে", "Last 7 days")}: ${n(d.newPosts)}`} />
              <AdminStatCard title={pick("নির্ধারিত পোস্ট", "Scheduled posts")} value={n(d.scheduled)} icon={CalendarClock} tone="blue" description={`${pick("মন্তব্য", "Comments")}: ${n(d.comments)}`} />
              <AdminStatCard title={pick("বার্তা, ৭ দিনে", "Messages, 7 days")} value={n(d.messagesThisWeek)} icon={MessagesSquare} tone="cyan" />
              <AdminStatCard title={pick("কোর্স বিক্রি", "Course sales")} value={n(d.sales.count)} icon={BadgeDollarSign} tone="purple" description={money(d.sales.grossBdt)} />
            </section>
            <section className={cardClass} aria-label={pick("জরুরি সুইচ", "Switches")}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-base font-semibold">{pick("এখন কী চালু আছে", "What is on right now")}</h2><Link className="text-sm font-medium text-[#ff6c2f] underline-offset-2 hover:underline" href="/admin/community/settings">{pick("সুইচ বদলান", "Change switches")}</Link></div>
              <ul className="flex flex-wrap gap-2">
                {([[pick("কমিউনিটি", "Community"), d.enabled], [pick("পোস্ট", "Posting"), d.switches.posting], [pick("মন্তব্য", "Comments"), d.switches.comments], [pick("বার্তা", "Messages"), d.switches.messaging], [pick("কোর্স কেনা", "Course sales"), d.switches.courseSales]] as const).map(([k, on]) => (
                  <li key={k}><AdminBadge variant={on ? "success" : "danger"}>{k}: {on ? pick("চালু", "on") : pick("বন্ধ", "off")}</AdminBadge></li>
                ))}
              </ul>
            </section>
            <div className="grid gap-4 lg:grid-cols-2">
              <section className={cardClass}>
                <h2 className="mb-3 text-base font-semibold">{pick("কোর্সের আয় কোথায় গেল", "Where course income went")}</h2>
                <dl className="space-y-2 text-sm">
                  {([[pick("মোট বিক্রি", "Gross sales"), d.sales.grossBdt], [pick("গেটওয়ে ফি", "Gateway fee"), d.sales.feeBdt], [pick("ডাক্তারদের অংশ", "Doctors' share"), d.sales.doctorBdt], [pick("প্ল্যাটফর্মের অংশ", "Platform share"), d.sales.platformBdt]] as const).map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4 border-b border-[var(--pd-admin-border)] pb-2 last:border-0"><dt className="text-[var(--pd-admin-muted)]">{label}</dt><dd className="font-semibold tabular-nums">{money(value)}</dd></div>
                  ))}
                </dl>
              </section>
              <section className={cardClass}>
                <h2 className="mb-3 text-base font-semibold">{pick("ভিডিও সংরক্ষণ", "Video storage")}</h2>
                <dl className="space-y-2 text-sm">
                  {([["HOT", pick("জনপ্রিয় (২৪০–৭২০)", "Popular (240–720p)")], ["STANDARD", pick("সাধারণ (২৪০–৭২০)", "Standard (240–720p)")], ["LOW", pick("কম দেখা (২৪০–৩৬০)", "Low views (240–360p)")]] as const).map(([key, label]) => (
                    <div key={key} className="flex justify-between gap-4 border-b border-[var(--pd-admin-border)] pb-2 last:border-0"><dt className="text-[var(--pd-admin-muted)]">{label}</dt><dd className="font-semibold tabular-nums">{n(d.videoTiers[key] ?? 0)}</dd></div>
                  ))}
                </dl>
              </section>
            </div>
          </div>
        )}
      </LoadState>
    </>
  );
}
