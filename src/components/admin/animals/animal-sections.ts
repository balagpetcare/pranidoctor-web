import {
  Activity, Bug, HandCoins, HeartPulse, History, Images, LayoutDashboard, ListChecks, Milk, Baby, Settings2, Stethoscope, Syringe, Tags, Weight, Wheat,
} from "lucide-react";

import { column as c, type Label, type Section } from "@/components/admin/customers/customer-sections";

import type { AnimalDetail } from "./animal-api";

const STATUS = c("status", "অবস্থা", "Status", "status");
const AMOUNT = c("amount", "টাকা", "Amount", "money");
const COST = c("amount", "খরচ", "Cost", "money");
const NOTE = c("note", "নোট", "Note");
const DAY = c("day", "তারিখ", "Date", "date");
const PROVIDER = c("provider", "সেবাদাতা", "Provider");
const ADDED: Label = ["লেখার সময়", "Recorded"];
const WHEN: Label = ["সময়", "Time"];
const GIVEN: Label = ["দেওয়ার তারিখ", "Given"];

const ANIMAL: Label = ["প্রাণী", "Animal"];
const PRODUCTION: Label = ["উৎপাদন", "Production"];
const HEALTH: Label = ["স্বাস্থ্য", "Health"];
const FARM: Label = ["খামারের কাজ", "Farm work"];
const CONTROL: Label = ["নিয়ন্ত্রণ", "Control"];

const large = (d: AnimalDetail) => d.kind === "LARGE";
const planColumns = [c("version", "সংস্করণ", "Version", "number"), c("items", "ধাপ", "Steps", "number"), c("authorizedAt", "অনুমোদন", "Authorised", "datetime"), c("note", "ডাক্তারের নোট", "Vet's note"), STATUS];

