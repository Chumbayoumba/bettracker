"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

export function SettleButton() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSettle() {
    setLoading(true);
    try {
      const res = await fetch("/api/settle", { method: "POST" });
      const data = await res.json();
      if (data.settled > 0) {
        toast.success(`Рассчитано: ${data.settled} ${data.settled === 1 ? "ставка" : data.settled < 5 ? "ставки" : "ставок"}`);
        router.refresh();
      } else {
        toast.info("Нет ставок для расчёта");
      }
    } catch {
      toast.error("Ошибка при расчёте");
    }
    setLoading(false);
  }

  return (
    <Button variant="outline" size="sm" onClick={handleSettle} disabled={loading}>
      <RefreshCw className={`h-4 w-4 mr-1.5 ${loading ? "animate-spin" : ""}`} />
      Рассчитать ставки
    </Button>
  );
}
