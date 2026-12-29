import Link from "next/link";

const steps = [
  ["রোগী প্রজাতি বাছে", "অনুরোধের শুরুতে প্রজাতির কোড কনসালটেশনে সংরক্ষিত হয়।", "আছে"],
  ["ডাক্তার নিশ্চিত বা বদলায়", "প্রজাতি না থাকলে প্রশ্ন পাঠানোর আগে ডাক্তার বাছবেন।", "নতুন"],
  ["প্রজাতি থেকে গ্রুপ", "প্রজাতি গ্রুপ থেকে তালিকা আসে। অজানা হলে সব প্রশ্ন দেখায়।", "আছে"],
  ["প্রশ্নের তালিকা ছাঁকা", "গ্রুপের ও সব প্রজাতির প্রশ্ন দেখায়। জানা তথ্য বাদ যায়।", "আছে"],
  ["পাঠানো", "সর্বোচ্চ ২৫টি। পাঠানোর সময় প্রশ্নের কপি সংরক্ষিত হয়।", "আছে"],
  ["রোগী উত্তর দেয়", "একটি করে প্রশ্ন, ফোনে খসড়া, শেষে দেখে জমা।", "আছে"],
  ["ডাক্তার দেখে ও প্রেসক্রিপশনে নেয়", "লক্ষণীয় চিহ্ন ও উত্তর-কী থেকে খালি ঘর পূরণ।", "আংশিক"],
];
const rules = [
  "প্রজাতি কনসালটেশনের সাথে সংরক্ষিত থাকে।",
  "প্রশ্নের তালিকা ও লক্ষণীয় সীমা অ্যাডমিন সেটিং থেকে আসে।",
  "প্রজাতির তালিকা খালি হলে প্রশ্ন সব প্রজাতিতে দেখায়।",
  "প্রোফাইলে তথ্য থাকলে আবার জিজ্ঞাসা করা হয় না।",
  "লক্ষণীয় চিহ্ন ডাক্তারকে সাহায্য করে। সিদ্ধান্ত ডাক্তারের।",
];
const decisions = [
  "জমার পর উত্তর সংশোধন করা যাবে কি? জমা দেওয়ার পর চ্যাটে জানাতে হবে।",
  "উত্তর আবশ্যিক করা যাবে কি? ডাক্তার পাঠানোর সময় ঠিক করবেন।",
  "প্রজাতি বদলালে আগের উত্তর থাকবে।",
  "লক্ষণীয় সীমা যাচাই করে অ্যাডমিন ঠিক করবেন।",
  "প্রথম সংস্করণে লেখা ও বাছাইয়ের উত্তর।",
];
const states = [
  ["পাঠানো", "SENT", "রোগী উত্তর দিচ্ছে বা দেয়নি", "অপেক্ষায়"],
  ["উত্তরিত", "ANSWERED", "রোগী জমা দিয়েছে", "উত্তর দিয়েছেন"],
  ["খসড়া (রোগীর ফোনে)", "—", "ফোনেই আছে", "ডাক্তার দেখেন না"],
  ["চ্যাট বন্ধ", "CHAT_CLOSED", "সেবার সময় শেষ", "পাঠানো কার্ড পড়া যায়"],
];

export function TelemedFlowGuide() {
  return <article lang="bn" className="space-y-6 p-8 text-zinc-900 dark:text-zinc-100">
    <header>
      <h1 className="text-3xl font-bold">প্রজাতি অনুযায়ী প্রশ্ন · ধাপ, নিয়ম ও অবস্থা</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">অনলাইন চিকিৎসা সেশন শুরুতে প্রজাতি অনুযায়ী প্রশ্ন আসে।</p>
    </header>
    <section>
      <h2 className="mb-3 font-bold">যাত্রা</h2>
      <ol className="divide-y divide-zinc-200 border-y border-zinc-200 dark:divide-zinc-700">
        {steps.map(([title, body, status], i) => <li key={title} className="flex items-start gap-3 py-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm text-white">{String(i + 1).replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[Number(d)])}</span>
          <div className="flex-1"><h3 className="font-semibold">{title}</h3><p className="text-sm text-zinc-600 dark:text-zinc-400">{body}</p></div>
          <span className="text-sm">{status}</span>
        </li>)}
      </ol>
    </section>
    <section><h2 className="mb-3 font-bold">প্রশ্নপত্রের অবস্থা</h2>
      <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm">
        <thead className="bg-emerald-50 dark:bg-emerald-950"><tr>{["অবস্থা", "কোড", "অর্থ", "কে কী দেখে"].map(x => <th key={x} className="p-3">{x}</th>)}</tr></thead>
        <tbody>{states.map(row => <tr key={row[0]} className="border-b border-zinc-200">{row.map((x, i) => <td key={i} className="p-3">{x}</td>)}</tr>)}</tbody>
      </table></div>
    </section>
    <section><h2 className="font-bold">নিয়ম</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{rules.map(x => <li key={x}>{x}</li>)}</ul></section>
    <section><h2 className="font-bold">আপনার সিদ্ধান্ত লাগবে</h2><ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{decisions.map(x => <li key={x}>{x}</li>)}</ol></section>

    <Link href="/admin/telemed-question-bank/guide/api" className="text-emerald-700 underline">প্রজাতি গ্রুপ ও এপিআই</Link>
  </article>;
}
