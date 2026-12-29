import Link from "next/link";
import { ArrowRight, BookOpen, Check, Search, Smartphone, X } from "lucide-react";
import { notFound } from "next/navigation";
import { getPublicPreferences, type PublicLocale } from "@/lib/public-site/locale";
import { categories, categorySchema, getHub, getOffering, getProvider, getProviders, getPublicList, idSchema, kindSchema } from "@/lib/public-site/data";
import { AreaPicker, FilterSheet, Hero } from "./interactive";
import { AppBand, Breadcrumb, CardsRow, CategoryCard, categoryLabel, Intro, ItemCard, Pager, ProviderCard, ResultState, Section, State, tr } from "./shared";
import { Faq } from "./information";

export type Query = Record<string, string | string[] | undefined>;
export type QueryProps = { searchParams: Promise<Query> };
export const single = (value: string | string[] | undefined) => typeof value === "string" ? value : "";
export function pageNumber(value: string) { const n = Number(value); return Number.isInteger(n) && n >= 1 && n <= 20 ? n : 1; }
const sorts = ["recommended", "rating", "fee_low", "experience"] as const;
const sortLabels = [
  ["প্রস্তাবিত", "Recommended"], ["রেটিং", "Rating"], ["কম ফি", "Lowest fee"], ["অভিজ্ঞতা", "Experience"],
] as const;

function Finder({ locale }: { locale: PublicLocale }) {
  const t = (bn: string, en: string) => tr(locale, bn, en);
  const doctorCategories = ["emergency_doctor", "cattle_goat", "poultry_duck", "pet", "home_visit"] as const;
  return <div className="pw-container"><div className="pw-finder"><h2>{t("আপনার এলাকার সেবা খুঁজুন", "Find care in your area")}</h2>
    <form action="/doctors" className="pw-finder-form">
      <div><label className="pw-field-label" htmlFor="finder-category">{t("সেবার ধরন", "Service type")}</label>
        <select id="finder-category" name="category" defaultValue=""><option value="">{t("সব পশুচিকিৎসক", "All veterinarians")}</option>
          {doctorCategories.map(c => <option key={c} value={c}>{categoryLabel(locale, c)}</option>)}</select></div>
      <AreaPicker locale={locale} />
      <button className="pw-btn pw-btn-primary" type="submit"><Search size={18} />{t("খুঁজুন", "Find")}</button>
    </form></div></div>;
}

