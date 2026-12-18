"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

import { adminToast, type ToastKind } from "@/lib/admin/toast";

/** Displays transient feedback through the admin shell's top-right toaster. */
export function AdminToastNotice({ message, kind = "info", onDismiss, duration }: {
  message: ReactNode;
  kind?: ToastKind;
  onDismiss?: () => void;
  duration?: number;
}) {
  const id = useId();
  const dismissRef = useRef(onDismiss);
  useEffect(() => { dismissRef.current = onDismiss; }, [onDismiss]);
  useEffect(() => {
    if (!message) return;
    let active = true;
    const dismiss = () => dismissRef.current?.();
    // Allow the shell's toaster to subscribe on the first render.
    queueMicrotask(() => {
      if (active) adminToast[kind](message, { id, duration, onDismiss: dismiss, onAutoClose: dismiss });
    });
    return () => { active = false; };
  }, [id, kind, message, duration]);
  return null;
}
