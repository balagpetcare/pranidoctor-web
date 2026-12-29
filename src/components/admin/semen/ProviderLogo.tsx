import { cn } from "@/lib/cn";

/** The provider's uploaded logo, or its initial. */
export function ProviderLogo({
  name,
  fileId,
  className,
}: Readonly<{ name: string; fileId: string | null; className?: string }>) {
  const box = cn("size-10 shrink-0 rounded-lg", className);
  if (fileId) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- admin secure preview
      <img
        src={`/api/admin/uploads/${encodeURIComponent(fileId)}`}
        alt=""
        className={cn(box, "border border-[var(--pd-admin-border)] bg-white object-contain")}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(box, "inline-flex items-center justify-center bg-[#ff6c2f]/15 text-sm font-semibold text-[#ff6c2f]")}
    >
      {[...name.trim()][0]?.toUpperCase() ?? "?"}
    </span>
  );
}
