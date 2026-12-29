const categories = [
  "সাধারণ তথ্য", "অসুস্থতার ইতিহাস", "জ্বর ও সাধারণ অবস্থা", "খাওয়া ও পানি", "পরিপাকতন্ত্র",
  "শ্বসনতন্ত্র", "চামড়া, চোখ ও বাহ্যিক", "চলাফেরা ও স্নায়ু", "দুধ ও ওলান",
  "প্রজনন ও গর্ভাবস্থা", "বাছুর ও বাচ্চা", "হাঁস–মুরগি (পালের তথ্য)", "পোষা প্রাণী",
];
const endpoints = [
  ["প্রজাতি তালিকা ও জাত", "GET /api/telemed/animal-catalog"],
  ["রোগীর প্রজাতি সংরক্ষণ", "কনসালটেশনের intakeSpeciesCode"],
  ["ডাক্তারের প্রজাতি বদল", "POST /api/telemed/service/:cid/species"],
  ["প্রশ্নের তালিকা", "GET /api/telemed/question-plan"],
  ["প্রশ্নপত্র পাঠানো", "POST /api/telemed/service/:cid/questionnaires"],
  ["প্রশ্নপত্র খোলা", "GET /api/telemed/questionnaires/:id"],
  ["উত্তর জমা", "POST /api/telemed/questionnaires/:id/answer"],
  ["রোগীর খসড়া", "ফোনে সংরক্ষণ"],
  ["লক্ষণীয় চিহ্ন", "অ্যাডমিন প্রশ্ন ব্যাংকের flags"],
  ["উত্তর থেকে প্রেসক্রিপশন", "GET /api/telemed/service/:cid/patient-summary"],
];
export function TelemedApiGuide() {
  return <article lang="bn" className="space-y-6 p-8 text-zinc-900 dark:text-zinc-100">
    <header><h1 className="text-3xl font-bold">প্রজাতি গ্রুপ ও এপিআই</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">কোন গ্রুপে কোন প্রশ্ন বিভাগ আসে তার নমুনা। আসল তালিকা অ্যাডমিন প্রশ্ন ব্যাংক থেকে।</p>
    </header>
    <section><h2 className="mb-3 font-bold">বিভাগ × প্রজাতি গ্রুপ (নমুনা)</h2>
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-emerald-50 dark:bg-emerald-950"><tr>{["বিভাগ","গবাদি","ছোট জাবর","পোল্ট্রি","পোষা"].map(x => <th key={x} className="p-3">{x}</th>)}</tr></thead>
        <tbody>{categories.map((x,i) => <tr key={x} className="border-b border-zinc-200 dark:border-zinc-700">
          <td className="p-3">{x}</td>
          {(i < 8 ? [1,1,1,1] : i === 8 ? [1,1,0,0] : i === 9 ? [1,1,0,1] :
            i === 10 ? [1,1,0,0] : i === 11 ? [0,0,1,0] : [0,0,0,1]).map((v,j) =>
              <td key={j} className="p-3">{v ? "✓" : "—"}</td>)}
        </tr>)}</tbody>
      </table></div>
    </section>
    <section><h2 className="mb-3 font-bold">পর্দা ↔ এপিআই</h2>
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-emerald-50 dark:bg-emerald-950"><tr><th className="p-3">কাজ</th><th className="p-3">এপিআই / ঘর</th></tr></thead>
        <tbody>{endpoints.map(([name,path]) => <tr key={name} className="border-b border-zinc-200"><td className="p-3">{name}</td><td className="p-3 font-mono">{path}</td></tr>)}</tbody>
      </table></div>
    </section>
  </article>;
}
