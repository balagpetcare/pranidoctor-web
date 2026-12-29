import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { QuestionBankManager } from "@/components/admin/telemed/QuestionBankManager";
import Link from "next/link";

export default function TelemedQuestionBankPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6" lang="bn">
      <AdminPageHeader
        title="প্রশ্নভাণ্ডার"
        description="ডাক্তার টেলিমেডিসিন প্রশ্নপত্র তৈরির সময় এখান থেকে প্রশ্ন বাছাই করেন। এখানে যোগ বা বদল করলে অ্যাপে এক মিনিটের মধ্যে দেখা যায়।"
      />
      <Link href="/admin/telemedicine" className="inline-block rounded-lg border px-4 py-2">টেলিমেডিসিন পর্যবেক্ষণ</Link>
      <QuestionBankManager />
      <Link className="text-sm text-emerald-700 underline" href="/admin/telemed-question-bank/guide">প্রশ্নের ধাপ ও নিয়ম</Link>
    </div>
  );
}
