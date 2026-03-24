export interface Match {
  id: number;
  homeTeam: string;
  awayTeam: string;
  homeTeamCrest: string;
  awayTeamCrest: string;
  competition: string;
  competitionEmblem: string;
  competitionCode: string;
  utcDate: string;
  status: string;
}

const BASE = "https://api.football-data.org/v4";

// All free-tier competitions
const FREE_COMPETITIONS = [
  "PL", "BL1", "SA", "PD", "FL1", "CL", "DED", "PPL", "BSA", "ELC", "WC", "EC",
];

const COMP_NAMES: Record<string, string> = {
  PL: "Премьер-лига", BL1: "Бундеслига", SA: "Серия А", PD: "Ла Лига",
  FL1: "Лига 1", CL: "Лига чемпионов", DED: "Эредивизи", PPL: "Примейра-лига",
  BSA: "Серия А (Бразилия)", ELC: "Чемпионшип", WC: "Чемпионат мира", EC: "Евро",
};

let cache: { data: Match[]; ts: number } | null = null;
const TTL = 10 * 60 * 1000; // 10 min cache

export function getCompetitionName(code: string): string {
  return COMP_NAMES[code] || code;
}

export async function getMatches(refresh = false): Promise<Match[]> {
  if (!refresh && cache && Date.now() - cache.ts < TTL) return cache.data;

  const token = process.env.FOOTBALL_DATA_API_KEY;
  if (!token) return [];

  const today = new Date();
  const future = new Date(Date.now() + 10 * 86400000);
  const dateFrom = today.toISOString().split("T")[0];
  const dateTo = future.toISOString().split("T")[0];

  try {
    // Single request for all matches across free competitions
    const comps = FREE_COMPETITIONS.join(",");
    const res = await fetch(
      `${BASE}/matches?dateFrom=${dateFrom}&dateTo=${dateTo}&competitions=${comps}`,
      {
        headers: { "X-Auth-Token": token },
        next: { revalidate: 600 },
      }
    );

    if (!res.ok) {
      console.error("Football-Data API error:", res.status);
      return cache?.data || [];
    }

    const json = await res.json();
    const matches: Match[] = (json.matches || [])
      .filter((m: Record<string, unknown>) => {
        const status = m.status as string;
        return status === "SCHEDULED" || status === "TIMED" || status === "IN_PLAY" || status === "PAUSED" || status === "LIVE";
      })
      .map((m: Record<string, unknown>) => {
        const home = m.homeTeam as Record<string, string>;
        const away = m.awayTeam as Record<string, string>;
        const comp = m.competition as Record<string, string>;
        return {
          id: m.id as number,
          homeTeam: home?.name || "TBD",
          awayTeam: away?.name || "TBD",
          homeTeamCrest: home?.crest || "",
          awayTeamCrest: away?.crest || "",
          competition: comp?.name || "",
          competitionEmblem: comp?.emblem || "",
          competitionCode: comp?.code || "",
          utcDate: m.utcDate as string,
          status: m.status as string,
        };
      });

    cache = { data: matches, ts: Date.now() };
    return matches;
  } catch (e) {
    console.error("Football-Data fetch error:", e);
    return cache?.data || [];
  }
}