export async function HomePage() {
  const { locale } = await getPublicPreferences();
  const t = (bn: string, en: string) => tr(locale, bn, en);
  const [hub, doctors, guides] = await Promise.all([getHub(), getProviders({ kind: "DOCTOR", limit: 8 }), getPublicList("guides", locale, { limit: 8 })]);
  return <>
    <Hero locale={locale} /><Finder locale={locale} />
    <Section locale={locale} title={t("সেবার ধরন বেছে নিন", "Explore services")} href="/services">
      <CardsRow locale={locale}>{(hub.state === "ok" ? hub.data.data.categories.map(c => c.key) : [...categories]).map(c => <CategoryCard key={c} locale={locale} category={c} />)}</CardsRow>
    </Section>
    <Section locale={locale} title={t("যেভাবে কাজ করে", "How it works")} href="/how-it-works" linkLabel={t("বিস্তারিত", "Learn more")}>
      <div className="pw-grid pw-grid-four">{[
        [t("সেবা খুঁজুন", "Find a service"), t("প্রাণীর ধরন ও এলাকা বেছে নিন।", "Choose an animal type and area.")],
        [t("প্রোফাইল দেখুন", "Explore profiles"), t("সেবাদাতার প্রকাশিত তথ্য দেখুন।", "Read published provider information.")],
        [t("অ্যাপ নিন", "Get the app"), t("পরবর্তী ধাপের জন্য অ্যাপ খুলুন।", "Open the app for the next step.")],
        [t("অ্যাপে অনুরোধ করুন", "Request in the app"), t("ব্যক্তিগত তথ্য ও অনুরোধ অ্যাপে দিন।", "Submit personal details and requests in the app.")],
      ].map(([title, desc], i) => <div className="pw-panel pw-step" key={title}><span className="pw-step-number">{i + 1}</span><h3>{title}</h3><p className="pw-muted">{desc}</p></div>)}</div>
    </Section>
    <Section locale={locale} title={t("পশুচিকিৎসক", "Veterinarians")} href="/doctors">
      {doctors.state === "ok" && doctors.data.data.length > 0
        ? <CardsRow locale={locale}>{doctors.data.data.map(p => <ProviderCard key={p.id} locale={locale} provider={p} />)}</CardsRow>
        : <ResultState locale={locale} result={doctors.state === "ok" ? { state: "missing" } : doctors} href="/doctors" />}
    </Section>
    <Section locale={locale} title={t("গাইড ও ব্লগ", "Guides and articles")} href="/guides">
      {guides.state === "ok" && guides.data.data.length > 0
        ? <CardsRow locale={locale}>{guides.data.data.map(g => <ItemCard key={g.id} locale={locale} item={g} />)}</CardsRow>
        : <ResultState locale={locale} result={guides.state === "ok" ? { state: "missing" } : guides} href="/guides" />}
    </Section>
    <Section locale={locale} title={t("আরও দেখুন", "More to explore")}>
      <div className="pw-browse">{[
        ["/guides", t("গাইড ও ব্লগ", "Guides and articles"), BookOpen],
        ["/shop", t("পণ্যের ক্যাটালগ", "Product catalogue"), Check],
        ["/bull-stations", t("বুল স্টেশন", "Bull stations"), Check],
        ["/partners", t("অংশীদার হোন", "For partners"), Smartphone],
      ].map(([href, label, Icon]) => {
        const I = Icon as typeof BookOpen;
        return <Link key={String(href)} href={String(href)} className="pw-panel"><span className="pw-symbol"><I size={22} /></span><strong>{String(label)}</strong><ArrowRight size={17} /></Link>;
      })}</div>
    </Section>
    <AppBand locale={locale} />
    <Section locale={locale} title={t("সাধারণ জিজ্ঞাসা", "Common questions")} href="/help"><Faq locale={locale} /></Section>
    <Section locale={locale} title={t("সেবাদাতা বা প্রতিষ্ঠান?", "Are you a provider or organisation?")}><Link className="pw-btn pw-btn-primary" href="/partners">{t("অংশীদার তথ্য দেখুন", "Explore partner information")} <ArrowRight size={18} /></Link></Section>
  </>;
}

export async function ServicesPage() {
  const { locale } = await getPublicPreferences();
  return <><Breadcrumb locale={locale} items={[[tr(locale, "সেবা", "Services")]]} /><div className="pw-container">
    <Intro title={tr(locale, "প্রাণিসেবা", "Animal care services")} description={tr(locale, "প্রয়োজন অনুযায়ী সেবার ধরন বেছে নিন।", "Choose a service that fits your needs.")} />
    <div className="pw-grid">{categories.map(c => <CategoryCard key={c} locale={locale} category={c} />)}</div>
  </div><AppBand locale={locale} /></>;
}

function FilterForm({ locale, query, category }: { locale: PublicLocale; query: Query; category?: string }) {
  const t = (bn: string, en: string) => tr(locale, bn, en);
  return <form className="pw-filter-form" method="get">
    {category && <input type="hidden" name="category" value={category} />}
    {!category && <div><label className="pw-field-label">{t("ডাক্তারের নাম", "Doctor name")}
      <input className="pw-input" name="q" defaultValue={single(query.q)} minLength={2} maxLength={100} />
    </label></div>}
    <AreaPicker locale={locale} initialId={single(query.areaId)} initialLabel={single(query.areaLabel)} />
    <div><label className="pw-field-label">{t("সাজান", "Sort by")}
      <select name="sort" aria-label={t("সাজান", "Sort by")} defaultValue={sorts.includes(single(query.sort) as typeof sorts[number]) ? single(query.sort) : "recommended"}>
        {sorts.map((s, i) => <option key={s} value={s}>{locale === "bn" ? sortLabels[i][0] : sortLabels[i][1]}</option>)}
      </select></label></div>
    <button className="pw-btn pw-btn-primary" type="submit">{t("ফিল্টার প্রয়োগ করুন", "Apply filters")}</button>
    <Link className="pw-text-link" href={category ? `/services/${category}` : "/doctors"}><X size={16} style={{ display: "inline" }} /> {t("ফিল্টার মুছুন", "Clear filters")}</Link>
  </form>;
}

