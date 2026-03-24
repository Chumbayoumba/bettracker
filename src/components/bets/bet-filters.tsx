"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";
import { useCallback } from "react";

const SPORTS = [
  { value: "football", label: "Футбол" },
  { value: "basketball", label: "Баскетбол" },
  { value: "tennis", label: "Теннис" },
  { value: "hockey", label: "Хоккей" },
  { value: "mma", label: "MMA/Бокс" },
  { value: "baseball", label: "Бейсбол" },
  { value: "other", label: "Другое" },
];
const BET_TYPES = [
  { value: "winner", label: "Победитель" },
  { value: "total", label: "Тотал" },
  { value: "handicap", label: "Фора" },
  { value: "btts", label: "Обе забьют" },
];
const STATUSES = [
  { value: "pending", label: "Ожидание" },
  { value: "won", label: "Выигрыш" },
  { value: "lost", label: "Проигрыш" },
  { value: "void", label: "Возврат" },
];

function getPresetDates(preset: string): { from: string; to: string } | null {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const to = fmt(now);
  if (preset === "today") return { from: to, to };
  if (preset === "week") {
    const d = new Date(now); d.setDate(d.getDate() - 7);
    return { from: fmt(d), to };
  }
  if (preset === "month") {
    const d = new Date(now); d.setMonth(d.getMonth() - 1);
    return { from: fmt(d), to };
  }
  return null;
}

export function BetFiltersBar({ basePath = "/bets" }: { basePath?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const get = (key: string): string => searchParams.get(key) ?? "all";

  const update = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== "all") params.set(key, value);
      else params.delete(key);
      router.push(`${basePath}?${params.toString()}`);
    },
    [router, searchParams, basePath]
  );

  const applyPreset = useCallback((preset: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (preset === "all") {
      params.delete("dateFrom"); params.delete("dateTo");
    } else {
      const dates = getPresetDates(preset);
      if (dates) { params.set("dateFrom", dates.from); params.set("dateTo", dates.to); }
    }
    router.push(`${basePath}?${params.toString()}`);
  }, [router, searchParams, basePath]);

  const hasFilters = Array.from(searchParams.entries()).some(([k]) => ["sport","betType","status","dateFrom","dateTo"].includes(k));

  // Detect active preset
  const df = searchParams.get("dateFrom") || "";
  const dt = searchParams.get("dateTo") || "";
  const today = new Date().toISOString().slice(0, 10);
  let activePreset = "custom";
  if (!df && !dt) activePreset = "all";
  else if (df === today && dt === today) activePreset = "today";
  else {
    const w = new Date(); w.setDate(w.getDate() - 7);
    if (df === w.toISOString().slice(0, 10) && dt === today) activePreset = "week";
    else {
      const m = new Date(); m.setMonth(m.getMonth() - 1);
      if (df === m.toISOString().slice(0, 10) && dt === today) activePreset = "month";
    }
  }

  const presets = [
    { key: "all", label: "Всё время" },
    { key: "today", label: "Сегодня" },
    { key: "week", label: "Неделя" },
    { key: "month", label: "Месяц" },
  ];

  return (
    <div className="space-y-3">
      {/* Period presets */}
      <div className="flex flex-wrap gap-1.5">
        {presets.map(p => (
          <button key={p.key} onClick={() => applyPreset(p.key)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors
              ${activePreset === p.key ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-accent text-muted-foreground"}`}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 items-end">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Спорт</label>
          <Select value={get("sport")} onValueChange={(v) => update("sport", v)}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все виды</SelectItem>
              {SPORTS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Тип ставки</label>
          <Select value={get("betType")} onValueChange={(v) => update("betType", v)}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все типы</SelectItem>
              {BET_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Статус</label>
          <Select value={get("status")} onValueChange={(v) => update("status", v)}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все</SelectItem>
              {STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">С даты</label>
          <Input type="date" className="w-[150px]" value={searchParams.get("dateFrom") ?? ""} onChange={(e) => update("dateFrom", e.target.value)} />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">По дату</label>
          <Input type="date" className="w-[150px]" value={searchParams.get("dateTo") ?? ""} onChange={(e) => update("dateTo", e.target.value)} />
        </div>
        {hasFilters && (
          <Button variant="outline" size="sm" onClick={() => router.push(basePath)}>
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Сбросить
          </Button>
        )}
      </div>
    </div>
  );
}
