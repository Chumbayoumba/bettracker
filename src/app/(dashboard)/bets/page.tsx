import { getBets, getStats } from "@/actions/bets";
import { BetsTable } from "@/components/bets/bets-table";
import { BetFiltersBar } from "@/components/bets/bet-filters";
import { SettleButton } from "@/components/bets/settle-button";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { PlusCircle } from "lucide-react";
import type { BetFilters } from "@/types";

export default async function BetsPage({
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

  const hasFilters = Object.values(filters).some(Boolean);
  const [bets, stats] = await Promise.all([getBets(filters), getStats(filters)]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Мои ставки</h1>
          <p className="text-sm text-muted-foreground">Управление и анализ ваших ставок</p>
        </div>
        <Link href="/bets/new">
          <Button size="sm">
            <PlusCircle className="h-4 w-4 mr-1.5" /> Новая ставка
          </Button>
        </Link>
      </div>
      <div className="flex items-center gap-3 flex-wrap">
        <SettleButton />
      </div>
      <BetFiltersBar />
      {hasFilters && <StatsCards stats={stats} />}
      <BetsTable bets={bets} searchQuery={params.q || ""} />
    </div>
  );
}
