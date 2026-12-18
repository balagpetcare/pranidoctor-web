export type AdminNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
  metadataJson?: {
    doctorReview?: boolean; subject?: string; coverageReview?: boolean; role?: string;
    profileId?: string; providerServiceReview?: boolean; kind?: string;
    offeringId?: string; legacyServiceReview?: boolean; reviewId?: string; id?: string;
  } | null;
};

type Pick = (bn: string, en: string) => string;

const types: Record<string, readonly [string, string]> = {
  REQUEST_UPDATE: ["সেবা অনুরোধ", "Service request"],
  PAYMENT: ["পেমেন্ট", "Payment"], CHAT: ["চ্যাট", "Chat"],
  SYSTEM: ["সিস্টেম", "System"], MARKETING: ["প্রচার", "Marketing"],
  COMPLAINT: ["অভিযোগ", "Complaint"], REVIEW: ["রিভিউ", "Review"],
};

const knownCopy: Record<string, string> = {
  "ডাক্তারের নতুন যাচাই আবেদন": "New doctor verification application",
  "ডাক্তারের জমা দেওয়া তথ্য যাচাই করুন।": "Review the doctor's submitted information.",
  "নতুন সেবা যাচাইয়ের আবেদন": "New service review application",
  "সেবাদাতার জমা দেওয়া সেবা বা পরিবর্তন যাচাই করুন।": "Review the provider's submitted service or changes.",
  "সেবার তথ্য আপডেট হয়েছে": "Service information updated",
  "সেবাদাতার সেবার সর্বশেষ তথ্য দেখুন।": "Review the provider's latest service information.",
  "নতুন সার্ভিস এলাকার আবেদন এসেছে।": "A new service area application was submitted.",
  "সার্ভিস কভারেজ যাচাই": "Service coverage review",
  "সেবা পর্যালোচনার আবেদন": "Service review application",
  "সেবাদাতার জমা দেওয়া তথ্য যাচাই করুন।": "Review the provider's submitted information.",
};

export function notificationCopy(value: string, pick: Pick) {
  return knownCopy[value] ? pick(value, knownCopy[value]) : value;
}

export function notificationType(type: string, pick: Pick) {
  const label = types[type];
  return label ? pick(...label) : type.replace(/_/g, " ");
}

export function notificationAction(n: AdminNotification, pick: Pick): { href: string; label: string } | null {
  const m = n.metadataJson;
  if (!m) return null;
  const roles = ["DOCTOR", "AI_TECHNICIAN", "HEALTH_WORKER"];
  const id = (value?: string) => value ? encodeURIComponent(value) : "";
  if (m.coverageReview && m.profileId && roles.includes(m.role ?? "")) {
    return {
      href: m.role === "DOCTOR" ? `/admin/doctors/${id(m.profileId)}?section=areas`
        : `/admin/partner-verifications/${m.role}/${id(m.profileId)}#coverage`,
      label: pick("সেবার এলাকা যাচাই করুন", "Review service coverage"),
    };
  }
  if (m.legacyServiceReview) return {
    href: "/admin/service-approvals#legacy-service-reviews",
    label: pick("সেবা রিভিউ খুলুন", "Open service review"),
  };
  if (m.providerServiceReview) {
    const href = m.subject === "media" ? "/admin/service-media"
      : m.offeringId && m.subject === "update" ? `/admin/services/${id(m.offeringId)}`
      : `/admin/service-approvals${roles.includes(m.kind ?? "") ? `?kind=${m.kind}` : ""}`;
    return { href, label: pick("সেবা যাচাই খুলুন", "Open service review") };
  }
  if (m.doctorReview) {
    const href = m.subject === "service" ? "/admin/service-approvals?kind=DOCTOR"
      : m.subject === "profile" ? "/admin/partner-media"
      : m.subject === "application" && m.id ? `/admin/doctors/${id(m.id)}?section=application`
      : "/admin/doctors/inbox";
    return { href, label: pick("ডাক্তারের যাচাই খুলুন", "Open doctor review") };
  }
  return null;
}

export function notificationReason(n: AdminNotification, pick: Pick) {
  const m = n.metadataJson;
  if (m?.coverageReview) return pick("সেবার এলাকা যাচাই", "Service coverage review");
  if (m?.legacyServiceReview || m?.providerServiceReview || m?.doctorReview) {
    const subjects: Record<string, readonly [string, string]> = {
      document: ["নথি যাচাই", "Document review"], service: ["সেবা যাচাই", "Service review"],
      location: ["লোকেশন যাচাই", "Location review"], qualification: ["যোগ্যতা যাচাই", "Qualification review"],
      application: ["আবেদন যাচাই", "Application review"], profile: ["প্রোফাইল যাচাই", "Profile review"],
      media: ["মিডিয়া যাচাই", "Media review"], update: ["সেবার পরিবর্তন", "Service update"],
    };
    const label = subjects[m.subject ?? ""];
    return label ? pick(...label) : pick("যাচাইয়ের আবেদন", "Review request");
  }
  return notificationType(n.type, pick);
}
