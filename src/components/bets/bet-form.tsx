"use client";

import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Image from "next/image";
import { createBet, updateBet } from "@/actions/bets";
import { betFormSchema, type BetFormInput } from "@/lib/validators";
import { matchOddsToEvent, type EventOdds, type SpreadLine, type TotalLine } from "@/lib/api/odds-api";
import type { Match } from "@/types";
import type { Bet } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Trophy, Search, Loader2, X, Zap, Radio, RefreshCw, ChevronDown } from "lucide-react";

const SPORTS = [
  { key: "all", label: "Все", icon: "🔥" },
  { key: "football", label: "Футбол", icon: "⚽" },
  { key: "basketball", label: "Баскетбол", icon: "🏀" },
  { key: "hockey", label: "Хоккей", icon: "🏒" },
  { key: "tennis", label: "Теннис", icon: "🎾" },
  { key: "mma", label: "MMA/Бокс", icon: "🥊" },
  { key: "baseball", label: "Бейсбол", icon: "⚾" },
];

const SPORT_KEYS = ["football", "basketball", "hockey", "tennis", "mma", "baseball"];

const BET_TYPES = [
  { value: "winner", label: "Победитель (1X2)" },
  { value: "total", label: "Тотал (Б/М)" },
  { value: "handicap", label: "Фора" },
  { value: "btts", label: "Обе забьют" },
];

const STATUSES = [
  { value: "pending", label: "⏳ Ожидание" },
  { value: "won", label: "✅ Выигрыш" },
  { value: "lost", label: "❌ Проигрыш" },
  { value: "void", label: "↩️ Возврат" },
];

function Crest({ src, name, size = 18 }: { src: string; name: string; size?: number }) {
  if (!src) return (
    <div style={{ width: size, height: size }} className="rounded-full bg-muted flex items-center justify-center text-[7px] font-bold shrink-0">
      {name.slice(0, 2).toUpperCase()}
    </div>
  );
  return <Image src={src} alt={name} width={size} height={size} className="object-contain shrink-0" unoptimized />;
}

