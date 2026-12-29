"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef } from "react";
import { Menu, Moon, PawPrint, Search, Smartphone, Sun, X } from "lucide-react";
import type { PublicLocale, PublicTheme } from "@/lib/public-site/locale";

const links = [
  ["/services", "সেবাসমূহ", "Services"],
  ["/doctors", "ডাক্তার", "Doctors"],
  ["/bull-stations", "বুল স্টেশন", "Bull stations"],
  ["/shop", "পণ্যের ক্যাটালগ", "Catalogue"],
  ["/guides", "গাইড", "Guides"],
  ["/about", "আমাদের সম্পর্কে", "About"],
] as const;

export function PublicNavigation({ locale, theme }: { locale: PublicLocale; theme: PublicTheme }) {
  const pathname = usePathname();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const t = (bn: string, en: string) => locale === "bn" ? bn : en;
  function preference(name: string, value: string) {
    document.cookie = `${name}=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;
    router.refresh();
  }
  function navLinks(close = false) {
    return links.map(([href, bn, en]) => <Link key={href} href={href}
      aria-current={pathname === href || pathname.startsWith(href + "/") ? "page" : undefined}
      onClick={close ? () => dialog.current?.close() : undefined}>{t(bn, en)}</Link>);
  }
  return <header className="pw-header">
    <div className="pw-container pw-header-inner">
      <Link className="pw-brand" href="/" aria-label={t("প্রাণী ডাক্তার হোম", "PraniDoctor home")}>
        <span className="pw-brand-mark"><PawPrint size={23} aria-hidden /></span>
        <span>{t("প্রাণী ডাক্তার", "PraniDoctor")}<small>PraniDoctor</small></span>
      </Link>
      <nav className="pw-desktop-nav" aria-label={t("প্রধান নেভিগেশন", "Main navigation")}>{navLinks()}</nav>
      <div className="pw-header-actions">
        <Link className="pw-icon-btn" href="/search" aria-label={t("সাইটে খুঁজুন", "Search site")}><Search size={19} /></Link>
        <button className="pw-icon-btn pw-theme" type="button"
          aria-label={theme === "dark" ? t("হালকা থিম", "Use light theme") : t("গাঢ় থিম", "Use dark theme")}
          onClick={() => preference("pd-public-theme", theme === "dark" ? "light" : "dark")}>
          {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        <button className="pw-language" type="button" onClick={() => preference("pd-public-locale", locale === "bn" ? "en" : "bn")}>
          {locale === "bn" ? "EN" : "বাংলা"}
        </button>
        <Link className="pw-btn pw-btn-accent pw-desktop-app" href="/get-app"><Smartphone size={18} />{t("অ্যাপ নিন", "Get app")}</Link>
        <button ref={opener} className="pw-icon-btn pw-menu-btn" type="button" aria-label={t("মেনু খুলুন", "Open menu")}
          aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><Menu size={22} /></button>
      </div>
    </div>
    <dialog ref={dialog} className="pw-dialog" onClose={() => opener.current?.focus()}
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="pw-dialog-inner">
        <div className="pw-dialog-heading"><strong>{t("মেনু", "Menu")}</strong>
          <button className="pw-icon-btn" type="button" aria-label={t("মেনু বন্ধ করুন", "Close menu")} onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        <nav className="pw-drawer-nav" aria-label={t("মোবাইল নেভিগেশন", "Mobile navigation")}>
          <Link href="/" onClick={() => dialog.current?.close()}>{t("হোম", "Home")}</Link>
          {navLinks(true)}
          <Link href="/help" onClick={() => dialog.current?.close()}>{t("সহায়তা", "Help")}</Link>
          <Link href="/get-app" onClick={() => dialog.current?.close()}>{t("অ্যাপ নিন", "Get app")}</Link>
        </nav>
      </div>
    </dialog>
  </header>;
}
