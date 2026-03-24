export type BetType = "winner" | "total" | "handicap" | "btts";
export type BetStatus = "pending" | "won" | "lost" | "void";
export type Sport = "football" | "basketball" | "tennis" | "hockey" | "other";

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

export interface OddsData {
  bookmaker: string;
  homeWin: number;
  draw: number | null;
  awayWin: number;
  lastUpdate: string;
}

export interface BetFilters {
  sport?: string;
  betType?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface Stats {
  totalBets: number;
  totalStaked: number;
  totalProfit: number;
  roi: number;
  winRate: number;
  avgOdds: number;
  pendingBets: number;
  pendingStaked: number;
  wonBets: number;
  lostBets: number;
}