async function ProviderListing({ locale, query, category }: { locale: PublicLocale; query: Query; category?: string }) {
  const validCategory = categorySchema.safeParse(category);
  const area = idSchema.safeParse(single(query.areaId));
  const sort = sorts.includes(single(query.sort) as typeof sorts[number]) ? single(query.sort) : "recommended";
  const page = pageNumber(single(query.page));
  const q = !validCategory.success ? single(query.q).trim().slice(0, 100) : "";
  const params: Record<string, string> = { sort, ...(validCategory.success ? { category: validCategory.data } : {}), ...(area.success ? { areaId: area.data, areaLabel: single(query.areaLabel).slice(0, 100) } : {}) };
  const filter = <FilterForm locale={locale} query={query} {...(validCategory.success ? { category: validCategory.data } : {})} />;
  if (q.length >= 2) {
    const result = await getPublicList("search", locale, { q, types: "provider", providerKind: "DOCTOR", areaId: area.success ? area.data : undefined, page, limit: 15 });
    return <div className="pw-results-layout"><aside className="pw-filter-rail">{filter}</aside>
      <div><FilterSheet locale={locale}>{filter}</FilterSheet>
        {result.state !== "ok" ? <ResultState locale={locale} result={result} /> : !result.data.data.length ? <State locale={locale} state="empty" /> :
          <><div className="pw-grid">{result.data.data.map(p => <ItemCard key={p.id} locale={locale} item={p} />)}</div>
            <Pager locale={locale} meta={result.data.meta} path="/doctors" params={{ ...params, q }} /></>}
      </div></div>;
  }
  const result = await getProviders({ ...(validCategory.success ? { category: validCategory.data } : { kind: "DOCTOR" }), sort, areaId: area.success ? area.data : undefined, page, limit: 15 });
  return <div className="pw-results-layout">
    <aside className="pw-filter-rail">{filter}</aside>
    <div><FilterSheet locale={locale}>{filter}</FilterSheet>
      {result.state !== "ok" ? <ResultState locale={locale} result={result} /> : result.data.data.length === 0 ? <State locale={locale} state="empty" /> :
        <><div className="pw-grid">{result.data.data.map(p => <ProviderCard key={p.id} locale={locale} provider={p} />)}</div>
          <Pager locale={locale} meta={result.data.meta} path={validCategory.success ? `/services/${validCategory.data}` : "/doctors"} params={params} /></>}
    </div>
  </div>;
}

export async function DoctorsPage({ searchParams }: QueryProps) {
  const [{ locale }, query] = await Promise.all([getPublicPreferences(), searchParams]);
  const category = categorySchema.safeParse(single(query.category));
  if (category.success && ["ai_technician", "health_worker"].includes(category.data)) {
    const { redirect } = await import("next/navigation");
    const area = idSchema.safeParse(single(query.areaId));
    const q = new URLSearchParams();
    if (area.success) { q.set("areaId", area.data); q.set("areaLabel", single(query.areaLabel).slice(0, 100)); }
    redirect(`/services/${category.data}?${q}`);
  }
  return <><Breadcrumb locale={locale} items={[[tr(locale, "পশুচিকিৎসক", "Doctors")]]} /><div className="pw-container">
    <Intro title={tr(locale, "পশুচিকিৎসক খুঁজুন", "Find veterinarians")} description={tr(locale, "এলাকা ও সেবার ধরন অনুযায়ী প্রোফাইল দেখুন।", "Browse profiles by area and service.")} />
    {category.success && <div className="pw-notice">{categoryLabel(locale, category.data)} <Link href="/doctors" className="pw-text-link">{tr(locale, "সব দেখুন", "View all")}</Link></div>}
    <ProviderListing locale={locale} query={query} {...(category.success ? { category: category.data } : {})} />
  </div><AppBand locale={locale} /></>;
}

export async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Query> }) {
  const [{ locale }, p, query] = await Promise.all([getPublicPreferences(), params, searchParams]);
  const category = categorySchema.safeParse(p.slug);
  if (!category.success) notFound();
  const label = categoryLabel(locale, category.data);
  return <><Breadcrumb locale={locale} items={[[tr(locale, "সেবা", "Services"), "/services"], [label]]} /><div className="pw-container">
    <Intro title={label} description={tr(locale, "প্রকাশিত সেবাদাতার প্রোফাইল দেখুন।", "Browse published service provider profiles.")} />
    <ProviderListing locale={locale} query={query} category={category.data} />
  </div><AppBand locale={locale} /></>;
}

