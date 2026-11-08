import { cn } from "@/lib/cn";

export type AdminTableProps = Readonly<{
  /** Native <thead>/<tbody> children. Use either children or headers + rows. */
  children?: React.ReactNode;
  /** Column headers for data mode (renders <thead>). */
  headers?: React.ReactNode[];
  /** Body rows for data mode (renders <tbody>, one array of cells per row). */
  rows?: React.ReactNode[][];
  className?: string;
  /** Outer wrapper — toolbar + table */
  toolbar?: React.ReactNode;
  /** Table caption for screen readers (visually hidden) */
  caption?: React.ReactNode;
}>;

/**
 * Larkon-like table chrome: bordered card, horizontal scroll, dense header row.
 * Pass a native <table> as child (with thead/tbody).
 */
export function AdminTable({ children, headers, rows, className, toolbar, caption }: AdminTableProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[var(--pd-admin-radius,0.75rem)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] shadow-[var(--pd-admin-card-shadow)]",
        className,
      )}
    >
      {toolbar ? (
        <div className="border-b border-[var(--pd-admin-border)] px-4 py-3">
          {toolbar}
        </div>
      ) : null}
      <div className="overflow-x-auto">
        <table className="min-w-full pd-larkon-table-native divide-y divide-[var(--pd-admin-border)] text-left text-sm">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          {headers ? (
            <thead className="bg-[#f9f7f7] dark:bg-zinc-900">
              <tr>
                {headers.map((h, i) => (
                  <th key={i} scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--pd-admin-muted)]">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
          ) : null}
          {rows ? (
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {rows.map((cells, r) => (
                <tr key={r} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40">
                  {cells.map((cell, c) => (
                    <td key={c} className="px-4 py-2.5 align-middle text-zinc-800 dark:text-zinc-100">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ) : null}
          {children}
        </table>
      </div>
    </div>
  );
}
