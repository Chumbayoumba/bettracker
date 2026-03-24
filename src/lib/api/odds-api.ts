const BASE = "https://api.the-odds-api.com/v4";

// Sport discipline -> Odds API sport keys
export const SPORT_LEAGUES: Record<string, string[]> = {
  football: [
    "soccer_epl", "soccer_germany_bundesliga", "soccer_italy_serie_a",
    "soccer_spain_la_liga", "soccer_france_ligue_one", "soccer_uefa_champs_league",
    "soccer_netherlands_eredivisie", "soccer_efl_champ", "soccer_brazil_campeonato",
    "soccer_usa_mls", "soccer_argentina_primera_division", "soccer_portugal_primeira_liga",
  ],
  basketball: ["basketball_nba", "basketball_euroleague", "basketball_ncaab"],
  hockey: ["icehockey_nhl", "icehockey_ahl", "icehockey_sweden_hockey_league"],
  tennis: ["tennis_atp_miami_open", "tennis_wta_miami_open"],
  mma: ["mma_mixed_martial_arts", "boxing_boxing"],
  baseball: ["baseball_mlb"],
};

// Readable league names
export const LEAGUE_NAMES: Record<string, string> = {
  soccer_epl: "Премьер-лига", soccer_germany_bundesliga: "Бундеслига",
  soccer_italy_serie_a: "Серия А", soccer_spain_la_liga: "Ла Лига",
  soccer_france_ligue_one: "Лига 1", soccer_uefa_champs_league: "Лига чемпионов",
  soccer_netherlands_eredivisie: "Эредивизи", soccer_efl_champ: "Чемпионшип",
  soccer_brazil_campeonato: "Серия А (Бразилия)", soccer_usa_mls: "MLS",
  soccer_argentina_primera_division: "Примера (Аргентина)",
  soccer_portugal_primeira_liga: "Примейра-лига",
  basketball_nba: "NBA", basketball_euroleague: "Евролига", basketball_ncaab: "NCAA",
  icehockey_nhl: "NHL", icehockey_ahl: "AHL", icehockey_sweden_hockey_league: "SHL",
  tennis_atp_miami_open: "ATP Miami Open", tennis_wta_miami_open: "WTA Miami Open",
  mma_mixed_martial_arts: "MMA/UFC", boxing_boxing: "Бокс",
  baseball_mlb: "MLB",
};

export interface SpreadLine { point: number; homeOdds: number; awayOdds: number }
export interface TotalLine { point: number; overOdds: number; underOdds: number }

export interface EventOdds {
  id: string;
  home_team: string;
  away_team: string;
  sport_key: string;
  commence_time: string;
  homeWin: number;
  draw: number | null;
  awayWin: number;
  spreads: SpreadLine[];
  totals: TotalLine[];
}

let quotaRemaining = 500;
const oddsCache = new Map<string, { data: EventOdds[]; ts: number }>();
const TTL = 15 * 60 * 1000;

export function getQuotaRemaining() { return quotaRemaining; }

