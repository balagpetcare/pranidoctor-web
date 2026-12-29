import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Beef, BookOpen, Package, Search } from "lucide-react";
import { notFound } from "next/navigation";
import { backendAssetUrl, getBullDossier, getGuideCategories, getPublicItem, getPublicList, idSchema, type BullDossier as BullDossierData, type PublicItem } from "@/lib/public-site/data";
import { getPublicPreferences, type PublicLocale } from "@/lib/public-site/locale";
import { AreaPicker, SearchForm } from "./interactive";
import { AppBand, Breadcrumb, Intro, ItemCard, Pager, ResultState, Section, State, tr } from "./shared";
import { pageNumber, single, type QueryProps } from "./service-pages";

type ListingType = "guides" | "bull-stations" | "products";
function listingTitle(locale: PublicLocale, type: ListingType) {
  return type === "guides" ? tr(locale, "গাইড ও ব্লগ", "Guides and articles") :
    type === "bull-stations" ? tr(locale, "বুল স্টেশন", "Bull stations") : tr(locale, "পণ্যের ক্যাটালগ", "Product catalogue");
}
function listingPath(type: ListingType) { return type === "products" ? "/shop" : "/" + type; }
function apiPath(type: ListingType) { return type; }
export async function ShowcaseList({ type, searchParams }: QueryProps & { type: ListingType }) {
  const [{ locale }, query] = await Promise.all([getPublicPreferences(), searchParams]);
  const title = listingTitle(locale, type);
  const category = /^[A-Za-z0-9_-]{1,160}$/.test(single(query.category)) ? single(query.category) : "";
  const area = idSchema.safeParse(single(query.areaId));
  const page = pageNumber(single(query.page));
  const params: Record<string, string> = {
    ...(type === "guides" && category ? { category } : {}),
    ...(type === "bull-stations" && area.success ? { areaId: area.data, areaLabel: single(query.areaLabel).slice(0, 100) } : {}),
  };
  const [result, cats] = await Promise.all([
    getPublicList(apiPath(type), locale, { page, limit: 15, ...(type === "guides" && category ? { category } : {}), ...(type === "bull-stations" && area.success ? { areaId: area.data } : {}) }),
    type === "guides" ? getGuideCategories(locale) : Promise.resolve(null),
  ]);
  const description = type === "guides" ? tr(locale, "পর্যালোচিত ও প্রকাশিত প্রাণিসেবা বিষয়ক লেখা পড়ুন।", "Read reviewed and published animal care articles.") :
    type === "bull-stations" ? tr(locale, "প্রকাশের জন্য অনুমোদিত স্টেশনের তথ্য দেখুন।", "Browse stations approved for public display.") :
      tr(locale, "প্রকাশিত পণ্যের তথ্য দেখুন।", "Browse published product information.");
  return <><Breadcrumb locale={locale} items={[[title]]} /><div className="pw-container">
    <Intro title={title} description={description} />
    {type === "guides" && cats?.state === "ok" && cats.data.data.length > 0 && <nav className="pw-actions pw-filter-chips" aria-label={tr(locale, "বিষয়", "Categories")}>
      <Link className="pw-chip" href="/guides" aria-current={!category ? "page" : undefined}>{tr(locale, "সব", "All")}</Link>
      {cats.data.data.map(c => <Link key={c.slug} className="pw-chip" aria-current={category === c.slug ? "page" : undefined} href={`/guides?category=${encodeURIComponent(c.slug)}`}>{c.name}</Link>)}
    </nav>}
    {type === "bull-stations" && <form className="pw-panel pw-finder-form" method="get"><AreaPicker locale={locale} initialId={area.success ? area.data : ""} initialLabel={single(query.areaLabel)} />
      <button className="pw-btn pw-btn-primary" type="submit">{tr(locale, "খুঁজুন", "Search")}</button></form>}
    <div className="pw-section">
      {result.state !== "ok" ? <ResultState locale={locale} result={result} href={listingPath(type)} /> : !result.data.data.length ? <State locale={locale} state="empty" /> :
        <><div className="pw-grid">{result.data.data.map(i => <ItemCard key={i.id} locale={locale} item={i} />)}</div>
          <Pager locale={locale} meta={result.data.meta} path={listingPath(type)} params={params} /></>}
    </div>
  </div><AppBand locale={locale} /></>;
}
function formatDate(value: string | null, locale: PublicLocale) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { dateStyle: "medium", timeZone: "Asia/Dhaka" }).format(date);
}
function Body({ text }: { text: string }) {
  const clean = text.replace(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/gi, "\n## $1\n")
    .replace(/<li\b[^>]*>/gi, "\n- ").replace(/<\/?(?:p|div|li|br)\b[^>]*>/gi, "\n")
    .replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
  const parts = clean.split(/\n+/).map(p => p.trim()).filter(Boolean);
  const headings = parts.flatMap((p, i) => /^#{1,4}\s/.test(p) ? [{ id: `section-${i}`, title: p.replace(/^#{1,4}\s+/, "") }] : []);
  return <div className="pw-prose">
    {headings.length > 0 && <nav className="pw-toc" aria-label="Contents"><strong>সূচিপত্র / Contents</strong>
      {headings.map(h => <a key={h.id} href={`#${h.id}`}>{h.title}</a>)}</nav>}
    {parts.map((p, i) => /^#{1,4}\s/.test(p) ? <h2 id={`section-${i}`} key={i}>{p.replace(/^#{1,4}\s+/, "")}</h2> :
      <p key={i}>{p}</p>)}
  </div>;
}
export async function ShowcaseDetail({ type, id }: { type: "guides" | "bull-stations" | "bulls" | "products"; id: string }) {
  const { locale } = await getPublicPreferences();
  if (!/^[A-Za-z0-9_-]{1,160}$/.test(id)) notFound();
  const [result, dossierResult] = await Promise.all([
    getPublicItem(`${type}/${encodeURIComponent(id)}`, locale),
    type === "bulls" ? getBullDossier(id, locale) : Promise.resolve(null),
  ]);
  if (result.state === "missing") notFound();
  if (result.state !== "ok") return <div className="pw-container pw-section"><ResultState locale={locale} result={result} /></div>;
  const item = result.data.data;
  const dossier = dossierResult?.state === "ok" ? dossierResult.data.data : null;
  const coverSrc = dossier?.coverPath ? backendAssetUrl(dossier.coverPath) : undefined;
  const title = type === "guides" ? listingTitle(locale, "guides") : type === "products" ? listingTitle(locale, "products") : listingTitle(locale, "bull-stations");
  const back = type === "guides" ? "/guides" : type === "products" ? "/shop" : "/bull-stations";
  const Icon = type === "guides" ? BookOpen : type === "products" ? Package : Beef;
  const { Media } = await import("./shared");
  return <><Breadcrumb locale={locale} items={[[title, back], [item.title]]} /><div className="pw-container">
    <Intro title={item.title} description={item.summary || undefined} />
    <div className="pw-detail"><div className="pw-detail-main">
      {coverSrc
        ? <div className="pw-bull-frame pw-bull-hero"><Image src={coverSrc} alt={item.title} fill unoptimized sizes="(max-width: 760px) 90vw, 640px" style={{ objectFit: "cover" }} priority /></div>
        : <Media src={item.imageUrl} icon={Icon} />}
      <section className="pw-panel pw-detail-main">
        {item.category && <p><strong>{tr(locale, "বিভাগ", "Category")}</strong> · {item.category}</p>}
        {item.area && <p><strong>{tr(locale, "এলাকা", "Area")}</strong> · {item.area}</p>}
        {item.stationId && <p><strong>{tr(locale, "স্টেশন", "Station")}</strong> · <Link className="pw-text-link" href={`/bull-stations/${item.stationId}`}>{item.stationName}</Link></p>}
        {item.packageLabel && <p><strong>{tr(locale, "প্যাকেজ", "Package")}</strong> · {item.packageLabel}</p>}
        {item.author && <p>{tr(locale, "লেখক", "Author")} · {item.author}</p>}
        {item.reviewer && item.reviewedAt && <p>{tr(locale, "পর্যালোচক", "Reviewer")} · {item.reviewer} · {formatDate(item.reviewedAt, locale)}</p>}
        {item.publishedAt && <p className="pw-muted">{tr(locale, "প্রকাশিত", "Published")} · {formatDate(item.publishedAt, locale)}</p>}
        {item.body && <Body text={item.body} />}
      </section>
    </div><aside className="pw-panel pw-detail-main"><h3>{tr(locale, "পরবর্তী ধাপ", "Next step")}</h3>
      <p className="pw-muted">{tr(locale, "সেবা অনুরোধ ও ব্যক্তিগত কাজ অ্যাপে করুন।", "Use the app for service requests and personal activity.")}</p>
      <Link href="/get-app" className="pw-btn pw-btn-primary">{tr(locale, "অ্যাপ দেখুন", "Get app")} <ArrowRight size={16} /></Link></aside></div>
  </div>
  {type === "bull-stations" && <StationBulls locale={locale} id={id} />}
  {type === "bulls" && <BullDossier locale={locale} dossier={dossier} />}
  <AppBand locale={locale} /></>;
}
const eventKindLabels: Record<string, { bn: string; en: string }> = {
  CALVING: { bn: "প্রসব", en: "Calving" },
  BREEDING: { bn: "প্রজনন", en: "Breeding" },
  HEALTH_TEST: { bn: "স্বাস্থ্য পরীক্ষা", en: "Health test" },
  VACCINATION: { bn: "টিকা", en: "Vaccination" },
  EVALUATION: { bn: "মূল্যায়ন", en: "Evaluation" },
  SHOW: { bn: "প্রদর্শনী", en: "Show" },
  AWARD: { bn: "পুরস্কার", en: "Award" },
  RELOCATION: { bn: "স্থানান্তর", en: "Relocation" },
  NOTE: { bn: "নোট", en: "Note" },
};
function BullDossier({ locale, dossier }: { locale: PublicLocale; dossier: BullDossierData | null }) {
  if (!dossier) return null;
  const { media, progeny, events } = dossier;
  const photos = media.flatMap((m) => {
    const src = m.kind === "PHOTO" ? backendAssetUrl(m.path) : undefined;
    return src ? [{ ...m, src }] : [];
  });
  const videos = media.flatMap((m) => {
    const src = m.kind === "VIDEO" ? backendAssetUrl(m.path) : undefined;
    return src ? [{ ...m, src }] : [];
  });
  const documents = media.flatMap((m) => {
    const href = m.kind === "DOCUMENT" ? backendAssetUrl(m.path) : undefined;
    return href ? [{ ...m, href }] : [];
  });
  if (!photos.length && !videos.length && !documents.length && !progeny.length && !events.length) return null;

  return <>
    {photos.length > 0 && <Section locale={locale} title={tr(locale, "ছবি", "Photographs")}>
      <div className="pw-bull-gallery">
        {photos.map((photo) => <figure key={photo.fileId} className="pw-bull-shot">
          <div className="pw-bull-frame">
            <Image src={photo.src} alt={photo.caption ?? ""} fill unoptimized sizes="(max-width: 760px) 90vw, 330px" style={{ objectFit: "cover" }} />
          </div>
          {photo.caption && <figcaption>{photo.caption}</figcaption>}
        </figure>)}
      </div>
    </Section>}
    {videos.length > 0 && <Section locale={locale} title={tr(locale, "ভিডিও", "Video")}>
      <div className="pw-bull-gallery">
        {videos.map((video) => <figure key={video.fileId} className="pw-bull-shot">
          <video src={video.src} controls preload="none" playsInline />
          {video.caption && <figcaption>{video.caption}</figcaption>}
        </figure>)}
      </div>
    </Section>}
    {progeny.length > 0 && <Section locale={locale} title={tr(locale, "বংশধর", "Progeny")}>
      <div className="pw-panel pw-bull-table-wrap"><table className="pw-bull-table">
        <thead><tr>
          <th scope="col">{tr(locale, "পরিচয়", "Identifier")}</th>
          <th scope="col">{tr(locale, "লিঙ্গ", "Sex")}</th>
          <th scope="col">{tr(locale, "জন্ম", "Born")}</th>
          <th scope="col">{tr(locale, "মা", "Dam")}</th>
          <th scope="col">{tr(locale, "এলাকা", "Area")}</th>
          <th scope="col">{tr(locale, "দুধ (লিটার/দিন)", "Milk (litres/day)")}</th>
          <th scope="col">{tr(locale, "শ্রেণি", "Class")}</th>
        </tr></thead>
        <tbody>{progeny.map((row, index) => <tr key={`${row.code ?? row.name ?? "row"}-${index}`}>
          <td>{row.name ?? row.code ?? "—"}</td>
          <td>{row.sex === "MALE" ? tr(locale, "ষাঁড়", "Male") : tr(locale, "গাভী", "Female")}</td>
          <td>{formatDate(row.birthDate, locale) || "—"}</td>
          <td>{row.damTag ?? "—"}</td>
          <td>{[row.upazila, row.district].filter(Boolean).join(", ") || "—"}</td>
          <td>{row.dailyMilkLitres ?? "—"}</td>
          <td>{row.classification ?? "—"}</td>
        </tr>)}</tbody>
      </table></div>
    </Section>}
    {events.length > 0 && <Section locale={locale} title={tr(locale, "রেকর্ড", "Record")}>
      <ol className="pw-panel pw-bull-timeline">
        {events.map((event, index) => <li key={`${event.occurredOn}-${index}`}>
          <p className="pw-bull-when">{formatDate(event.occurredOn, locale)} · {tr(locale, eventKindLabels[event.kind]?.bn ?? event.kind, eventKindLabels[event.kind]?.en ?? event.kind)}</p>
          <p className="pw-bull-what">{event.title}</p>
          {event.detail && <p className="pw-muted">{event.detail}</p>}
        </li>)}
      </ol>
    </Section>}
    {documents.length > 0 && <Section locale={locale} title={tr(locale, "নথি", "Documents")}>
      <ul className="pw-bull-docs">
        {documents.map((doc) => <li key={doc.fileId}>
          <a className="pw-text-link" href={doc.href} target="_blank" rel="noreferrer noopener">
            {doc.caption ?? tr(locale, "প্রামাণ্য নথি", "Certificate")}
          </a>
        </li>)}
      </ul>
    </Section>}
  </>;
}
async function StationBulls({ locale, id }: { locale: PublicLocale; id: string }) {
  const result = await getPublicList(`bull-stations/${encodeURIComponent(id)}/bulls`, locale, { limit: 30 });
  return <Section locale={locale} title={tr(locale, "এই স্টেশনের বুল", "Bulls at this station")}>
    {result.state !== "ok" ? <ResultState locale={locale} result={result} /> : result.data.data.length ? <>
      <div className="pw-grid">{result.data.data.map(i => <ItemCard key={i.id} item={i} locale={locale} />)}</div>
      {result.data.meta.hasMore && <p className="pw-notice">{tr(locale, "আরও বুল খুঁজতে সাইটে অনুসন্ধান করুন।", "Use site search to find more bulls.")} <Link href="/search" className="pw-text-link">{tr(locale, "অনুসন্ধান", "Search")}</Link></p>}
    </> : <State locale={locale} state="empty" />}
  </Section>;
}
function matchingServices(q: string, locale: PublicLocale): Array<{ href: string; title: string }> {
  const labels = [
    ["emergency_doctor", "জরুরি পশুচিকিৎসক", "Emergency doctor"], ["cattle_goat", "গরু ও ছাগলের ডাক্তার", "Cattle and goat doctor"],
    ["poultry_duck", "হাঁস-মুরগির ডাক্তার", "Poultry and duck doctor"], ["pet", "পোষা প্রাণীর ডাক্তার", "Pet doctor"],
    ["ai_technician", "কৃত্রিম প্রজনন টেকনিশিয়ান", "AI technician"], ["health_worker", "প্রাণিস্বাস্থ্যকর্মী", "Animal health worker"],
    ["home_visit", "বাড়িতে চিকিৎসা", "Home visit"],
  ];
  return labels.filter(([, bn, en]) => (bn + " " + en).toLocaleLowerCase().includes(q.toLocaleLowerCase()))
    .map(([key, bn, en]) => ({ href: "/services/" + key, title: locale === "bn" ? bn : en }));
}
export async function SearchPage({ searchParams }: QueryProps) {
  const [{ locale }, query] = await Promise.all([getPublicPreferences(), searchParams]);
  const q = single(query.q).trim().slice(0, 100);
  const page = pageNumber(single(query.page));
  const result = q.length >= 2 ? await getPublicList("search", locale, { q, page, limit: 15 }) : null;
  const services = q.length >= 2 && page === 1 ? matchingServices(q, locale) : [];
  return <><Breadcrumb locale={locale} items={[[tr(locale, "অনুসন্ধান", "Search")]]} /><div className="pw-container">
    <Intro title={tr(locale, "সাইটে অনুসন্ধান", "Search PraniDoctor")} />
    <div className="pw-panel"><SearchForm locale={locale} initial={q} /></div>
    <div className="pw-section">
      {services.length > 0 && <><h2>{tr(locale, "সেবা", "Services")}</h2><div className="pw-browse">{services.map(s =>
        <Link className="pw-panel" key={s.href} href={s.href}><span className="pw-symbol"><Search size={20} /></span><strong>{s.title}</strong></Link>)}</div></>}
      {result && (result.state !== "ok" ? <ResultState locale={locale} result={result} href={`/search?q=${encodeURIComponent(q)}`} /> :
        !result.data.data.length ? (services.length ? null : <State locale={locale} state="empty" />) :
          <><h2>{tr(locale, "অনুসন্ধানের ফলাফল", "Search results")}</h2><div className="pw-grid">{(result.data.data as PublicItem[]).map(i => <ItemCard key={i.type + i.id} locale={locale} item={i} />)}</div>
            <Pager locale={locale} meta={result.data.meta} path="/search" params={{ q }} /></>)}
    </div>
  </div></>;
}
