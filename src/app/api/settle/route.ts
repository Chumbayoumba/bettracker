import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const pendingBets = await db.bet.findMany({
    where: { userId: session.user.id, status: "pending", matchDate: { lt: new Date() } },
  });

  if (pendingBets.length === 0) return NextResponse.json({ settled: 0 });

  let settledCount = 0;
  const footballApiKey = process.env.FOOTBALL_DATA_API_KEY;
  const oddsApiKey = process.env.ODDS_API_KEY;

  for (const bet of pendingBets) {
    try {
      let homeScore: number | null = null;
      let awayScore: number | null = null;

      if (bet.sport === "football" && bet.matchId && footballApiKey) {
        // Football-Data.org
        const res = await fetch(`https://api.football-data.org/v4/matches/${bet.matchId}`, {
          headers: { "X-Auth-Token": footballApiKey },
        });
        if (!res.ok) continue;
        const match = await res.json();
        if (match.status !== "FINISHED") continue;
        homeScore = match.score?.fullTime?.home;
        awayScore = match.score?.fullTime?.away;
      } else if (oddsApiKey) {
        // Odds API scores — search by team names
        const scores = await fetchOddsScores(bet.sport, oddsApiKey);
        const found = scores.find(s =>
          normalize(s.home) === normalize(bet.homeTeam) && normalize(s.away) === normalize(bet.awayTeam)
        );
        if (!found || !found.completed) continue;
        homeScore = found.homeScore;
        awayScore = found.awayScore;
      }

      if (homeScore == null || awayScore == null) continue;

      const detail = (bet.betDetail || "").toLowerCase();
      let won = false;
      if (detail.includes("п1") || detail.includes("home")) won = homeScore > awayScore;
      else if (detail.includes("п2") || detail.includes("away")) won = awayScore > homeScore;
      else if (detail.includes("ничья") || detail.includes("draw")) won = homeScore === awayScore;

      await db.bet.update({
        where: { id: bet.id },
        data: { status: won ? "won" : "lost", payout: won ? bet.stake * bet.odds : 0 },
      });
      settledCount++;
    } catch { /* skip */ }
  }

  if (settledCount > 0) {
    revalidatePath("/bets");
    revalidatePath("/dashboard");
  }

  return NextResponse.json({ settled: settledCount, total: pendingBets.length });
}

function normalize(name: string) {
  return name.toLowerCase().replace(/[^a-zа-яё0-9]/g, "").trim();
}

interface ScoreResult { home: string; away: string; homeScore: number; awayScore: number; completed: boolean }

const scoresCache = new Map<string, { data: ScoreResult[]; ts: number }>();
const SPORT_MAP: Record<string, string[]> = {
  basketball: ["basketball_nba"], hockey: ["icehockey_nhl"],
  tennis: ["tennis_atp_miami_open", "tennis_wta_miami_open"],
  mma: ["mma_mixed_martial_arts"], baseball: ["baseball_mlb"],
};

async function fetchOddsScores(sport: string, apiKey: string): Promise<ScoreResult[]> {
  const cached = scoresCache.get(sport);
  if (cached && Date.now() - cached.ts < 5 * 60 * 1000) return cached.data;

  const keys = SPORT_MAP[sport];
  if (!keys) return [];

  const results: ScoreResult[] = [];
  for (const key of keys) {
    try {
      const res = await fetch(
        `https://api.the-odds-api.com/v4/sports/${key}/scores?apiKey=${apiKey}&daysFrom=3`
      );
      if (!res.ok) continue;
      const data = await res.json() as Record<string, unknown>[];
      for (const event of data) {
        const scores = event.scores as { name: string; score: string }[] | null;
        if (!scores || scores.length < 2) continue;
        const home = scores.find(s => s.name === event.home_team);
        const away = scores.find(s => s.name === event.away_team);
        if (!home || !away) continue;
        results.push({
          home: event.home_team as string,
          away: event.away_team as string,
          homeScore: parseInt(home.score) || 0,
          awayScore: parseInt(away.score) || 0,
          completed: event.completed === true,
        });
      }
    } catch { /* skip */ }
  }

  scoresCache.set(sport, { data: results, ts: Date.now() });
  return results;
}
