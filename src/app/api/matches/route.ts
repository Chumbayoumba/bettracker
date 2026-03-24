import { NextRequest, NextResponse } from "next/server";
import { getMatches } from "@/lib/api/football-data";
import { getOddsBySport, LEAGUE_NAMES } from "@/lib/api/odds-api";
import type { Match } from "@/types";

export async function GET(req: NextRequest) {
  const sport = req.nextUrl.searchParams.get("sport") || "football";
  const refresh = req.nextUrl.searchParams.get("refresh") === "1";

  if (sport === "football") {
    const matches = await getMatches(refresh);
    return NextResponse.json(matches);
  }

  // For non-football: build Match[] from Odds API events
  const odds = await getOddsBySport(sport, refresh);
  const matches: Match[] = odds.map((e, i) => ({
    id: i + 1,
    homeTeam: e.home_team,
    awayTeam: e.away_team,
    homeTeamCrest: "",
    awayTeamCrest: "",
    competition: LEAGUE_NAMES[e.sport_key] || e.sport_key,
    competitionEmblem: "",
    competitionCode: e.sport_key,
    utcDate: e.commence_time,
    status: "SCHEDULED",
  }));

  return NextResponse.json(matches);
}
