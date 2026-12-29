export const KIND_LABEL: Record<string, string> = {
  DOCTOR: "ডাক্তার",
  AI_TECHNICIAN: "এআই কর্মী",
  HEALTH_WORKER: "স্বাস্থ্যকর্মী",
};

export const MODE_LABEL: Record<string, string> = {
  ONLINE_CONSULTATION: "অনলাইন পরামর্শ",
  HOME_VISIT: "বাড়িতে এসে",
  CLINIC_VISIT: "ক্লিনিক সার্ভিস (চেম্বারে)",
  EMERGENCY_CALL: "জরুরি কল",
  EMERGENCY_HOME: "জরুরি হোম কল",
  EMERGENCY: "জরুরি (পুরোনো)",
  FIELD_SERVICE: "মাঠ পর্যায়ের সেবা",
};

export const APPROVAL_LABEL: Record<string, string> = {
  PENDING: "অনুমোদনের অপেক্ষায়",
  APPROVED: "অনুমোদিত",
  REJECTED: "প্রত্যাখ্যাত",
};

export const SPECIES_LABEL: Record<string, string> = {
  cattle_goat: "গরু-ছাগল",
  poultry_duck: "হাঁস-মুরগি",
  pet: "পোষা প্রাণী",
  cat: "বিড়াল",
  dog: "কুকুর",
  bird: "পাখি",
  other_pet: "অন্যান্য পোষা প্রাণী",
};

export const APPROVAL_VARIANT = { PENDING: "warning", APPROVED: "success", REJECTED: "danger" } as const;
