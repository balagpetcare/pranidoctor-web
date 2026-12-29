"use client";

import { Settings2 } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";

import { AdminActionModal, AdminField } from "@/components/admin-ui/AdminActionModal";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { adminInputClass } from "@/components/admin-ui/form-styles";
import { useAdminList } from "@/components/admin/ai-technicians/technician-ui";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { adminToast } from "@/lib/admin/toast";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

export type FieldRole = "AI_TECHNICIAN" | "HEALTH_WORKER";
export type CoverageSettings = { unionLimits: Record<FieldRole, number>; maxUnionLimit: number };

export const COVERAGE_SETTINGS_URL = "/api/admin/partner-coverage-settings";

const ROLES: { key: FieldRole; bn: string; en: string }[] = [
  { key: "AI_TECHNICIAN", bn: "এআই টেকনিশিয়ান", en: "AI technician" },
  { key: "HEALTH_WORKER", bn: "প্রাণী স্বাস্থ্যকর্মী", en: "Health worker" },
];

/** How many unions one field worker may cover. The server enforces the number for the app and the admin panel alike. */
export function CoverageLimitsModal({
  settings,
  onClose,
  onSaved,
}: Readonly<{ settings: CoverageSettings; onClose: () => void; onSaved: () => void }>) {
  const { lang, pick, n } = useAdminI18n();
  const [values, setValues] = useState<Record<FieldRole, string>>({
    AI_TECHNICIAN: String(settings.unionLimits.AI_TECHNICIAN),
    HEALTH_WORKER: String(settings.unionLimits.HEALTH_WORKER),
  });

  // Rendered outside the page's own form, and its submit kept from bubbling through React into that form:
  // otherwise saving the limit would also save the technician being edited.
  return createPortal(
    <div onSubmit={(event) => event.stopPropagation()}>
      <AdminActionModal
        title={pick("সর্বোচ্চ ইউনিয়ন", "Union limit")}
        description={pick(
          "একজন কর্মী এক উপজেলার ভেতরে সর্বোচ্চ কয়টি ইউনিয়নে কাজ করবেন। সবার জন্য প্রযোজ্য।",
          "How many unions one worker may cover inside one upazila. Applies to everyone.",
        )}
        submitLabel={pick("সংরক্ষণ", "Save")}
        submitBusyLabel={pick("সংরক্ষণ হচ্ছে…", "Saving…")}
        cancelLabel={pick("বাতিল", "Cancel")}
        closeLabel={pick("বন্ধ করুন", "Close")}
        onClose={onClose}
        onSubmit={async () => {
          try {
            await readAdminJson(
              await adminFetch(COVERAGE_SETTINGS_URL, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  AI_TECHNICIAN: Number(values.AI_TECHNICIAN),
                  HEALTH_WORKER: Number(values.HEALTH_WORKER),
                }),
              }),
            );
          } catch (e) {
            throw new Error(adminErrorText(e, lang, pick("সংরক্ষণ করা যায়নি।", "Could not save.")));
          }
          adminToast.success(pick("সীমা সংরক্ষিত হয়েছে।", "Limit saved."));
          onSaved();
        }}
      >
        {ROLES.map((role) => (
          <AdminField key={role.key} htmlFor={`union-limit-${role.key}`} label={pick(role.bn, role.en)}>
            <input
              id={`union-limit-${role.key}`}
              type="number"
              required
              min={1}
              max={settings.maxUnionLimit}
              step={1}
              value={values[role.key]}
              onChange={(event) => setValues((old) => ({ ...old, [role.key]: event.target.value }))}
              className={adminInputClass()}
            />
          </AdminField>
        ))}
        <p className="text-sm text-[var(--pd-admin-muted)]">
          {pick(
            `১ থেকে ${n(settings.maxUnionLimit)} পর্যন্ত। সীমা কমালে আগের এলাকা মুছবে না, পরেরবার এলাকা বদলানোর সময় নতুন সীমা খাটবে।`,
            `From 1 to ${n(settings.maxUnionLimit)}. Lowering it keeps existing areas; the new limit applies the next time an area is changed.`,
          )}
        </p>
      </AdminActionModal>
    </div>,
    document.getElementById("pd-admin-root") ?? document.body,
  );
}

/** Opens the limit from a page that does not otherwise need it. */
export function CoverageLimitsButton() {
  const { pick } = useAdminI18n();
  const { data, reload } = useAdminList<CoverageSettings>(COVERAGE_SETTINGS_URL);
  const [open, setOpen] = useState(false);
  return (
    <>
      <AdminActionButton variant="secondary" disabled={!data} onClick={() => setOpen(true)}>
        <Settings2 className="size-4" aria-hidden />
        {pick("ইউনিয়ন সীমা", "Union limit")}
      </AdminActionButton>
      {open && data ? (
        <CoverageLimitsModal
          settings={data}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            void reload();
          }}
        />
      ) : null}
    </>
  );
}
