import { toast, type ExternalToast } from "sonner";

export type ToastKind = "error" | "success" | "info" | "warning";

/** Keep API codes in diagnostics and show the readable message to the administrator. */
export function cleanApiMessage(message: string): string {
  return message.replace(/^[A-Z][A-Z0-9_]{2,}:\s*/, "").trim();
}

export const ADMIN_TOAST_DURATION: Record<ToastKind, number> = {
  success: 4500,
  info: 6000,
  warning: 7000,
  error: 8000,
};

function noticeOptions(options?: ExternalToast): ExternalToast {
  return {
    ...options,
    position: "top-right",
    closeButton: true,
    classNames: {
      ...options?.classNames,
      toast: `!pr-12 ${options?.classNames?.toast ?? ""}`,
      title: `whitespace-pre-line ${options?.classNames?.title ?? ""}`,
      closeButton: `!left-auto !right-3 !inset-y-0 !my-auto !size-6 !transform-none !rounded-md !border-0 !bg-transparent ${options?.classNames?.closeButton ?? ""}`,
    },
  };
}

/** All admin notices use the shell's Sonner host. */
export function showToast(text: string, kind: ToastKind = "info", ms = ADMIN_TOAST_DURATION[kind], options?: ExternalToast): void {
  if (typeof window === "undefined" || !text.trim()) return;
  toast[kind](cleanApiMessage(text), { ...noticeOptions(options), duration: ms });
}

const send = (kind: ToastKind, message: Parameters<typeof toast>[0], options?: ExternalToast) =>
  toast[kind](typeof message === "string" ? cleanApiMessage(message) : message, {
    ...noticeOptions(options), duration: options?.duration ?? ADMIN_TOAST_DURATION[kind],
  });

/** Compatible with the success/error calls used by admin screens. */
export const adminToast = {
  success: (message: Parameters<typeof toast>[0], options?: ExternalToast) => send("success", message, options),
  error: (message: Parameters<typeof toast>[0], options?: ExternalToast) => send("error", message, options),
  info: (message: Parameters<typeof toast>[0], options?: ExternalToast) => send("info", message, options),
  warning: (message: Parameters<typeof toast>[0], options?: ExternalToast) => send("warning", message, options),
};
