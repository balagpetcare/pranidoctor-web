import { cn } from "@/lib/cn";

export type AdminCardProps = Readonly<{
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Right side of the header (soft button, link, badge). */
  action?: React.ReactNode;
  /** Remove body padding (tables, lists that touch the card edge). */
  flush?: boolean;
  id?: string;
  className?: string;
  children: React.ReactNode;
}>;

/** Larkon card: header with `h4` title + optional action, body, soft shadow, no heavy border. */
export function AdminCard({ title, subtitle, action, flush, id, className, children }: AdminCardProps) {
  return (
    <section className={cn("pd-card", flush && "pd-overflow-hidden", className)} aria-labelledby={title && id ? id : undefined}>
      {title || action ? (
        <div className="pd-card-header">
          <div className="min-w-0">
            {title ? (
              <h4 id={id} className="pd-card-title">
                {title}
              </h4>
            ) : null}
            {subtitle ? <p className="pd-card-sub">{subtitle}</p> : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      <div className={flush ? undefined : "pd-card-body"}>{children}</div>
    </section>
  );
}
