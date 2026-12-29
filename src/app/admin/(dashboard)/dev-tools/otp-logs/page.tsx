import { ShieldAlert } from "lucide-react";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminOtpDevLogsPanel } from "@/components/admin/dev-tools/AdminOtpDevLogsPanel";
import {
  getOtpConfig,
  isOtpDebugPanelAllowed,
} from "@/lib/mobile-auth/otp-env";

/**
 * Dev-only view of the OTP codes the platform mails and texts, plus the dev mail outbox.
 *
 * Gated twice: the page refuses to render without the env flag outside a development build, and the API behind it
 * refuses independently. Portal codes are readable only where the server is allowed to disclose plaintext.
 */
export default async function AdminOtpDevLogsPage() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);

  const allowed = isOtpDebugPanelAllowed();
  const cfg = getOtpConfig();

  if (!allowed) {
    return (
      <div className="space-y-5">
        <AdminPageHeader
          title="OTP ডিবাগ লগ"
          description="প্রোডাকশনে এই পৃষ্ঠা বন্ধ থাকে, যদি না OTP_DEBUG_PANEL_ENABLED=true সেট করা থাকে।"
        />
        <AdminCard
          title="অ্যাক্সেস নেই"
          subtitle="প্লেইন কোড কখনও প্রোডাকশন বিল্ডে দেখানো হয় না।"
        >
          <div className="flex items-start gap-3 rounded-[var(--pd-admin-radius)] border border-[#f9b931]/50 bg-[#f9b931]/12 p-4 text-sm text-[#92660a] dark:text-amber-200">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <p className="leading-relaxed">
              NODE_ENV=production হলে <code className="font-mono">.env</code> এ{" "}
              <code className="font-mono">OTP_DEBUG_PANEL_ENABLED=true</code> যোগ করুন। মেইল আউটবক্স আলাদা পৃষ্ঠায় দেখা
              যায়।
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <AdminActionButton href="/admin/portal-mail-outbox" variant="secondary">
              মেইল আউটবক্স
            </AdminActionButton>
            <AdminActionButton href="/admin/settings" variant="secondary">
              OTP সেটিংস
            </AdminActionButton>
          </div>
        </AdminCard>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="OTP ডিবাগ লগ"
        description={
          cfg.mode === "dev"
            ? "পোর্টালের ইমেইল কোড, মোবাইল অ্যাপের এসএমএস কোড আর ডেভ মেইল আউটবক্স — একই কনসোলে। প্রোডাকশন বিল্ডে কোড নিজেই লুকানো থাকে, শুধু পাঠানোর তথ্য থাকে।"
            : "মোবাইল OTP_MODE=live; প্লেইন কোড দেখানো হয় না। পোর্টালের ইমেইল কোড ডেভ বিল্ডে দেখা যায়।"
        }
        actions={
          <AdminActionButton href="/admin/settings" variant="secondary">
            OTP সেটিংস
          </AdminActionButton>
        }
      />
      <AdminOtpDevLogsPanel />
    </div>
  );
}
