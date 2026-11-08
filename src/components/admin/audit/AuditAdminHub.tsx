import Link from "next/link";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AuthAuditList } from "@/components/admin/directory/AuthAuditList";

export function AuditAdminHub() {
  return (
    <div className="space-y-8">
      <AdminFormSection
        title="OTP ডেভ লগ"
        description="SUPER_ADMIN / ADMIN only. পূর্ণ OTP প্যানেল আলাদা পৃষ্ঠায়।"
      >
        <p className="mb-3 text-sm text-[var(--pd-admin-muted)]">
          ডেভ/স্টেজিং OTP প্লেইনটেক্সট (প্রোডে env-gated)।
        </p>
        <AdminActionButton href="/admin/dev-tools/otp-logs" variant="primary">
          OTP লগ খুলুন
        </AdminActionButton>
      </AdminFormSection>

      <AdminFormSection
        title="অথেন্টিকেশন অডিট"
        description="লগইন/লগআউট/সেশন ইভেন্ট (মেটাডাটা দেখানো হয় না)।"
      >
        <AuthAuditList />
      </AdminFormSection>

      <AdminFormSection title="অন্যান্য" description="সম্পর্কিত ডায়াগনস্টিক।">
        <Link
          href="/admin/notifications"
          className="text-sm text-emerald-700 underline hover:no-underline dark:text-emerald-400"
        >
          নোটিফিকেশন
        </Link>
      </AdminFormSection>
    </div>
  );
}

/** Standalone auth audit list. */
export function AuthAuditUnavailable() {
  return <AuthAuditList />;
}
