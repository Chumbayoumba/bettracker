import { getStats, getBets } from "@/actions/bets";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { ProfitChart } from "@/components/dashboard/profit-chart";
import { SportDistribution } from "@/components/dashboard/sport-distribution";
import { StreakChart } from "@/components/dashboard/streak-chart";
import { BetFiltersBar } from "@/components/bets/bet-filters";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { PlusCircle, ArrowRight } from "lucide-react";
import type { BetFilters } from "@/types";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const filters: BetFilters = {
    sport: params.sport || undefined,
    betType: params.betType || undefined,
    status: params.status || undefined,
    dateFrom: params.dateFrom || undefined,
    dateTo: params.dateTo || undefined,
  };

  const [stats, bets] = await Promise.all([getStats(filters), getBets(filters)]);
  const recentBets = bets.slice(0, 5);

  const statusColors: Record<string, string> = {
    won: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    lost: "bg-red-500/10 text-red-600 border-red-500/20",
    pending: "bg-amber-500/10 text-amber-600 border-amber-500/20",
    void: "bg-gray-500/10 text-gray-500 border-gray-500/20",
  };
  const statusLabels: Record<string, string> = { won: "Выигрыш", lost: "Проигрыш", pending: "Ожидание", void: "Возврат" };
  const sportIcons: Record<string, string> = { football: "⚽", basketball: "🏀", hockey: "🏒", tennis: "🎾", mma: "🥊", baseball: "⚾" };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Дашборд</h1>
          <p className="text-sm text-muted-foreground">Обзор вашей статистики ставок</p>
        </div>
        <Link href="/bets/new">
          <Button size="sm"><PlusCircle className="h-4 w-4 mr-1.5" />Новая ставка</Button>
        </Link>
      </div>

      <BetFiltersBar basePath="/dashboard" />

      <StatsCards stats={stats} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ProfitChart bets={bets} />
        </div>
        <SportDistribution bets={bets} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <StreakChart bets={bets} />
        </div>

        {/* Recent bets */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Последние ставки</CardTitle>
              <Link href="/bets">
                <Button variant="ghost" size="sm" className="text-xs h-7">Все <ArrowRight className="h-3 w-3 ml-1" /></Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentBets.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Нет ставок</p>
            ) : (
              recentBets.map(bet => {
                const profit = bet.payout !== null ? bet.payout - bet.stake : null;
                return (
                  <div key={bet.id} className="flex items-center gap-3 py-1.5">
                    <span className="text-lg">{sportIcons[bet.sport] || "🎯"}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{bet.homeTeam} — {bet.awayTeam}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {format(new Date(bet.matchDate), "dd MMM", { locale: ru })} · кэф {bet.odds.toFixed(2)} · ${bet.stake}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <Badge variant="outline" className={`text-[9px] ${statusColors[bet.status]}`}>
                        {statusLabels[bet.status]}
                      </Badge>
                      {profit !== null && profit !== 0 && (
                        <p className={`text-[10px] font-mono mt-0.5 ${profit > 0 ? "text-emerald-500" : "text-red-500"}`}>
                          {profit > 0 ? "+" : ""}{profit.toFixed(0)}$
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
