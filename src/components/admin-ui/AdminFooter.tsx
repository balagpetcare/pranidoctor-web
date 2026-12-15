"use client";

import Link from "next/link";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

export type AdminFooterProps = Readonly<{ portalMode?: boolean }>;

export function AdminFooter({ portalMode = false }: AdminFooterProps) {
  const { t, lang } = useAdminI18n();
  const year = new Date().getFullYear();
  return (
    <footer className="footer" role="contentinfo" lang={lang}>
      <div className="w-full text-center">
        © {year}{" "}
        <Link href={portalMode ? "/portal" : "/admin"} className="fw-bold footer-text" style={{ fontWeight: 700 }}>
          {portalMode ? "Prani Doctor" : t("brand.name")}
        </Link>{" "}
        · {portalMode ? "External Portal" : t("shell.footerPanel")}
      </div>
    </footer>
  );
}
