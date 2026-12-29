import { BookDetailAdmin } from "@/components/admin/books/BookDetailAdmin";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BookDetailAdmin bookId={id} />;
}
