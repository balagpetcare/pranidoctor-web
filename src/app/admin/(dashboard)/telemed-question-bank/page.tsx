import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { QuestionBankManager } from "@/components/admin/telemed/QuestionBankManager";

export default function TelemedQuestionBankPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6" lang="bn">
      <AdminPageHeader
        title="প্রশ্নভাণ্ডার"
        description="ডাক্তার টেলিমেডিসিন প্রশ্নপত্র তৈরির সময় এখান থেকে প্রশ্ন বাছাই করেন। এখানে যোগ বা বদল করলে অ্যাপে এক মিনিটের মধ্যে দেখা যায়।"
      />
      <QuestionBankManager />
    </div>
  );
}
