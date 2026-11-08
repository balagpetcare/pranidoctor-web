import { Hanken_Grotesk, Hind_Siliguri } from "next/font/google";
import { PawPrint } from "lucide-react";
import { Suspense } from "react";

import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

import "@/components/admin/login/admin-login-larkon.css";

import { APP_VERSION } from "@/lib/app-version";

const latin = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});
const bengali = Hind_Siliguri({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

function AdminLoginFormFallback() {
  return (
    <div className="pd-lk-auth-form" lang="bn" role="status" aria-live="polite">
      লোড হচ্ছে… / Loading…
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className={`pd-lk-auth ${latin.className} ${bengali.className}`}>
      <div className="pd-lk-auth-left">
        <div className="pd-lk-auth-inner">
          <div className="pd-lk-auth-logo">
            <span className="pd-lk-auth-logo-box" aria-hidden>
              <PawPrint size={20} />
            </span>
            <span className="pd-lk-auth-logo-text">
              Prani Doctor <small lang="bn">প্রাণী ডাক্তার</small>
            </span>
          </div>
          <Suspense fallback={<AdminLoginFormFallback />}>
            <AdminLoginForm platformVersion={APP_VERSION} />
          </Suspense>
        </div>
      </div>
      <aside className="pd-lk-auth-right" aria-hidden>
        <div className="pd-lk-auth-card">
          <PawPrint size={56} />
          <h3>Prani Doctor Admin</h3>
          <p>Veterinary services, farm operations and partner management in one place.</p>
          <p lang="bn">পশু চিকিৎসা, খামার ও পার্টনার ব্যবস্থাপনা এক জায়গায়।</p>
        </div>
      </aside>
    </div>
  );
}
