import { cn } from "@/lib/cn";

export type AdminFormSectionProps = Readonly<{
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}>;

export function AdminFormSection({
  title,
  description,
  children,
  className,
}: AdminFormSectionProps) {
  return (
    <section
      className={cn(
        "pd-larkon-panel space-y-5",
        className,
      )}
    >
      {title || description ? (
        <div className="space-y-1 border-b border-dashed border-[var(--pd-admin-border)] pb-4">
          {title ? (
            <h2 className="pd-admin-section-title text-zinc-900 dark:text-zinc-50">{title}</h2>
          ) : null}
          {description ? (
            <p className="pd-admin-page-description">{description}</p>
          ) : null}
        </div>
      ) : null}
      <div className="space-y-4">{children}</div>
    </section>
  );
}