/** The menu of an animal's page, top to bottom. */
export const ANIMAL_SECTIONS: Section<AnimalDetail>[] = [
  { id: "overview", label: ["সারাংশ", "Overview"], icon: LayoutDashboard, group: ANIMAL },
  { id: "activity", label: ["সব ঘটনা", "Full history"], icon: Activity, group: ANIMAL },
  { id: "photos", label: ["ছবি", "Photos"], icon: Images, group: ANIMAL, count: (d) => d.counts.photos },
  {
    id: "identity", label: ["পরিচয় ও খামার বদল", "Identity and moves"], icon: Tags, group: ANIMAL,
    datasets: [
      { key: "identifiers", title: ["ট্যাগ ও পরিচয় নম্বর", "Tags and ID numbers"], time: ["যোগের সময়", "Added"], columns: [c("kind", "ধরন", "Type", "code"), c("value", "নম্বর", "Number"), STATUS] },
      { key: "movements", title: ["খামার বদল, বিক্রি ও মৃত্যু", "Moves, sale and death"], time: ADDED, columns: [c("event", "ঘটনা", "Event", "code"), DAY, c("from", "আগের খামার", "From farm"), c("to", "নতুন খামার", "To farm")] },
      { key: "stages", title: ["শ্রেণি বদল", "Stage changes"], time: ADDED, when: large, columns: [c("stage", "শ্রেণি", "Stage", "code"), c("from", "আগে ছিল", "Before", "code"), DAY, c("source", "কীভাবে", "How", "code"), c("note", "নোট", "Note", "code")] },
    ],
  },

  {
    id: "weight", label: ["ওজন ও বৃদ্ধি", "Weight and growth"], icon: Weight, group: PRODUCTION,
    datasets: [
      { key: "weights", title: ["ওজনের রেকর্ড", "Weight records"], time: ["মাপার সময়", "Measured"], columns: [c("kg", "ওজন (কেজি)", "Weight (kg)", "number"), c("girth", "বুকের ঘের (সেমি)", "Chest girth (cm)", "number"), c("length", "দৈর্ঘ্য (সেমি)", "Length (cm)", "number"), c("source", "কীভাবে", "How", "code"), NOTE] },
      { key: "batchWeights", title: ["মোটাতাজাকরণ ব্যাচের ওজন", "Fattening batch weights"], time: ["মাপার সময়", "Measured"], when: large, columns: [c("batch", "ব্যাচ", "Batch"), c("kg", "ওজন (কেজি)", "Weight (kg)", "number"), c("method", "কীভাবে", "How", "code"), NOTE] },
      { key: "batches", title: ["যেসব ব্যাচে ছিল", "Batches joined"], time: ["যোগদান", "Joined"], when: large, columns: [c("name", "ব্যাচ", "Batch"), c("goal", "লক্ষ্য", "Goal", "code"), c("leftAt", "ছেড়েছে", "Left", "date"), STATUS] },
      { key: "photoAnalyses", title: ["ছবি থেকে ওজন অনুমান", "Weight estimated from photos"], time: WHEN, columns: [c("kg", "ওজন (কেজি)", "Weight (kg)", "number"), c("confidence", "নিশ্চয়তা (%)", "Confidence (%)", "number"), c("color", "রং", "Colour"), c("error", "সমস্যা", "Problem", "code"), STATUS] },
    ],
  },
  {
    id: "milk", label: ["দুধ", "Milk"], icon: Milk, group: PRODUCTION, when: (d) => large(d) && d.sex !== "MALE",
    datasets: [{ key: "milk", title: ["দুধের হিসাব", "Milk records"], time: ADDED, columns: [DAY, c("session", "বেলা", "Session", "code"), c("litres", "লিটার", "Litres", "number"), NOTE] }],
  },
  {
    id: "feed", label: ["খাদ্য ও রেশন", "Feed and ration"], icon: Wheat, group: PRODUCTION, when: large,
    datasets: [
      { key: "rations", title: ["রেশন পরিকল্পনা", "Ration plans"], time: ["তৈরি", "Created"], columns: [c("version", "সংস্করণ", "Version", "number"), c("tier", "মান", "Tier", "code"), c("amount", "দৈনিক খরচ", "Cost per day", "money"), c("from", "শুরু", "From", "date"), c("until", "মেয়াদ", "Until", "date"), STATUS] },
      { key: "rationEvents", title: ["রেশনের তদারকি", "Ration oversight"], time: WHEN, columns: [c("action", "ঘটনা", "Event", "code"), c("by", "কে", "By", "code"), c("person", "নাম", "Name"), c("reason", "কারণ", "Reason", "code"), NOTE] },
      { key: "feeds", title: ["খাওয়ানোর হিসাব", "Feeding records"], time: ADDED, columns: [DAY, c("type", "খাদ্য", "Feed", "code"), c("quantity", "পরিমাণ", "Quantity", "number"), c("unit", "একক", "Unit", "code"), COST] },
      { key: "feedUse", title: ["মজুদ থেকে খাদ্য খরচ", "Feed used from stock"], time: ADDED, columns: [DAY, c("quantity", "পরিমাণ", "Quantity", "number"), c("unit", "একক", "Unit", "code"), COST, NOTE] },
    ],
  },
  {
    id: "breeding", label: ["প্রজনন", "Breeding"], icon: Baby, group: PRODUCTION, when: (d) => large(d) && d.sex !== "MALE",
    datasets: [
      { key: "reproduction", title: ["প্রজননের ঘটনা", "Breeding events"], time: ADDED, columns: [c("event", "ঘটনা", "Event", "code"), DAY, c("conceivedOn", "গর্ভধারণ", "Conceived", "date"), NOTE] },
      { key: "inseminations", title: ["কৃত্রিম প্রজনন", "Artificial insemination"], time: ["সেবার তারিখ", "Service date"], columns: [c("semen", "সিমেন", "Semen"), c("batch", "ব্যাচ", "Batch"), c("straws", "স্ট্র", "Straws", "number"), c("provider", "টেকনিশিয়ান", "Technician"), c("checkOn", "গর্ভ পরীক্ষা", "Pregnancy check", "date"), AMOUNT] },
      { key: "heatReminders", title: ["রিমাইন্ডার", "Reminders"], time: ["তৈরি", "Created"], columns: [c("kind", "ধরন", "Type", "code"), c("dueAt", "কবে", "Due", "datetime"), c("sentAt", "পাঠানো", "Sent", "datetime"), STATUS] },
    ],
  },

  {
    id: "vaccine", label: ["টিকা", "Vaccination"], icon: Syringe, group: HEALTH, count: (d) => d.counts.vaccinations,
    datasets: [
      { key: "vaccinations", title: ["দেওয়া টিকা", "Vaccines given"], time: GIVEN, dayOnly: true, columns: [c("name", "রোগ", "Disease", "text", "nameEn"), c("dose", "ডোজ", "Dose", "number"), c("batch", "ব্যাচ", "Batch"), c("source", "কে জানিয়েছেন", "Reported by", "code"), STATUS] },
      { key: "vaccinePlans", title: ["টিকার পরিকল্পনা", "Vaccination plans"], time: ["তৈরি", "Created"], href: (id) => `/admin/vaccination/plans/${id}`, columns: planColumns },
      { key: "oldVaccines", title: ["পুরোনো টিকার রেকর্ড", "Earlier vaccine records"], time: ADDED, columns: [c("name", "টিকা", "Vaccine"), c("dueAt", "নির্ধারিত", "Due", "date"), c("givenAt", "দেওয়া", "Given", "date"), c("nextAt", "পরেরটি", "Next", "date"), STATUS] },
    ],
  },
  {
    id: "deworm", label: ["কৃমিনাশক", "Deworming"], icon: Bug, group: HEALTH, count: (d) => d.counts.dewormings,
    datasets: [
      { key: "dewormings", title: ["দেওয়া কৃমিনাশক", "Dewormings given"], time: GIVEN, dayOnly: true, columns: [c("name", "লক্ষ্য", "Target", "text", "nameEn"), c("product", "ওষুধ", "Product"), c("dose", "মাত্রা", "Dose"), c("source", "কে জানিয়েছেন", "Reported by", "code"), STATUS] },
      { key: "dewormPlans", title: ["কৃমিনাশক পরিকল্পনা", "Deworming plans"], time: ["তৈরি", "Created"], columns: planColumns },
      { key: "oldDewormings", title: ["পুরোনো কৃমিনাশক রেকর্ড", "Earlier deworming records"], time: ADDED, columns: [c("product", "ওষুধ", "Product"), c("givenAt", "দেওয়া", "Given", "date"), c("nextAt", "পরেরটি", "Next", "date")] },
    ],
  },
  {
    id: "health", label: ["রোগ ও চিকিৎসা", "Illness and treatment"], icon: HeartPulse, group: HEALTH, private: true, count: (d) => d.counts.treatments, alert: (d) => d.counts.treatments > 0,
    datasets: [
      { key: "treatments", title: ["খামারে চলা চিকিৎসা", "Treatment on the farm"], time: ADDED, columns: [c("title", "চিকিৎসা", "Treatment"), c("diagnosis", "রোগ", "Diagnosis"), c("startAt", "শুরু", "Start", "date"), c("endAt", "শেষ", "End", "date"), STATUS] },
      { key: "cases", title: ["ডাক্তারের দেখা কেস", "Cases seen by a vet"], time: WHEN, href: (_id, row) => `/admin/service-requests/${row.request}`, columns: [PROVIDER, c("complaint", "সমস্যা", "Complaint"), c("diagnosis", "রোগ নির্ণয়", "Diagnosis"), c("followUpAt", "ফলোআপ", "Follow-up", "date"), STATUS] },
      { key: "prescriptions", title: ["প্রেসক্রিপশন", "Prescriptions"], time: ["তৈরি", "Created"], columns: [PROVIDER, c("medicines", "ওষুধের সংখ্যা", "Medicines", "number"), c("until", "মেয়াদ", "Valid until", "date"), STATUS] },
      { key: "health", title: ["স্বাস্থ্য রেকর্ড", "Health records"], time: ADDED, columns: [DAY, c("type", "ধরন", "Type", "code"), c("title", "বিবরণ", "Title"), c("disease", "রোগ", "Disease"), NOTE] },
      { key: "checkins", title: ["দৈনিক অবস্থা", "Daily check-ins"], time: ADDED, columns: [DAY, c("condition", "কেমন আছে", "Condition", "code"), c("signs", "লক্ষণ", "Signs", "codes"), NOTE] },
    ],
  },
  {
    id: "services", label: ["ডাক্তার ও সেবা", "Vet and services"], icon: Stethoscope, group: HEALTH, count: (d) => d.counts.services,
    datasets: [
      { key: "serviceRequests", title: ["সেবার অনুরোধ", "Service requests"], time: ["অনুরোধের সময়", "Requested"], href: (id) => `/admin/service-requests/${id}`, columns: [c("title", "সেবা", "Service"), c("type", "ধরন", "Type", "code"), PROVIDER, AMOUNT, c("emergency", "জরুরি", "Emergency", "yesno"), STATUS] },
      { key: "consultations", title: ["অনলাইন পরামর্শ", "Online consultations"], time: ["বুকিং", "Booked"], columns: [c("mode", "ধরন", "Mode", "code"), c("provider", "ডাক্তার", "Doctor"), AMOUNT, c("scheduledAt", "নির্ধারিত সময়", "Scheduled", "datetime"), STATUS] },
      { key: "aiRequests", title: ["প্রজনন সেবার অনুরোধ", "Insemination requests"], time: ["অনুরোধের সময়", "Requested"], when: large, columns: [c("breed", "জাত", "Breed"), c("provider", "টেকনিশিয়ান", "Technician"), AMOUNT, STATUS] },
    ],
  },

  {
    id: "money", label: ["আয় ও খরচ", "Income and cost"], icon: HandCoins, group: FARM, private: true,
    datasets: [
      { key: "ledger", title: ["খামারের হিসাবে এই প্রাণী", "This animal in the farm's books"], time: ADDED, columns: [DAY, c("direction", "ধরন", "Type", "code"), c("category", "খাত", "Category", "code"), AMOUNT, NOTE] },
      { key: "expenses", title: ["আলাদা লেখা খরচ", "Expenses recorded separately"], time: ADDED, columns: [DAY, c("category", "খাত", "Category", "code"), AMOUNT, NOTE] },
    ],
  },
  {
    id: "work", label: ["কাজ ও দৈনিক নোট", "Tasks and daily notes"], icon: ListChecks, group: FARM, when: large,
    datasets: [
      { key: "tasks", title: ["কাজ", "Tasks"], time: ["তৈরি", "Created"], columns: [c("title", "কাজ", "Task"), c("dueAt", "কবে", "Due", "date"), c("doneAt", "শেষ হয়েছে", "Done", "datetime"), STATUS] },
      { key: "dailyLogs", title: ["দৈনিক নোট", "Daily notes"], time: ADDED, columns: [DAY, c("kind", "ধরন", "Type", "code"), c("title", "বিবরণ", "Title"), c("quantity", "পরিমাণ", "Quantity", "number"), c("unit", "একক", "Unit", "code"), NOTE] },
    ],
  },

  { id: "manage", label: ["প্রাণী নিয়ন্ত্রণ", "Manage animal"], icon: Settings2, group: CONTROL, private: true },
  { id: "admin-log", label: ["অ্যাডমিন লগ", "Admin log"], icon: History, group: CONTROL, private: true,
    datasets: [{ key: "adminLog", title: ["এই প্রাণীর তথ্যে স্টাফের কাজ", "Staff actions on this animal"], time: WHEN, columns: [c("action", "কাজ", "Action", "code"), c("actor", "কে", "By"), c("role", "ভূমিকা", "Role", "code"), c("reason", "কারণ", "Reason")] }],
  },
];
