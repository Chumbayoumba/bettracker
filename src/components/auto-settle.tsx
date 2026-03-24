"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export function AutoSettle() {
  const ran = useRef(false);
  const router = useRouter();

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    fetch("/api/settle", { method: "POST" })
      .then(r => r.json())
      .then(data => {
        if (data.settled > 0) {
          toast.success(`Рассчитано ${data.settled} ${data.settled === 1 ? "ставка" : data.settled < 5 ? "ставки" : "ставок"}`);
          router.refresh();
        }
      })
      .catch(() => {});
  }, [router]);

  return null;
}