export async function ProviderPage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const [{ locale }, p] = await Promise.all([getPublicPreferences(), params]);
  const kind = kindSchema.safeParse(p.kind);
  if (!kind.success || !idSchema.safeParse(p.id).success) notFound();
  const result = await getProvider(kind.data, p.id);
  if (result.state === "missing") notFound();
  if (result.state !== "ok") return <div className="pw-container pw-section"><ResultState locale={locale} result={result} /></div>;
  const pData = result.data.data;
  return <><Breadcrumb locale={locale} items={[[tr(locale, "সেবাদাতা", "Providers"), "/doctors"], [pData.name]]} />
    <div className="pw-container"><Intro title={pData.name} description={pData.subtitle || undefined} />
      <div className="pw-detail"><div className="pw-detail-main">
        <ProviderCard locale={locale} provider={pData} />
        {pData.bio && <section className="pw-panel"><h2>{tr(locale, "পরিচিতি", "About")}</h2><p className="pw-prose">{pData.bio}</p></section>}
        {pData.coverageAreas.length > 0 && <section className="pw-panel"><h2>{tr(locale, "সেবার এলাকা", "Coverage areas")}</h2><p>{pData.coverageAreas.map(a => locale === "bn" ? a.nameBn || a.name : a.name).join(" · ")}</p></section>}
        <section><h2>{tr(locale, "সেবাসমূহ", "Services")}</h2><div className="pw-grid">
          {pData.services.map(s => <article className="pw-panel" key={s.id}><h3>{s.title}</h3>{s.description && <p className="pw-muted">{s.description}</p>}
            <Link className="pw-text-link" href={`/services/offerings/${encodeURIComponent(s.id)}`}>{tr(locale, "সেবা দেখুন", "View service")} <ArrowRight size={16} style={{ display: "inline" }} /></Link></article>)}
        </div>{pData.services.length === 0 && <State locale={locale} state="empty" />}</section>
      </div><aside className="pw-panel"><h3>{tr(locale, "অ্যাপে অনুরোধ করুন", "Request in the app")}</h3><p className="pw-muted">{tr(locale, "ব্যক্তিগত অনুরোধ অ্যাপে করা যায়।", "Personal requests are handled in the app.")}</p>
        <Link className="pw-btn pw-btn-primary" href="/get-app">{tr(locale, "অ্যাপ দেখুন", "Get app")}</Link></aside></div>
    </div></>;
}

export async function OfferingPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ locale }, { id }] = await Promise.all([getPublicPreferences(), params]);
  if (!idSchema.safeParse(id).success) notFound();
  const result = await getOffering(id);
  if (result.state === "missing") notFound();
  if (result.state !== "ok") return <div className="pw-container pw-section"><ResultState locale={locale} result={result} /></div>;
  const offering = result.data.data.offering;
  const owner = await getProvider(offering.provider.kind, offering.provider.id);
  if (owner.state === "missing" || (owner.state === "ok" && !owner.data.data.services.some(s => s.id === id))) notFound();
  if (owner.state !== "ok") return <div className="pw-container pw-section"><ResultState locale={locale} result={owner} /></div>;
  return <><Breadcrumb locale={locale} items={[[tr(locale, "সেবা", "Services"), "/services"], [offering.title]]} /><div className="pw-container">
    <Intro title={offering.title} /><div className="pw-detail"><div className="pw-panel pw-detail-main">
      {offering.description && <p className="pw-prose">{offering.description}</p>}
      {offering.includes.length > 0 && <section><h2>{tr(locale, "যা অন্তর্ভুক্ত", "What is included")}</h2><ul>{offering.includes.map(i => <li key={i}>{i}</li>)}</ul></section>}
      <p>{tr(locale, "সেবাদাতা", "Provider")} · <Link className="pw-text-link" href={`/providers/${offering.provider.kind}/${offering.provider.id}`}>{offering.provider.name}</Link></p>
      <p>{tr(locale, "সেবা ফি", "Service fee")} · ৳{offering.priceBdt}</p>
      {offering.durationMinutes !== null && <p>{tr(locale, "সময়", "Duration")} · {offering.durationMinutes} {tr(locale, "মিনিট", "minutes")}</p>}
    </div><aside className="pw-panel"><Link className="pw-btn pw-btn-primary" href="/get-app">{tr(locale, "অ্যাপে যান", "Continue in app")} <ArrowRight size={16} /></Link></aside></div>
  </div></>;
}
