"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { betSchema } from "@/lib/validators";
import type { BetFilters } from "@/types";

function calcPayout(status: string, odds: number, stake: number): number | null {
  if (status === "won") return stake * odds;
  if (status === "lost") return 0;
  if (status === "void") return stake;
  return null;
}

export async function createBet(data: Record<string, unknown>) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized" };

  const parsed = betSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.message };

  const { matchDate, matchId, ...rest } = parsed.data;
  try {
    await db.bet.create({
      data: {
        ...rest,
        matchId: matchId || null,
        matchDate: new Date(matchDate),
        payout: calcPayout(rest.status, rest.odds, rest.stake),
        userId: session.user.id,
      },
    });
  } catch {
    return { error: "Ошибка создания ставки. Попробуйте перелогиниться." };
  }

  revalidatePath("/bets");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateBet(id: string, data: Record<string, unknown>) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized" };

  const bet = await db.bet.findFirst({ where: { id, userId: session.user.id } });
  if (!bet) return { error: "Bet not found" };

  const parsed = betSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.message };

  const { matchDate, matchId, ...rest } = parsed.data;
  await db.bet.update({
    where: { id },
    data: {
      ...rest,
      matchId: matchId || null,
      matchDate: new Date(matchDate),
      payout: calcPayout(rest.status, rest.odds, rest.stake),
    },
  });

  revalidatePath("/bets");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteBet(id: string) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized" };

  await db.bet.deleteMany({ where: { id, userId: session.user.id } });

  revalidatePath("/bets");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function getBets(filters?: BetFilters) {
  const session = await auth();
  if (!session?.user?.id) return [];

  const where: Record<string, unknown> = { userId: session.user.id };
  if (filters?.sport) where.sport = filters.sport;
  if (filters?.betType) where.betType = filters.betType;
  if (filters?.status) where.status = filters.status;
  if (filters?.dateFrom || filters?.dateTo) {
    where.matchDate = {
      ...(filters.dateFrom ? { gte: new Date(filters.dateFrom) } : {}),
      ...(filters.dateTo ? { lte: new Date(filters.dateTo) } : {}),
    };
  }

  return db.bet.findMany({ where, orderBy: { createdAt: "desc" } });
}

export async function getStats(filters?: BetFilters) {
  const session = await auth();
  if (!session?.user?.id)
    return { totalBets: 0, totalStaked: 0, totalProfit: 0, roi: 0, winRate: 0, avgOdds: 0, pendingBets: 0, wonBets: 0, lostBets: 0, pendingStaked: 0 };

  const bets = await getBets(filters);
  const settled = bets.filter((b) => b.status !== "pending");
  const won = bets.filter((b) => b.status === "won");
  const lost = bets.filter((b) => b.status === "lost");
  const totalStaked = settled.reduce((s, b) => s + b.stake, 0);
  const totalReturns = settled.reduce((s, b) => s + (b.payout || 0), 0);
  const totalProfit = totalReturns - totalStaked;

  const pending = bets.filter((b) => b.status === "pending");

  return {
    totalBets: bets.length,
    totalStaked: Math.round(totalStaked * 100) / 100,
    totalProfit: Math.round(totalProfit * 100) / 100,
    roi: totalStaked > 0 ? Math.round((totalProfit / totalStaked) * 10000) / 100 : 0,
    winRate: settled.length > 0 ? Math.round((won.length / settled.length) * 10000) / 100 : 0,
    avgOdds: bets.length > 0 ? Math.round((bets.reduce((s, b) => s + b.odds, 0) / bets.length) * 100) / 100 : 0,
    pendingBets: pending.length,
    pendingStaked: Math.round(pending.reduce((s, b) => s + b.stake, 0) * 100) / 100,
    wonBets: won.length,
    lostBets: lost.length,
  };
}
