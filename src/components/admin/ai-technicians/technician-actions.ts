import { CheckCircle2, ShieldCheck, UserCheck, UserMinus, UserX, type LucideIcon } from "lucide-react";

import { adminConfirm } from "@/components/admin-ui/admin-dialogs";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

export type TechnicianAction = "approve" | "verify" | "activate" | "reject" | "suspend";

type TechnicianState = { providerStatus: string; verifiedAt: string | null; user: { status: string } };
type Pick = (bn: string, en: string) => string;

const ACTIONS: Record<TechnicianAction, { bn: string; en: string; icon: LucideIcon; danger?: boolean }> = {
  approve: { bn: "অনুমোদন", en: "Approve", icon: CheckCircle2 },
  verify: { bn: "যাচাইকৃত চিহ্ন দিন", en: "Mark as verified", icon: ShieldCheck },
  activate: { bn: "সক্রিয় করুন", en: "Activate", icon: UserCheck },
  reject: { bn: "প্রত্যাখ্যান", en: "Reject", icon: UserX, danger: true },
  suspend: { bn: "স্থগিত করুন", en: "Suspend", icon: UserMinus, danger: true },
};

/** Only the actions that change something from the technician's current state. */
export function technicianActionsFor(technician: TechnicianState): TechnicianAction[] {
  const { providerStatus, verifiedAt, user } = technician;
  const pending = providerStatus === "PENDING_VERIFICATION";
  const rejected = providerStatus === "REJECTED";
  const suspended = providerStatus === "SUSPENDED";
  const actions: TechnicianAction[] = [];
  if (pending || rejected) actions.push("approve");
  if (!verifiedAt && !suspended && !rejected) actions.push("verify");
  // The server refuses to activate a rejected technician, and activating a pending one would approve it.
  if (suspended || (providerStatus === "ACTIVE" && user.status === "SUSPENDED")) actions.push("activate");
  if (pending) actions.push("reject");
  if (providerStatus === "ACTIVE") actions.push("suspend");
  return actions;
}

export function technicianActionMeta(action: TechnicianAction, pick: Pick) {
  const { bn, en, icon, danger } = ACTIONS[action];
  return { label: pick(bn, en), icon, danger };
}

/** Asks first where the action blocks the technician. Resolves to false when the admin backs out. */
export async function runTechnicianAction(id: string, action: TechnicianAction, pick: Pick): Promise<boolean> {
  const warning =
    action === "reject"
      ? pick(
          "এই টেকনিশিয়ানকে প্রত্যাখ্যান করবেন? তাঁর অ্যাকাউন্টও স্থগিত হবে।",
          "Reject this technician? Their account will also be suspended.",
        )
      : action === "suspend"
        ? pick(
            "এই টেকনিশিয়ানকে স্থগিত করবেন? আবার সক্রিয় না করা পর্যন্ত তিনি কাজ করতে পারবেন না।",
            "Suspend this technician? They cannot work until activated again.",
          )
        : null;
  if (warning && !(await adminConfirm({ message: warning, danger: true }))) return false;
  await readAdminJson(await adminFetch(`/api/admin/ai-technicians/${id}/${action}`, { method: "POST" }));
  return true;
}
