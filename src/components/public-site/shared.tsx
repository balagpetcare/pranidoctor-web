import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Bird, Beef, BookOpen, CheckCircle2, ClipboardList, HeartPulse, House, MapPin, Package, PawPrint, Smartphone, Star, Stethoscope, Syringe, UserRound } from "lucide-react";
import { safeImage, type Category, type PageMeta, type Provider, type PublicItem, type Result } from "@/lib/public-site/data";
import type { PublicLocale } from "@/lib/public-site/locale";
import { ScrollRow } from "./interactive";

export const tr = (locale: PublicLocale, bn: string, en: string) => locale === "bn" ? bn : en;
export const categoryInfo: Record<Category, { bn: string; en: string; icon: typeof Stethoscope }> = {
  emergency_doctor: { bn: "জরুরি পশুচিকিৎসক", en: "Emergency doctor", icon: HeartPulse },
  cattle_goat: { bn: "গরু ও ছাগলের ডাক্তার", en: "Cattle and goat doctor", icon: Beef },
  poultry_duck: { bn: "হাঁস-মুরগির ডাক্তার", en: "Poultry and duck doctor", icon: Bird },
  pet: { bn: "পোষা প্রাণীর ডাক্তার", en: "Pet doctor", icon: PawPrint },
  ai_technician: { bn: "কৃত্রিম প্রজনন টেকনিশিয়ান", en: "AI technician", icon: Syringe },
  health_worker: { bn: "প্রাণিস্বাস্থ্যকর্মী", en: "Animal health worker", icon: ClipboardList },
  home_visit: { bn: "বাড়িতে চিকিৎসা", en: "Home visit", icon: House },
};
export function categoryLabel(locale: PublicLocale, key: Category) { return tr(locale, categoryInfo[key].bn, categoryInfo[key].en); }

