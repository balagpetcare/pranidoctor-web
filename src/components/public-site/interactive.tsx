"use client";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ChevronDown, MapPin, Pause, Play, Search, SlidersHorizontal, X } from "lucide-react";
import type { PublicLocale } from "@/lib/public-site/locale";

const slides = [
  { image: "/customer-web/hero-farm-vet.png", bn: "খামার ও প্রাণীর যত্নে বিশ্বস্ত সহায়তা", en: "Care for your animals and farm", href: "/services" },
  { image: "/customer-web/breeding-service.png", bn: "প্রজনন সেবা সম্পর্কে জানুন", en: "Explore breeding services", href: "/bull-stations" },
  { image: "/customer-web/pet-care.png", bn: "পোষা প্রাণীর যত্ন খুঁজুন", en: "Explore pet care", href: "/services/pet" },
] as const;

export function Hero({ locale }: { locale: PublicLocale }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const t = (bn: string, en: string) => locale === "bn" ? bn : en;
  useEffect(() => {
    if (!playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex(i => (i + 1) % slides.length), 7000);
    return () => window.clearInterval(timer);
  }, [playing]);
  const slide = slides[index];
  return <section className="pw-hero" aria-label={t("প্রধান পরিচিতি", "Highlights")}>
    <div className="pw-container pw-hero-grid">
      <div className="pw-hero-copy">
        <span className="pw-eyebrow"><span className="pw-dot" />{t("প্রাণিসেবা ও খামার সহায়তা", "Animal care and farm support")}</span>
        <h1>{locale === "bn" ? slide.bn : slide.en}</h1>
        <p>{t("প্রাণিসেবা সম্পর্কে জানুন, কাছাকাছি সেবাদাতা খুঁজুন এবং অ্যাপে পরবর্তী ধাপে যান।", "Explore animal care, find service providers and continue in the app.")}</p>
        <div className="pw-actions"><Link href={slide.href} className="pw-btn pw-btn-primary">{t("সেবা দেখুন", "Explore services")} <ArrowRight size={18} /></Link>
          <Link href="/how-it-works" className="pw-btn pw-btn-outline">{t("যেভাবে কাজ করে", "How it works")}</Link></div>
        <div className="pw-slider-controls">
          <button type="button" className="pw-icon-btn" aria-label={t("আগের স্লাইড", "Previous slide")} onClick={() => setIndex(i => (i + slides.length - 1) % slides.length)}><ArrowLeft size={18} /></button>
          {slides.map((s, i) => <button key={s.image} type="button" className={`pw-slide-dot ${i === index ? "active" : ""}`} aria-label={`${t("স্লাইড", "Slide")} ${i + 1}`} aria-current={i === index ? "true" : undefined} onClick={() => setIndex(i)} />)}
          <button type="button" className="pw-icon-btn" aria-label={t("পরের স্লাইড", "Next slide")} onClick={() => setIndex(i => (i + 1) % slides.length)}><ArrowRight size={18} /></button>
          <button type="button" className="pw-icon-btn pw-play" aria-label={playing ? t("স্লাইড থামান", "Pause slides") : t("স্লাইড চালান", "Play slides")} onClick={() => setPlaying(p => !p)}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
        </div>
      </div>
      <div className="pw-hero-art"><Image src={slide.image} alt="" fill priority={index === 0} sizes="(max-width: 760px) 100vw, 52vw" /></div>
    </div>
  </section>;
}

