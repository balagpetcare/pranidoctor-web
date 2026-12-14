"use client";

import Link from "next/link";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

/** Larkon footer (`footer.footer`, gradient `.footer-text`). */
export function AdminFooter() {
  const { t, lang } = useAdminI18n();
  const year = new Date().getFullYear();
  return (
    <footer className="footer" role="contentinfo" lang={lang}>
      <div className="w-full text-center">
        © {year}{" "}
        <Link href="/admin" className="fw-bold footer-text" style={{ fontWeight: 700 }}>
          {t("brand.name")}
        </Link>{" "}
        · {t("shell.footerPanel")}
      </div>
    </footer>
  );
}
