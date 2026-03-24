import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { BetForm } from "@/components/bets/bet-form";

export default async function EditBetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) notFound();

  const bet = await db.bet.findFirst({ where: { id, userId: session.user.id } });
  if (!bet) notFound();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Редактировать ставку</h1>
        <p className="text-sm text-muted-foreground">Измените данные ставки</p>
      </div>
      <BetForm editBet={bet} />
    </div>
  );
}
