"use client";

import { useEffect, useState } from "react";
import { portalFetch, post } from "@/lib/portal/api";

type Product = { id: string; code?: string; brandCode?: string; brandNameBn?: string; brandNameEn?: string; verification?: string; submittedAt?: string | null; vetReviewedAt?: string | null; rejectionReason?: string | null };
type Products = { brands: Product[]; vaccines: Product[]; deworms: Product[] };
function statusLabel(product: Product) { if (product.rejectionReason) return `Rejected: ${product.rejectionReason}`; if (product.verification === "VERIFIED") return "Approved"; if (product.vetReviewedAt) return "Pending final approval"; if (product.submittedAt) return "Pending review"; return "Not submitted"; }

export function MedicineProductsPanel() {
  const [data, setData] = useState<Products | null>(null); const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const [sent, setSent] = useState("");
  async function load() { setError(""); setBusy(true); const r = await portalFetch<Products>("medicine/products"); setBusy(false); if (r.ok) setData(r.data); else setError(r.message); }
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, []);
  async function submit(productType: "BRAND" | "VACCINE" | "DEWORM", productId: string) { setBusy(true); const r = await post("medicine/products", { productType, productId }); setBusy(false); if (r.ok) { setSent(productId); void load(); } else setError(r.message); }
  const groups: [string, "BRAND" | "VACCINE" | "DEWORM", Product[]][] = [["ব্র্যান্ড", "BRAND", data?.brands ?? []], ["টিকা পণ্য", "VACCINE", data?.vaccines ?? []], ["কৃমিনাশক", "DEWORM", data?.deworms ?? []]];
  return <section className="space-y-5"><h1 className="text-xl font-semibold">ওষুধের ক্যাটালগ</h1>{busy && !data ? <p className="text-sm text-zinc-500">লোড হচ্ছে…</p> : null}{error ? <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}<button className="ml-3 underline" onClick={() => void load()}>আবার চেষ্টা</button></div> : null}{sent ? <p className="text-sm text-emerald-700">পণ্যটি পর্যালোচনার জন্য জমা হয়েছে।</p> : null}{data && groups.every(([, , rows]) => rows.length === 0) ? <p className="text-sm text-zinc-600">কোনো পণ্য পাওয়া যায়নি।</p> : null}{groups.map(([label, type, rows]) => rows.length ? <div key={type} className="overflow-x-auto rounded-lg border border-zinc-200 bg-white"><h2 className="border-b px-4 py-3 font-medium">{label}</h2><table className="min-w-full text-left text-sm"><thead className="bg-zinc-50"><tr><th className="px-4 py-2">পণ্য</th><th className="px-4 py-2">অবস্থা</th><th className="px-4 py-2">কাজ</th></tr></thead><tbody className="divide-y">{rows.map(p => <tr key={p.id}><td className="px-4 py-3">{p.brandNameBn ?? p.brandNameEn ?? p.brandCode ?? p.code ?? p.id}</td><td className="px-4 py-3">{statusLabel(p)}</td><td className="px-4 py-3"><button disabled={busy} onClick={() => void submit(type, p.id)} className="rounded-md bg-emerald-700 px-3 py-2 text-white disabled:opacity-50">পর্যালোচনায় জমা</button></td></tr>)}</tbody></table></div> : null)}</section>;
}
