import { BetForm } from "@/components/bets/bet-form";
import { getBets } from "@/actions/bets";

export default async function NewBetPage() {
  const bets = await getBets();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Новая ставка</h1>
        <p className="text-sm text-muted-foreground">Выберите матч из списка или введите данные вручную</p>
      </div>
      <BetForm userBets={bets} />
    </div>
  );
}
