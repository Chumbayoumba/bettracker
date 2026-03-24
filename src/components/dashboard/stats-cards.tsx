import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Target, DollarSign, BarChart3, Clock, Trophy, XCircle, Flame } from "lucide-react";
import type { Stats } from "@/types";

export function StatsCards({ stats }: { stats: Stats }) {
  const cards = [
    { title: "Всего ставок", value: String(stats.totalBets), icon: BarChart3, color: "text-blue-500", bg: "bg-blue-500/10" },
    { title: "Общая сумма", value: `$${stats.totalStaked.toFixed(2)}`, icon: DollarSign, color: "text-violet-500", bg: "bg-violet-500/10" },
    {
      title: "Профит / Убыток",
      value: `${stats.totalProfit >= 0 ? "+" : ""}$${stats.totalProfit.toFixed(2)}`,
      icon: stats.totalProfit >= 0 ? TrendingUp : TrendingDown,
      color: stats.totalProfit >= 0 ? "text-emerald-500" : "text-red-500",
      bg: stats.totalProfit >= 0 ? "bg-emerald-500/10" : "bg-red-500/10",
    },
    {
      title: "ROI",
      value: `${stats.roi >= 0 ? "+" : ""}${stats.roi}%`,
      icon: Target,
      color: stats.roi >= 0 ? "text-emerald-500" : "text-red-500",
      bg: stats.roi >= 0 ? "bg-emerald-500/10" : "bg-red-500/10",
    },
    { title: "Винрейт", value: `${stats.winRate}%`, icon: Trophy, color: "text-amber-500", bg: "bg-amber-500/10" },
    { title: "Средний кэф", value: stats.avgOdds.toFixed(2), icon: BarChart3, color: "text-cyan-500", bg: "bg-cyan-500/10" },
    { title: "В ожидании", value: String(stats.pendingBets), icon: Clock, color: "text-orange-500", bg: "bg-orange-500/10" },
    { title: "В игре", value: `$${stats.pendingStaked.toFixed(2)}`, icon: Flame, color: "text-rose-500", bg: "bg-rose-500/10" },
    { title: "Победы / Поражения", value: `${stats.wonBets} / ${stats.lostBets}`, icon: stats.wonBets >= stats.lostBets ? Trophy : XCircle, color: "text-indigo-500", bg: "bg-indigo-500/10" },
  ];

  return (
    <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => (
        <Card key={c.title} className="overflow-hidden">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-muted-foreground">{c.title}</p>
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${c.bg}`}>
                <c.icon className={`h-4 w-4 ${c.color}`} />
              </div>
            </div>
            <p className={`text-xl font-bold tracking-tight ${c.color}`}>{c.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
