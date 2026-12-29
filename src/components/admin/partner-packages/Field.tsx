import type { ComponentProps, ReactNode } from "react";

import { adminHintClass, adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";

type FieldProps = Readonly<{ label: string; hint?: ReactNode; className?: string }> & Omit<ComponentProps<"input">, "className">;

/** A labelled input with its hint, so every form on this page lines up. */
export function Field({ label, hint, className, ...input }: FieldProps) {
  return (
    <label className={className}>
      <span className={adminLabelClass("mb-1.5")}>{label}</span>
      <input {...input} className={adminInputClass()} />
      {hint ? <span className={adminHintClass}>{hint}</span> : null}
    </label>
  );
}
