import type { AdminLang } from "@/lib/admin-i18n/messages";

const BENGALI = /[\u0980-\u09FF]/;
const CODE_PREFIX = /^([A-Z][A-Z0-9_]{2,}):\s*/;

/** Answers that reach an admin often enough to deserve a real sentence in both languages. */
const KNOWN: Record<string, readonly [bn: string, en: string]> = {
  INVALID_CREDENTIALS: ["পাসওয়ার্ড সঠিক নয়।", "The password is not correct."],
  STEP_UP_REQUIRED: ["এই কাজের জন্য আবার পাসওয়ার্ড দিন।", "Enter your password again for this action."],
  REASON_REQUIRED: ["অন্তত ১০ অক্ষরে কারণ লিখুন।", "Give a reason of at least 10 characters."],
  REJECT_REASON_REQUIRED: ["প্রত্যাখ্যানের কারণ লিখুন।", "Enter the rejection reason."],
  SAME_PROVIDER: ["ষাঁড়টি ইতিমধ্যে এই প্রদানকারীর অধীনে আছে।", "The bull already belongs to this provider."],
  BULL_CODE_TAKEN: ["এই প্রদানকারীর অধীনে একই কোডের আরেকটি ষাঁড় আছে।", "This provider already has a bull with the same code."],
  BULL_NOT_FOUND: ["এই প্রদানকারীর অধীনে ষাঁড়টি পাওয়া যায়নি।", "That bull was not found under this provider."],
  PROVIDER_NOT_FOUND: ["প্রদানকারী পাওয়া যায়নি।", "The provider was not found."],
  NOT_FOUND: ["রেকর্ডটি পাওয়া যায়নি।", "The record was not found."],
  VALIDATION_ERROR: ["কিছু তথ্য ঠিক নেই। ঘরগুলো দেখে আবার চেষ্টা করুন।", "Some values are not valid. Check the fields and try again."],
  BREED_NOT_FOUND: ["মিশ্রণের একটি জাত পাওয়া যায়নি।", "One of the breeds in the mix was not found."],
  BREED_ANIMAL_TYPE_MISMATCH: ["জাতটি এই প্রাণীর ধরনের সাথে মেলে না।", "The breed does not match the animal type."],
  BREED_MIX_SUM: ["জাতের শতাংশের যোগফল ১০০ হতে হবে।", "Breed percentages must add up to 100."],
  OFFER_DISCOUNT_BOTH: ["অফার মূল্য ও ছাড় একসাথে দেওয়া যাবে না।", "Offer price and discount cannot both be set."],
  MULTIPLE_COVERS: ["কভার ছবি একটিই হতে পারে।", "Only one cover image is allowed."],
  MEDIA_FILE_NOT_FOUND: ["আপলোড করা ফাইলটি পাওয়া যায়নি।", "The uploaded file was not found."],
  INVALID_DECIMAL: ["সংখ্যাটি ঠিক নয়।", "That number is not valid."],
  DATABASE_ERROR: ["সার্ভারে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।", "The server had a problem. Try again shortly."],
};

/**
 * One language per error message.
 *
 * `readAdminJson` throws `"<CODE>: <message>"` and the backend writes that message in a single fixed language. Known
 * codes are translated here. An unknown one keeps the server's own words only if they are in the active language;
 * otherwise the fallback is shown with the code, so the message is still traceable.
 */
export function adminErrorText(error: unknown, lang: AdminLang, fallback: string): string {
  const raw = (error instanceof Error ? error.message : typeof error === "string" ? error : "").trim();
  if (!raw) return fallback;
  const code = CODE_PREFIX.exec(raw)?.[1];
  const known = code ? KNOWN[code] : undefined;
  if (known) return known[lang === "en" ? 1 : 0];
  const text = raw.replace(CODE_PREFIX, "");
  if (text && BENGALI.test(text) === (lang === "bn")) return text;
  return code ? `${fallback} (${code})` : fallback;
}
