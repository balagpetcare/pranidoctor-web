import { cn } from "@/lib/cn";

export type AdminFormSectionProps = Readonly<{
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}>;

/** Larkon card with a header (title + description) and a padded body. */
export function AdminFormSection({
  title,
  description,
  children,
  className,
}: AdminFormSectionProps) {
  return (
    <section className={cn("pd-card", className)}>
      {title || description ? (
        <div className="pd-card-header">
          <div className="min-w-0">
            {title ? <h4 className="pd-card-title">{title}</h4> : null}
            {description ? <p className="pd-card-sub">{description}</p> : null}
          </div>
        </div>
      ) : null}
      <div className="pd-card-body space-y-4">{children}</div>
    </section>
  );
}