function MatchTime({ utcDate, status }: { utcDate: string; status: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const date = new Date(utcDate);
  const diff = date.getTime() - now;
  const isLive = status === "IN_PLAY" || status === "LIVE" || status === "PAUSED" || (diff < 0 && diff > -3 * 3600000);
  const day = date.toLocaleDateString("ru-RU", { day: "numeric", month: "short", timeZone: "Europe/Moscow" });
  const time = date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Moscow" });

  if (isLive) return (
    <div className="text-center w-12 shrink-0">
      <div className="flex items-center justify-center gap-1 text-red-500">
        <Radio className="h-3 w-3 animate-pulse" />
        <span className="text-[10px] font-bold">LIVE</span>
      </div>
    </div>
  );

  // < 12 hours — show date/time + countdown
  if (diff > 0 && diff < 12 * 3600000) {
    const hours = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    return (
      <div className="text-center w-14 shrink-0">
        <p className="text-[9px] text-muted-foreground">{day}, {time}</p>
        <p className="text-[10px] font-mono text-amber-500 font-semibold">
          через {hours > 0 ? `${hours}ч ${mins}м` : `${mins}м`}
        </p>
      </div>
    );
  }

  // Default — show date + time (MSK)
  return (
    <div className="text-center w-12 shrink-0">
      <p className="text-[9px] text-muted-foreground">{day}</p>
      <p className="text-[11px] font-mono font-semibold">{time}</p>
    </div>
  );
}

interface Selection {
  matchKey: string;
  type: string; // "home" | "draw" | "away" | "spread_home" | "spread_away" | "total_over" | "total_under"
  odds: number;
  match: Match;
  label: string;
  sport: string;
  betType: "winner" | "handicap" | "total";
}

export function BetForm({ editBet, userBets = [] }: { editBet?: Bet; userBets?: Bet[] }) {
  const router = useRouter();
  const [sport, setSport] = useState("football");
  const [matches, setMatches] = useState<Match[]>([]);
  const [allOdds, setAllOdds] = useState<EventOdds[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(false);
  const [leagueFilter, setLeagueFilter] = useState("all");
  const [sortByTime, setSortByTime] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [stake, setStake] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [tab, setTab] = useState(editBet ? "manual" : "matches");
  const [matchCounts, setMatchCounts] = useState<Record<string, number>>({});
  const [expandedMatch, setExpandedMatch] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const { register, handleSubmit, control, formState: { errors }, watch } = useForm<BetFormInput>({
    resolver: zodResolver(betFormSchema),
    defaultValues: editBet ? {
      sport: editBet.sport, homeTeam: editBet.homeTeam, awayTeam: editBet.awayTeam,
      competition: editBet.competition, matchDate: new Date(editBet.matchDate).toISOString().slice(0, 16),
      betType: editBet.betType as BetFormInput["betType"], betDetail: editBet.betDetail || "",
      odds: editBet.odds, stake: editBet.stake, status: editBet.status as BetFormInput["status"],
    } : { sport: "football", betType: "winner", status: "pending", odds: 0, stake: 0, homeTeam: "", awayTeam: "", competition: "", matchDate: new Date().toISOString().slice(0, 16) },
  });

  const manualOdds = watch("odds");
  const manualStake = watch("stake");
  const manualWin = manualOdds > 1 && manualStake > 0 ? (manualOdds * manualStake).toFixed(2) : "0.00";

  const fetchSport = useCallback(async (s: string, signal?: AbortSignal, refresh = false) => {
    const r = refresh ? "&refresh=1" : "";
    const [mRes, oRes] = await Promise.all([
      fetch(`/api/matches?sport=${s}${r}`, { signal }).then(r => r.json()).catch(() => []),
      fetch(`/api/odds?sport=${s}${r}`, { signal }).then(r => r.json()).catch(() => ({ odds: [] })),
    ]);
    return { matches: mRes as Match[], odds: (oRes.odds || []) as EventOdds[] };
  }, []);

  const fetchData = useCallback(async (s: string, refresh = false) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setSelection(null);
    setLeagueFilter("all");
    setApiError(false);
    try {
      if (s === "all") {
        const results = await Promise.all(
          SPORT_KEYS.map(k => fetchSport(k, ctrl.signal, refresh).then(r => ({ sport: k, ...r })))
        );
        let allM: Match[] = [], allO: EventOdds[] = [];
        const counts: Record<string, number> = {};
        for (const r of results) {
          counts[r.sport] = r.matches.length;
          allM = allM.concat(r.matches);
          allO = allO.concat(r.odds);
        }
        setMatches(allM);
        setAllOdds(allO);
        setMatchCounts(counts);
      } else {
        const r = await fetchSport(s, ctrl.signal, refresh);
        setMatches(r.matches);
        setAllOdds(r.odds);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") { console.error(e); setApiError(true); }
    } finally { setLoading(false); }
  }, [fetchSport]);

  useEffect(() => { if (!editBet) fetchData(sport); }, [sport, editBet, fetchData]);

  const competitions = useMemo(() => {
    const map = new Map<string, { code: string; name: string; emblem: string; count: number }>();
    for (const m of matches) {
      const e = map.get(m.competitionCode);
      if (e) e.count++; else map.set(m.competitionCode, { code: m.competitionCode, name: m.competition, emblem: m.competitionEmblem, count: 1 });
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [matches]);

  const filtered = useMemo(() => {
    let list = leagueFilter === "all" ? matches : matches.filter(m => m.competitionCode === leagueFilter);
    if (sortByTime) list = [...list].sort((a, b) => new Date(a.utcDate).getTime() - new Date(b.utcDate).getTime());
    return list;
  }, [matches, leagueFilter, sortByTime]);

  const grouped = useMemo(() => {
    if (sortByTime) return { "Ближайшие матчи": filtered };
    return filtered.reduce<Record<string, Match[]>>((acc, m) => {
      (acc[m.competition] = acc[m.competition] || []).push(m);
      return acc;
    }, {});
  }, [filtered, sortByTime]);

  function getOdds(m: Match): EventOdds | null {
    return matchOddsToEvent(m.homeTeam, m.awayTeam, allOdds);
  }

  function getBetsForMatch(m: Match): Bet[] {
    return userBets.filter(b =>
      b.matchId === String(m.id) ||
      (b.homeTeam.toLowerCase() === m.homeTeam.toLowerCase() && b.awayTeam.toLowerCase() === m.awayTeam.toLowerCase())
    );
  }

  function matchKey(m: Match) { return `${m.competitionCode}-${m.id}`; }

  function getSport(m: Match) {
    return m.competitionCode.startsWith("basketball") ? "basketball"
      : m.competitionCode.startsWith("icehockey") ? "hockey"
      : m.competitionCode.startsWith("tennis") ? "tennis"
      : m.competitionCode.startsWith("mma") || m.competitionCode.startsWith("boxing") ? "mma"
      : m.competitionCode.startsWith("baseball") ? "baseball" : "football";
  }

  function selectBet(m: Match, type: string, odds: number, label: string, betType: "winner" | "handicap" | "total") {
    const key = matchKey(m);
    if (selection?.matchKey === key && selection.type === type) {
      setSelection(null); setStake(""); return;
    }
    setSelection({ matchKey: key, type, odds, match: m, label, sport: getSport(m), betType });
    setStake("");
  }

  function handleOddsClick(m: Match, type: "home" | "draw" | "away", value: number) {
    const label = type === "home" ? `П1 — ${m.homeTeam}` : type === "draw" ? "Ничья" : `П2 — ${m.awayTeam}`;
    selectBet(m, type, value, label, "winner");
  }

  async function handleInlineBet() {
    if (!selection || !stake || parseFloat(stake) <= 0) return;
    setSubmitting(true);
    const s = selection;
    const result = await createBet({
      sport: s.sport, homeTeam: s.match.homeTeam, awayTeam: s.match.awayTeam,
      competition: s.match.competition, matchDate: new Date(s.match.utcDate).toISOString().slice(0, 16),
      betType: s.betType, betDetail: s.label, odds: s.odds, stake: parseFloat(stake),
      status: "pending", matchId: String(s.match.id),
    });
    setSubmitting(false);
    if (result?.error) { toast.error(result.error); return; }
    toast.success("Ставка создана!");
    setSelection(null); setStake("");
    router.refresh();
  }

  async function onManualSubmit(data: BetFormInput) {
    setSubmitting(true);
    const result = editBet ? await updateBet(editBet.id, data) : await createBet(data);
    setSubmitting(false);
    if (result?.error) { toast.error(result.error); return; }
    toast.success(editBet ? "Ставка обновлена!" : "Ставка создана!");
    router.push("/bets"); router.refresh();
  }

  const stakeNum = parseFloat(stake) || 0;
  const potentialWin = selection && stakeNum > 0 ? (selection.odds * stakeNum).toFixed(2) : null;

  return (
    <div className="space-y-4">
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="matches"><Trophy className="h-3.5 w-3.5 mr-1.5" />Матчи</TabsTrigger>
          <TabsTrigger value="manual"><Search className="h-3.5 w-3.5 mr-1.5" />Вручную</TabsTrigger>
        </TabsList>

        <TabsContent value="matches" className="mt-3">
          <div className="flex gap-4">
            {/* LEFT: Sport disciplines — always visible */}
            <div className="w-36 shrink-0 space-y-1">
              {SPORTS.map(s => (
                <button key={s.key} onClick={() => { setSport(s.key); setSortByTime(false); }}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left
                    ${sport === s.key && !sortByTime ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}>
                  <span className="text-sm">{s.icon}</span>
                  <span>{s.label}</span>
                  {s.key === "all" && !loading && matches.length > 0 && sport === "all" && (
                    <Badge variant="secondary" className="ml-auto text-[9px] h-4 px-1">{matches.length}</Badge>
                  )}
                  {s.key !== "all" && matchCounts[s.key] !== undefined && sport === "all" && (
                    <span className="ml-auto text-[9px] opacity-60">{matchCounts[s.key]}</span>
                  )}
                </button>
              ))}
              <div className="border-t pt-1 mt-1">
                <button onClick={() => { if (sport !== "all") setSport("all"); setSortByTime(true); }}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left
                    ${sortByTime ? "bg-amber-500 text-white" : "hover:bg-accent"}`}>
                  <span className="text-sm">⏱</span>
                  <span>Ближайшие</span>
                </button>
              </div>
            </div>

            {/* RIGHT: Match list with spinner */}
            <div className="flex-1 min-w-0 space-y-3">
              {/* Refresh + League filter chips */}
              <div className="flex items-center gap-2">
                <button onClick={() => fetchData(sport, true)} disabled={loading}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-muted hover:bg-accent text-muted-foreground transition-colors disabled:opacity-50 shrink-0">
                  <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
                  Обновить
                </button>
                {!loading && competitions.length > 1 && (
                  <div className="flex flex-wrap gap-1">
                  <button onClick={() => setLeagueFilter("all")}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors
                      ${leagueFilter === "all" ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-accent"}`}>
                    Все ({matches.length})
                  </button>
                  {competitions.map(c => (
                    <button key={c.code} onClick={() => setLeagueFilter(c.code)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors
                        ${leagueFilter === c.code ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-accent"}`}>
                      {c.emblem && <Image src={c.emblem} alt="" width={12} height={12} className="object-contain" unoptimized />}
                      <span className="max-w-[100px] truncate">{c.name}</span>
                      <span className="text-[9px] opacity-60">{c.count}</span>
                    </button>
                  ))}
                  </div>
                )}
              </div>

              {loading ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">Загрузка матчей...</p>
                </div>
              ) : apiError ? (
                <Card><CardContent className="py-10 text-center space-y-3">
                  <p className="text-sm text-muted-foreground">В данный момент лайв-данные недоступны</p>
                  <Button variant="outline" size="sm" onClick={() => setTab("manual")}>Добавить ставку вручную</Button>
                </CardContent></Card>
              ) : filtered.length === 0 ? (
                <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">На данный момент матчей нет</CardContent></Card>
              ) : (
                Object.entries(grouped).map(([comp, ms]) => (
                  <Card key={comp} className="overflow-hidden">
                    <CardHeader className="py-2 px-3 bg-muted/50">
                      <CardTitle className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        {ms[0]?.competitionEmblem && <Image src={ms[0].competitionEmblem} alt="" width={14} height={14} className="object-contain" unoptimized />}
                        {comp}
                        <span className="ml-auto font-normal">П1 / X / П2</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0 divide-y divide-border/50">
                      {ms.map(m => {
                        const odds = getOdds(m);
                        const mk = matchKey(m);
                        const isSelected = selection?.matchKey === mk;
                        const myBets = getBetsForMatch(m);
                        return (
                          <div key={mk}>
                            <div className={`px-3 py-2.5 transition-colors ${isSelected ? "bg-primary/5" : "hover:bg-accent/30"}`}>
                              <div className="flex items-center gap-2">
                                <MatchTime utcDate={m.utcDate} status={m.status} />
                                <div className="flex-1 min-w-0 space-y-0.5">
                                  <div className="flex items-center gap-1.5">
                                    <Crest src={m.homeTeamCrest} name={m.homeTeam} />
                                    <span className="text-xs font-medium truncate">{m.homeTeam}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <Crest src={m.awayTeamCrest} name={m.awayTeam} />
                                    <span className="text-xs font-medium truncate">{m.awayTeam}</span>
                                  </div>
                                </div>
                                {odds ? (
                                  <div className="flex gap-1 shrink-0">
                                    <button type="button" onClick={() => handleOddsClick(m, "home", odds.homeWin)}
                                      className={`w-14 py-1.5 text-center text-[11px] font-mono font-bold rounded transition-all
                                        ${isSelected && selection?.type === "home"
                                          ? "bg-emerald-500 text-white shadow-md scale-105"
                                          : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 hover:scale-105"}`}>
                                      {odds.homeWin.toFixed(2)}
                                    </button>
                                    {odds.draw !== null && (
                                      <button type="button" onClick={() => handleOddsClick(m, "draw", odds.draw!)}
                                        className={`w-14 py-1.5 text-center text-[11px] font-mono font-bold rounded transition-all
                                          ${isSelected && selection?.type === "draw"
                                            ? "bg-amber-500 text-white shadow-md scale-105"
                                            : "bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 hover:scale-105"}`}>
                                        {odds.draw!.toFixed(2)}
                                      </button>
                                    )}
                                    <button type="button" onClick={() => handleOddsClick(m, "away", odds.awayWin)}
                                      className={`w-14 py-1.5 text-center text-[11px] font-mono font-bold rounded transition-all
                                        ${isSelected && selection?.type === "away"
                                          ? "bg-blue-500 text-white shadow-md scale-105"
                                          : "bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 hover:scale-105"}`}>
                                      {odds.awayWin.toFixed(2)}
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-[9px] text-muted-foreground w-[130px] text-center">нет коэфф.</span>
                                )}
                              </div>
                              {/* Expand button for more markets */}
                              {odds && (odds.spreads?.length > 0 || odds.totals?.length > 0) && (
                                <button type="button" onClick={() => setExpandedMatch(expandedMatch === mk ? null : mk)}
                                  className="flex items-center gap-1 ml-14 mt-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors">
                                  <ChevronDown className={`h-3 w-3 transition-transform ${expandedMatch === mk ? "rotate-180" : ""}`} />
                                  {expandedMatch === mk ? "Свернуть" : "Фора · Тотал"}
                                </button>
                              )}
                              {expandedMatch === mk && odds && (
                                <div className="ml-14 mt-1.5 space-y-1.5">
                                  {odds.spreads?.length > 0 && (
                                    <div>
                                      <p className="text-[9px] text-muted-foreground font-semibold mb-1">Фора</p>
                                      <div className="flex flex-wrap gap-1">
                                        {odds.spreads.map(sp => (
                                          <div key={sp.point} className="flex gap-0.5">
                                            <button type="button" onClick={() => selectBet(m, `spread_home_${sp.point}`, sp.homeOdds, `Ф1 (${sp.point > 0 ? "+" : ""}${sp.point}) — ${m.homeTeam}`, "handicap")}
                                              className={`px-2 py-1 text-[10px] font-mono rounded transition-all
                                                ${isSelected && selection?.type === `spread_home_${sp.point}` ? "bg-emerald-500 text-white" : "bg-muted hover:bg-accent"}`}>
                                              {m.homeTeam.slice(0, 3)} ({sp.point > 0 ? "+" : ""}{sp.point}) {sp.homeOdds.toFixed(2)}
                                            </button>
                                            <button type="button" onClick={() => selectBet(m, `spread_away_${sp.point}`, sp.awayOdds, `Ф2 (${-sp.point > 0 ? "+" : ""}${-sp.point}) — ${m.awayTeam}`, "handicap")}
                                              className={`px-2 py-1 text-[10px] font-mono rounded transition-all
                                                ${isSelected && selection?.type === `spread_away_${sp.point}` ? "bg-blue-500 text-white" : "bg-muted hover:bg-accent"}`}>
                                              {m.awayTeam.slice(0, 3)} ({-sp.point > 0 ? "+" : ""}{-sp.point}) {sp.awayOdds.toFixed(2)}
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  {odds.totals?.length > 0 && (
                                    <div>
                                      <p className="text-[9px] text-muted-foreground font-semibold mb-1">Тотал</p>
                                      <div className="flex flex-wrap gap-1">
                                        {odds.totals.map(t => (
                                          <div key={t.point} className="flex gap-0.5">
                                            <button type="button" onClick={() => selectBet(m, `total_over_${t.point}`, t.overOdds, `ТБ (${t.point})`, "total")}
                                              className={`px-2 py-1 text-[10px] font-mono rounded transition-all
                                                ${isSelected && selection?.type === `total_over_${t.point}` ? "bg-amber-500 text-white" : "bg-muted hover:bg-accent"}`}>
                                              Б {t.point} — {t.overOdds.toFixed(2)}
                                            </button>
                                            <button type="button" onClick={() => selectBet(m, `total_under_${t.point}`, t.underOdds, `ТМ (${t.point})`, "total")}
                                              className={`px-2 py-1 text-[10px] font-mono rounded transition-all
                                                ${isSelected && selection?.type === `total_under_${t.point}` ? "bg-amber-500 text-white" : "bg-muted hover:bg-accent"}`}>
                                              М {t.point} — {t.underOdds.toFixed(2)}
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}
                              {myBets.length > 0 && (
                                <div className="mt-1.5 flex flex-wrap gap-1.5 ml-14">
                                  {myBets.map(b => (
                                    <span key={b.id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-violet-500/10 text-violet-600 dark:text-violet-400 text-[9px] font-medium">
                                      💰 ${b.stake} × {b.odds.toFixed(2)} — {b.betDetail || "Ставка"}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            {isSelected && selection && (
                              <div className="px-3 pb-3 bg-primary/5 border-t border-primary/10">
                                <div className="flex items-center gap-3 pt-2.5">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <Badge variant="outline" className="text-[10px] shrink-0">
                                        <Zap className="h-2.5 w-2.5 mr-0.5" />{selection.label}
                                      </Badge>
                                      <span className="text-xs font-mono font-bold text-primary">{selection.odds.toFixed(2)}</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Input type="number" min="1" step="1" placeholder="Сумма"
                                      value={stake} onChange={e => setStake(e.target.value)}
                                      className="h-8 w-24 text-xs font-mono text-center" autoFocus />
                                    {potentialWin && (
                                      <span className="text-xs font-mono font-bold text-emerald-500 whitespace-nowrap">→ ${potentialWin}</span>
                                    )}
                                    <Button size="sm" className="h-8 text-xs px-4" disabled={submitting || stakeNum <= 0}
                                      onClick={handleInlineBet}>
                                      {submitting ? <Loader2 className="h-3 w-3 animate-spin" /> : "Поставить"}
                                    </Button>
                                    <button type="button" onClick={() => { setSelection(null); setStake(""); }}
                                      className="text-muted-foreground hover:text-foreground">
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="manual" className="mt-3">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">Ввод вручную</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onManualSubmit)} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Спорт</Label>
                    <Controller name="sport" control={control} render={({ field }) => (
                      <Select value={field.value} onValueChange={v => v && field.onChange(v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {SPORTS.filter(s => s.key !== "all").map(s => <SelectItem key={s.key} value={s.key}>{s.icon} {s.label}</SelectItem>)}
                          <SelectItem value="other">🎯 Другое</SelectItem>
                        </SelectContent>
                      </Select>
                    )} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Лига</Label>
                    <Input placeholder="Premier League" {...register("competition")} />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Хозяева</Label>
                    <Input placeholder="Домашняя команда" {...register("homeTeam")} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Гости</Label>
                    <Input placeholder="Гостевая команда" {...register("awayTeam")} />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label className="text-xs"><Calendar className="h-3 w-3 inline mr-1" />Дата</Label>
                    <Input type="datetime-local" {...register("matchDate")} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Тип ставки</Label>
                    <Controller name="betType" control={control} render={({ field }) => (
                      <Select value={field.value} onValueChange={v => v && field.onChange(v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{BET_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                      </Select>
                    )} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Статус</Label>
                    <Controller name="status" control={control} render={({ field }) => (
                      <Select value={field.value} onValueChange={v => v && field.onChange(v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                      </Select>
                    )} />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Детали ставки</Label>
                  <Input placeholder="П1, Тотал больше 2.5, Фора -1.5..." {...register("betDetail")} />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Коэффициент</Label>
                    <Input type="number" step="0.01" min="1.01" {...register("odds", { valueAsNumber: true })} />
                    {errors.odds && <p className="text-[10px] text-destructive">{errors.odds.message}</p>}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Сумма ставки ($)</Label>
                    <Input type="number" step="1" min="1" placeholder="100" {...register("stake", { valueAsNumber: true })} />
                    {errors.stake && <p className="text-[10px] text-destructive">{errors.stake.message}</p>}
                  </div>
                </div>
                {manualOdds > 1 && manualStake > 0 && (
                  <div className="rounded-lg bg-emerald-500/5 border border-emerald-500/20 p-3 flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">Возможный выигрыш</span>
                    <span className="font-mono font-bold text-emerald-500">${manualWin}</span>
                  </div>
                )}
                <div className="flex gap-2">
                  <Button type="submit" disabled={submitting}>
                    {submitting ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" />Сохраняем...</> : editBet ? "Сохранить" : "Создать ставку"}
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => router.back()}>Отмена</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