export function Breadcrumb({ locale, items }: { locale: PublicLocale; items: Array<[string, string?]> }) {
  return <nav className="pw-container pw-breadcrumb" aria-label={tr(locale, "পথনির্দেশ", "Breadcrumb")}>
    <Link href="/">{tr(locale, "হোম", "Home")}</Link>{items.map(([label, href], i) => <span key={i}> / {href ? <Link href={href}>{label}</Link> : <span aria-current="page">{label}</span>}</span>)}
  </nav>;
}
export function Intro({ title, description }: { title: string; description?: string }) {
  return <div className="pw-intro"><h1>{title}</h1>{description && <p>{description}</p>}</div>;
}
export function Section({ title, description, href, linkLabel, children, locale }: {
  title: string; description?: string; href?: string; linkLabel?: string; children: React.ReactNode; locale: PublicLocale;
}) {
  return <section className="pw-section"><div className="pw-container">
    <div className="pw-section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>
      {href && <Link className="pw-text-link" href={href}>{linkLabel || tr(locale, "সব দেখুন", "View all")} <ArrowRight size={16} style={{ display: "inline" }} /></Link>}</div>
    {children}
  </div></section>;
}
export function State({ locale, state, href }: { locale: PublicLocale; state: "empty" | "unavailable"; href?: string }) {
  return <div className="pw-state" role="status"><strong>{state === "empty" ? tr(locale, "কোনো তথ্য পাওয়া যায়নি", "No results found") : tr(locale, "তথ্য এখন পাওয়া যাচ্ছে না", "Information is unavailable")}</strong>
    <p className="pw-muted">{state === "empty" ? tr(locale, "অন্য ফিল্টার দিয়ে চেষ্টা করুন অথবা পরে আবার দেখুন।", "Try different filters or check again later.") : tr(locale, "কিছুক্ষণ পরে আবার চেষ্টা করুন।", "Please try again later.")}</p>
    {href && <Link className="pw-btn pw-btn-outline" href={href}>{tr(locale, "আবার দেখুন", "Try again")}</Link>}</div>;
}
export function ResultState({ locale, result, href }: { locale: PublicLocale; result: Exclude<Result<unknown>, { state: "ok" }>; href?: string }) {
  return <State locale={locale} state={result.state === "missing" ? "empty" : "unavailable"} href={href} />;
}
export function Media({ src, icon: Icon }: { src?: string | null; icon: typeof BookOpen }) {
  const image = safeImage(src);
  return <div className="pw-card-media">{image ? <Image src={image} alt="" fill unoptimized sizes="(max-width: 760px) 90vw, 350px" /> : <Icon size={37} strokeWidth={1.6} aria-hidden />}</div>;
}
export function CategoryCard({ locale, category }: { locale: PublicLocale; category: Category }) {
  const info = categoryInfo[category]; const Icon = info.icon;
  const art = category === "cattle_goat" ? "/customer-web/hero-farm-vet.png" :
    category === "pet" ? "/customer-web/pet-care.png" : category === "ai_technician" ? "/customer-web/breeding-service.png" : undefined;
  return <Link className="pw-card" href={`/services/${category}`}><div className="pw-card-media">
    {art ? <Image src={art} alt="" fill sizes="(max-width: 760px) 76vw, 300px" /> : <Icon size={40} strokeWidth={1.6} />}</div>
    <div className="pw-card-body"><h3>{categoryLabel(locale, category)}</h3><span className="pw-card-link">{tr(locale, "সেবা দেখুন", "Explore service")} <ArrowRight size={16} /></span></div></Link>;
}
export function ProviderCard({ locale, provider }: { locale: PublicLocale; provider: Provider }) {
  const photo = safeImage(provider.photoUrl);
  const kind = provider.kind === "DOCTOR" ? tr(locale, "পশুচিকিৎসক", "Veterinarian") : provider.kind === "AI_TECHNICIAN" ? tr(locale, "প্রজনন টেকনিশিয়ান", "AI technician") : tr(locale, "স্বাস্থ্যকর্মী", "Health worker");
  return <article className="pw-card"><div className="pw-card-body">
    <div className="pw-person-head"><span className="pw-avatar">{photo ? <Image src={photo} alt="" fill unoptimized sizes="52px" style={{ objectFit: "cover" }} /> : <UserRound size={25} />}</span>
      <div><h3>{provider.name}</h3><p className="pw-muted">{provider.subtitle || kind}</p></div></div>
    <div className="pw-card-meta"><span className="pw-chip">{kind}</span>
      {provider.verified && <span className="pw-chip"><CheckCircle2 size={13} />{tr(locale, "যাচাইকৃত", "Verified")}</span>}
      {provider.rating.count > 0 && <span className="pw-chip pw-chip-gold"><Star size={13} />{provider.rating.avg} ({provider.rating.count})</span>}</div>
    {provider.experienceYears !== null && <p className="pw-muted">{tr(locale, "অভিজ্ঞতা", "Experience")} · {provider.experienceYears} {tr(locale, "বছর", "years")}</p>}
    <Link className="pw-card-link" href={`/providers/${provider.kind}/${encodeURIComponent(provider.id)}`}>{tr(locale, "প্রোফাইল দেখুন", "View profile")} <ArrowRight size={16} /></Link>
  </div></article>;
}
export function itemHref(item: PublicItem) {
  const id = encodeURIComponent(item.id);
  switch (item.type) {
    case "guide": return `/guides/${id}`;
    case "station": return `/bull-stations/${id}`;
    case "bull": return `/bulls/${id}`;
    case "product": return `/shop/product/${id}`;
    case "provider": return item.providerKind ? `/providers/${item.providerKind}/${id}` : "/doctors";
  }
}
export function ItemCard({ locale, item }: { locale: PublicLocale; item: PublicItem }) {
  const Icon = item.type === "guide" ? BookOpen : item.type === "product" ? Package : item.type === "provider" ? UserRound : Beef;
  return <article className="pw-card"><Media src={item.imageUrl} icon={Icon} /><div className="pw-card-body">
    {item.category && <div className="pw-card-meta"><span className="pw-chip">{item.category}</span></div>}
    <h3>{item.title}</h3>{(item.summary || item.area) && <p className="pw-muted">{item.summary || item.area}</p>}
    <Link className="pw-card-link" href={itemHref(item)}>{tr(locale, "বিস্তারিত", "View details")} <ArrowRight size={16} /></Link>
  </div></article>;
}
export function AppBand({ locale }: { locale: PublicLocale }) {
  return <section className="pw-section"><div className="pw-container"><div className="pw-band">
    <div><h2>{tr(locale, "পরবর্তী ধাপ অ্যাপে করুন", "Continue in the app")}</h2>
      <p>{tr(locale, "সেবা অনুরোধ ও ব্যক্তিগত কাজের জন্য প্রাণী ডক্টর অ্যাপ ব্যবহার করুন।", "Use the PraniDoctor app for service requests and personal activity.")}</p>
      <div className="pw-actions"><Link className="pw-btn pw-btn-primary" href="/get-app"><Smartphone size={18} />{tr(locale, "অ্যাপ সম্পর্কে জানুন", "Get the app")}</Link></div></div>
    <div className="pw-phone" aria-hidden /></div></div></section>;
}
export function Pager({ locale, meta, path, params }: { locale: PublicLocale; meta: PageMeta; path: string; params: Record<string, string> }) {
  function href(page: number) { const q = new URLSearchParams(params); q.set("page", String(page)); return `${path}?${q.toString()}`; }
  return <nav className="pw-pager" aria-label={tr(locale, "পৃষ্ঠা পরিবর্তন", "Pagination")}>
    {meta.page > 1 && <Link className="pw-btn pw-btn-outline" href={href(meta.page - 1)}><ArrowLeft size={16} />{tr(locale, "আগের", "Previous")}</Link>}
    <span>{tr(locale, "পৃষ্ঠা", "Page")} {meta.page}</span>
    {meta.hasMore && <Link className="pw-btn pw-btn-outline" href={href(meta.page + 1)}>{tr(locale, "পরের", "Next")} <ArrowRight size={16} /></Link>}
  </nav>;
}
export function CardsRow({ locale, children }: { locale: PublicLocale; children: React.ReactNode }) { return <ScrollRow locale={locale}>{children}</ScrollRow>; }
export function AreaLine({ children }: { children: React.ReactNode }) { return <span className="pw-card-meta"><MapPin size={16} />{children}</span>; }
