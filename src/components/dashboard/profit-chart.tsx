"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";
import { format } from "date-fns";
import { TrendingUp } from "lucide-react";
import type { Bet } from "@prisma/client";

export function ProfitChart({ bets }: { bets: Bet[] }) {
  const settled = bets
    .filter((b) => b.status !== "pending")
    .sort((a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime());

  let cumulative = 0;
  const dataMap = new Map<string, number>();
  for (const bet of settled) {
    const day = format(new Date(bet.matchDate), "dd.MM");
    const profit = (bet.payout || 0) - bet.stake;
    cumulative += profit;
    dataMap.set(day, Math.round(cumulative * 100) / 100);
  }
  const data = Array.from(dataMap, ([date, profit]) => ({ date, profit }));

  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-500" /> Динамика профита
          </CardTitle>
        </CardHeader>
        <CardContent className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
          Нет завершённых ставок
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-emerald-500" /> Динамика профита
        </CardTitle>
        <CardDescription>Кумулятивный профит по дням</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={{ profit: { label: "Профит", color: "var(--chart-1)" } }} className="h-[250px] w-full">
          <ResponsiveContainer>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line type="monotone" dataKey="profit" stroke="var(--color-profit)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