type AreaHit = { id: string; name: string; nameBn?: string | null; nameEn?: string | null; type: string; breadcrumb?: string };
export function AreaPicker({ locale, initialId = "", initialLabel = "" }: { locale: PublicLocale; initialId?: string; initialLabel?: string }) {
  const fieldId = useId();
  const optionsId = fieldId + "-options";
  const [text, setText] = useState(initialLabel);
  const [id, setId] = useState(initialId);
  const [hits, setHits] = useState<AreaHit[]>([]);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const t = (bn: string, en: string) => locale === "bn" ? bn : en;
  useEffect(() => {
    if (id || text.trim().length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setStatus("loading");
      try {
        const response = await fetch(`/api/public-area?q=${encodeURIComponent(text.trim())}&locale=${locale}`, { signal: controller.signal });
        if (!response.ok) throw new Error("unavailable");
        const data = await response.json() as AreaHit[];
        if (!controller.signal.aborted) { setHits(data); setStatus("idle"); setActive(-1); }
      } catch { if (!controller.signal.aborted) { setHits([]); setStatus("error"); } }
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [text, id, locale]);
  function choose(hit: AreaHit) {
    setId(hit.id); setText((locale === "bn" ? hit.nameBn : hit.nameEn) || hit.name); setOpen(false); setHits([]); input.current?.focus();
  }
  return <div className="pw-area-picker" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
    <label className="pw-field-label" htmlFor={fieldId}>{t("এলাকা", "Area")}</label>
    <div className="pw-input-wrap"><MapPin size={19} aria-hidden />
      <input ref={input} id={fieldId} value={text} placeholder={t("জেলা বা উপজেলা লিখুন", "Enter district or upazila")} autoComplete="off"
        role="combobox" aria-expanded={open && hits.length > 0} aria-controls={optionsId}
        aria-activedescendant={active >= 0 ? `${optionsId}-${active}` : undefined}
        onFocus={() => setOpen(true)} onChange={e => { setText(e.target.value); setId(""); setHits([]); setStatus("idle"); setActive(-1); setOpen(true); }}
        onKeyDown={e => {
          if (e.key === "Escape") setOpen(false);
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive(i => Math.min(i + 1, hits.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setActive(i => Math.max(i - 1, 0)); }
          if (e.key === "Enter" && open && hits[active]) { e.preventDefault(); choose(hits[active]); }
        }} />
      {text && <button type="button" className="pw-clear" aria-label={t("এলাকা মুছুন", "Clear area")} onClick={() => { setText(""); setId(""); setHits([]); }}><X size={16} /></button>}
    </div>
    <input type="hidden" name="areaId" value={id} /><input type="hidden" name="areaLabel" value={id ? text : ""} />
    {open && !id && text.trim().length >= 2 && <div className="pw-area-results">
      {status === "loading" ? <p>{t("খুঁজছি…", "Searching…")}</p> : status === "error" ? <p>{t("এলাকা খোঁজা যাচ্ছে না।", "Area search is unavailable.")}</p> :
        hits.length ? <div id={optionsId} role="listbox">{hits.map((hit, i) => <button key={hit.id} id={`${optionsId}-${i}`} type="button" role="option" aria-selected={active === i} onClick={() => choose(hit)}>{hit.breadcrumb || (locale === "bn" ? hit.nameBn : hit.nameEn) || hit.name}</button>)}</div> :
        <p>{t("কোনো এলাকা পাওয়া যায়নি।", "No matching areas.")}</p>}
    </div>}
  </div>;
}

export function ScrollRow({ children, locale }: { children: React.ReactNode; locale: PublicLocale }) {
  const row = useRef<HTMLDivElement>(null);
  function scroll(direction: number) { row.current?.scrollBy({ left: direction * (row.current.clientWidth * .8), behavior: "smooth" }); }
  return <div className="pw-scroll-wrap"><div className="pw-scroll-controls">
    <button className="pw-icon-btn" type="button" aria-label={locale === "bn" ? "আগে" : "Scroll back"} onClick={() => scroll(-1)}><ArrowLeft size={18} /></button>
    <button className="pw-icon-btn" type="button" aria-label={locale === "bn" ? "পরে" : "Scroll forward"} onClick={() => scroll(1)}><ArrowRight size={18} /></button>
  </div><div className="pw-scroll-row" ref={row}>{children}</div></div>;
}

export function FilterSheet({ children, locale }: { children: React.ReactNode; locale: PublicLocale }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const t = (bn: string, en: string) => locale === "bn" ? bn : en;
  return <>
    <button ref={opener} type="button" className="pw-btn pw-btn-outline pw-filter-open" onClick={() => dialog.current?.showModal()}><SlidersHorizontal size={18} />{t("ফিল্টার", "Filters")} <ChevronDown size={16} /></button>
    <dialog ref={dialog} className="pw-dialog pw-filter-dialog" onClose={() => opener.current?.focus()} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div className="pw-dialog-inner"><div className="pw-dialog-heading"><strong>{t("ফিল্টার", "Filters")}</strong>
        <button type="button" className="pw-icon-btn" aria-label={t("বন্ধ করুন", "Close")} onClick={() => dialog.current?.close()}><X size={20} /></button></div>{children}</div>
    </dialog>
  </>;
}

export function SearchForm({ locale, initial = "" }: { locale: PublicLocale; initial?: string }) {
  return <form action="/search" className="pw-search-form">
    <label htmlFor="public-search" className="pw-field-label">{locale === "bn" ? "সাইটে খুঁজুন" : "Search the site"}</label>
    <div className="pw-input-wrap"><Search size={19} /><input id="public-search" name="q" defaultValue={initial} minLength={2} maxLength={100} required placeholder={locale === "bn" ? "ডাক্তার, গাইড বা পণ্য" : "Doctors, guides or products"} /></div>
    <button className="pw-btn pw-btn-primary" type="submit">{locale === "bn" ? "খুঁজুন" : "Search"}</button>
  </form>;
}
