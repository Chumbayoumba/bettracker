"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { PieChartIcon } from "lucide-react";
import type { Bet } from "@prisma/client";

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const SPORT_RU: Record<string, string> = {
  football: "Футбол", basketball: "Баскетбол", tennis: "Теннис", hockey: "Хоккей", other: "Другое",
};

export function SportDistribution({ bets }: { bets: Bet[] }) {
  const sportMap = new Map<string, number>();
  for (const bet of bets) sportMap.set(bet.sport, (sportMap.get(bet.sport) || 0) + 1);
  const data = Array.from(sportMap, ([name, value]) => ({ name: SPORT_RU[name] || name, value }));

  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <PieChartIcon className="h-4 w-4 text-violet-500" /> По видам спорта
          </CardTitle>
        </CardHeader>
        <CardContent className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
          Нет ставок
        </CardContent>
      </Card>
    );
  }

  const config = Object.fromEntries(data.map((d, i) => [d.name, { label: d.name, color: COLORS[i % COLORS.length] }]));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <PieChartIcon className="h-4 w-4 text-violet-500" /> По видам спорта
        </CardTitle>
        <CardDescription>Распределение ставок</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="h-[250px] w-full">
          <ResponsiveContainer>
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent />} />
              <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={40} label={({ name, value }) => `${name}: ${value}`}>
                {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