export async function getOddsBySport(sport: string, refresh = false): Promise<EventOdds[]> {
  const leagues = SPORT_LEAGUES[sport];
  if (!leagues) return [];

  const cached = oddsCache.get(sport);
  if (!refresh && cached && Date.now() - cached.ts < TTL) return cached.data;

  const apiKey = process.env.ODDS_API_KEY;
  if (!apiKey) return [];

  const results = await Promise.all(leagues.map(async (key) => {
    try {
      const res = await fetch(
        `${BASE}/sports/${key}/odds?regions=eu&markets=h2h,spreads,totals&oddsFormat=decimal&apiKey=${apiKey}`,
        { next: { revalidate: 900 } }
      );
      const rem = res.headers.get("x-requests-remaining");
      if (rem) quotaRemaining = parseInt(rem);
      if (!res.ok) return [];
      const json = await res.json() as Record<string, unknown>[];
      return json.map((e) => {
        const bms = (e.bookmakers as Record<string, unknown>[]) || [];
        let hSum = 0, dSum = 0, aSum = 0, count = 0;
        const spreadMap = new Map<number, { hSum: number; aSum: number; n: number }>();
        const totalMap = new Map<number, { oSum: number; uSum: number; n: number }>();

        for (const bm of bms) {
          const markets = (bm.markets as Record<string, unknown>[]) || [];

          // h2h
          const h2h = markets.find((m: Record<string, unknown>) => m.key === "h2h");
          if (h2h) {
            const outcomes = (h2h as Record<string, unknown>).outcomes as Record<string, unknown>[];
            const hp = outcomes.find((o) => o.name === e.home_team);
            const dp = outcomes.find((o) => o.name === "Draw");
            const ap = outcomes.find((o) => o.name === e.away_team);
            if (hp && ap) {
              hSum += hp.price as number;
              dSum += (dp?.price as number) || 0;
              aSum += ap.price as number;
              count++;
            }
          }

          // spreads
          const sp = markets.find((m: Record<string, unknown>) => m.key === "spreads");
          if (sp) {
            const outcomes = (sp as Record<string, unknown>).outcomes as Record<string, unknown>[];
            const ho = outcomes.find((o) => o.name === e.home_team);
            const ao = outcomes.find((o) => o.name === e.away_team);
            if (ho && ao) {
              const pt = ho.point as number;
              const cur = spreadMap.get(pt) || { hSum: 0, aSum: 0, n: 0 };
              cur.hSum += ho.price as number; cur.aSum += ao.price as number; cur.n++;
              spreadMap.set(pt, cur);
            }
          }

          // totals
          const tot = markets.find((m: Record<string, unknown>) => m.key === "totals");
          if (tot) {
            const outcomes = (tot as Record<string, unknown>).outcomes as Record<string, unknown>[];
            const ov = outcomes.find((o) => o.name === "Over");
            const un = outcomes.find((o) => o.name === "Under");
            if (ov && un) {
              const pt = ov.point as number;
              const cur = totalMap.get(pt) || { oSum: 0, uSum: 0, n: 0 };
              cur.oSum += ov.price as number; cur.uSum += un.price as number; cur.n++;
              totalMap.set(pt, cur);
            }
          }
        }

        if (count === 0) return null;

        const spreads: SpreadLine[] = Array.from(spreadMap.entries()).map(([point, v]) => ({
          point, homeOdds: Math.round((v.hSum / v.n) * 100) / 100, awayOdds: Math.round((v.aSum / v.n) * 100) / 100,
        }));
        const totals: TotalLine[] = Array.from(totalMap.entries()).map(([point, v]) => ({
          point, overOdds: Math.round((v.oSum / v.n) * 100) / 100, underOdds: Math.round((v.uSum / v.n) * 100) / 100,
        }));

        return {
          id: e.id as string,
          home_team: e.home_team as string,
          away_team: e.away_team as string,
          sport_key: e.sport_key as string,
          commence_time: e.commence_time as string,
          homeWin: Math.round((hSum / count) * 100) / 100,
          draw: dSum > 0 ? Math.round((dSum / count) * 100) / 100 : null,
          awayWin: Math.round((aSum / count) * 100) / 100,
          spreads, totals,
        };
      }).filter(Boolean) as EventOdds[];
    } catch { return []; }
  }));

  const all = results.flat();
  oddsCache.set(sport, { data: all, ts: Date.now() });
  return all;
}

// Fuzzy team name matching
function teamKey(name: string): string {
  return name.toLowerCase()
    .replace(/^(fc|sc|ac|ec|ca|cr|ss|us|as|rc|cd|cf|afc|ssc)\s+/i, "")
    .replace(/\s+(fc|sc|ac|ec|ca|cr|ss|us|as|rc|cd|cf|afc|ssc)$/i, "")
    .replace(/[^a-zа-яё0-9\s]/g, "")
    .trim().split(/\s+/).sort().join(" ");
}

export function matchOddsToEvent(homeTeam: string, awayTeam: string, allOdds: EventOdds[]): EventOdds | null {
  const hk = teamKey(homeTeam), ak = teamKey(awayTeam);
  for (const o of allOdds) {
    if (teamKey(o.home_team) === hk && teamKey(o.away_team) === ak) return o;
  }
  for (const o of allOdds) {
    const oh = teamKey(o.home_team), oa = teamKey(o.away_team);
    if ((oh.includes(hk) || hk.includes(oh)) && (oa.includes(ak) || ak.includes(oa))) return o;
  }
  return null;
}
