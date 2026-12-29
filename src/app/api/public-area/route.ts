import { NextResponse } from "next/server";
import { searchAreas } from "@/lib/public-site/data";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") || "").trim();
  const locale = params.get("locale") === "en" ? "en" : "bn";
  if (q.length < 2 || q.length > 80) return NextResponse.json([], { status: 400 });
  const result = await searchAreas(q, locale);
  return result.state === "ok" ? NextResponse.json(result.data) : NextResponse.json([], { status: 503 });
}
