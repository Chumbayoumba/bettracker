"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Cell, ResponsiveContainer } from "recharts";
import { Flame } from "lucide-react";
import type { Bet } from "@prisma/client";

export function StreakChart({ bets }: { bets: Bet[] }) {
  const settled = bets
    .filter((b) => b.status === "won" || b.status === "lost")
    .sort((a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime());

  if (settled.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Flame className="h-4 w-4 text-orange-500" /> Серии побед / поражений
          </CardTitle>
        </CardHeader>
        <CardContent className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
          Нет завершённых ставок
        </CardContent>
      </Card>
    );
  }

  const streaks: { type: string; length: number }[] = [];
  let current = settled[0].status;
  let count = 1;
  for (let i = 1; i < settled.length; i++) {
    if (settled[i].status === current) { count++; }
    else { streaks.push({ type: current, length: count }); current = settled[i].status; count = 1; }
  }
  streaks.push({ type: current, length: count });

  const data = streaks.map((s, i) => ({
    name: `#${i + 1}`,
    value: s.type === "won" ? s.length : -s.length,
    fill: s.type === "won" ? "var(--chart-2)" : "var(--chart-5)",
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Flame className="h-4 w-4 text-orange-500" /> Серии побед / поражений
        </CardTitle>
        <CardDescription>Зелёные — победы, красные — поражения</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={{ value: { label: "Серия" } }} className="h-[200px] w-full">
          <ResponsiveContainer>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {data.map((d, i) => <Cell key={i} fill={d.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
