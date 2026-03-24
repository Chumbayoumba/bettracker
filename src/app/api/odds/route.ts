import { NextRequest, NextResponse } from "next/server";
import { getOddsBySport, getQuotaRemaining } from "@/lib/api/odds-api";

export async function GET(req: NextRequest) {
  const sport = req.nextUrl.searchParams.get("sport") || "football";
  const refresh = req.nextUrl.searchParams.get("refresh") === "1";
  const odds = await getOddsBySport(sport, refresh);
  return NextResponse.json({ odds, quotaRemaining: getQuotaRemaining(), sport });
}
