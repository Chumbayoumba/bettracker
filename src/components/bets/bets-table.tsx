"use client";

import { useState, useMemo, useRef, useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { toast } from "sonner";
import Image from "next/image";
import {
  useReactTable, getCoreRowModel, getSortedRowModel, getPaginationRowModel,
  flexRender, type ColumnDef, type SortingState,
} from "@tanstack/react-table";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { MoreHorizontal, ArrowUpDown, Pencil, Trash2, PlusCircle, Search, Clock, Radio, X } from "lucide-react";
import { deleteBet } from "@/actions/bets";
import type { Bet } from "@prisma/client";

const statusConfig: Record<string, { label: string; class: string }> = {
  won: { label: "Выигрыш", class: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" },
  lost: { label: "Проигрыш", class: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20" },
  pending: { label: "Ожидание", class: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20" },
  void: { label: "Возврат", class: "bg-gray-500/10 text-gray-500 border-gray-500/20" },
};

const sportIcons: Record<string, string> = {
  football: "⚽", basketball: "🏀", hockey: "🏒", tennis: "🎾", mma: "🥊", baseball: "⚾",
};

const betTypeRu: Record<string, string> = {
  winner: "Победитель", total: "Тотал", handicap: "Фора", btts: "ОЗ",
};

function MatchStatus({ matchDate }: { matchDate: Date }) {
  const now = Date.now();
  const mt = matchDate.getTime();
  const diff = mt - now;

  // Match likely in progress (started less than 3h ago)
  if (diff < 0 && diff > -3 * 3600000) return (
    <div className="flex items-center gap-1 text-red-500">
      <Radio className="h-3 w-3 animate-pulse" />
      <span className="text-[10px] font-bold">LIVE</span>
    </div>
  );

  // Upcoming
  if (diff > 0 && diff < 24 * 3600000) {
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return (
      <div className="flex items-center gap-1 text-amber-500">
        <Clock className="h-3 w-3" />
        <span className="text-[10px]">{h > 0 ? `${h}ч ${m}м` : `${m}м`}</span>
      </div>
    );
  }

  return null;
}

export function BetsTable({ bets, searchQuery = "" }: { bets: Bet[]; searchQuery?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [query, setQuery] = useState(searchQuery);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);

  // Client-side search filter
  const filteredBets = useMemo(() => {
    if (!query.trim()) return bets;
    const q = query.toLowerCase();
    return bets.filter(b =>
      b.homeTeam.toLowerCase().includes(q) ||
      b.awayTeam.toLowerCase().includes(q) ||
      b.competition.toLowerCase().includes(q) ||
      b.sport.toLowerCase().includes(q) ||
      (b.betDetail || "").toLowerCase().includes(q)
    );
  }, [bets, query]);

  const handleSearch = useCallback((value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set("q", value); else params.delete("q");
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }, 300);
  }, [searchParams, pathname, router]);

  const columns: ColumnDef<Bet>[] = [
    {
      accessorKey: "matchDate",
      header: ({ column }) => (
        <Button variant="ghost" size="sm" className="text-xs" onClick={() => column.toggleSorting()}>
          Дата <ArrowUpDown className="ml-1 h-3 w-3" />
        </Button>
      ),
      cell: ({ row }) => (
        <div>
          <span className="text-xs text-muted-foreground">
            {format(new Date(row.original.matchDate), "dd MMM yyyy", { locale: ru })}
          </span>
          <MatchStatus matchDate={new Date(row.original.matchDate)} />
        </div>
      ),
    },
    {
      id: "match",
      header: "Матч",
      cell: ({ row }) => (
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-sm">{sportIcons[row.original.sport] || "🎯"}</span>
            <p className="font-medium text-sm">{row.original.homeTeam} — {row.original.awayTeam}</p>
          </div>
          <p className="text-[10px] text-muted-foreground ml-6">{row.original.competition}</p>
          {row.original.betDetail && (
            <Badge variant="outline" className="text-[9px] ml-6 mt-0.5">{row.original.betDetail}</Badge>
          )}
        </div>
      ),
    },
    {
      accessorKey: "odds",
      header: ({ column }) => (
        <Button variant="ghost" size="sm" className="text-xs" onClick={() => column.toggleSorting()}>
          Кэф <ArrowUpDown className="ml-1 h-3 w-3" />
        </Button>
      ),
      cell: ({ row }) => <span className="font-mono text-sm font-semibold">{row.original.odds.toFixed(2)}</span>,
    },
    {
      accessorKey: "stake",
      header: ({ column }) => (
        <Button variant="ghost" size="sm" className="text-xs" onClick={() => column.toggleSorting()}>
          Сумма <ArrowUpDown className="ml-1 h-3 w-3" />
        </Button>
      ),
      cell: ({ row }) => <span className="font-mono text-sm">${row.original.stake.toFixed(2)}</span>,
    },
    {
      accessorKey: "status",
      header: "Статус",
      cell: ({ row }) => {
        const cfg = statusConfig[row.original.status];
        return <Badge variant="outline" className={`text-[10px] ${cfg?.class}`}>{cfg?.label || row.original.status}</Badge>;
      },
    },
    {
      id: "payout",
      header: "Выплата",
      cell: ({ row }) => {
        const p = row.original.payout;
        if (p === null) return <span className="text-xs text-muted-foreground">—</span>;
        const profit = p - row.original.stake;
        return (
          <div>
            <span className={`font-mono text-sm ${profit > 0 ? "text-emerald-500" : profit < 0 ? "text-red-500" : ""}`}>
              ${p.toFixed(2)}
            </span>
            {profit !== 0 && (
              <p className={`text-[10px] font-mono ${profit > 0 ? "text-emerald-500" : "text-red-500"}`}>
                {profit > 0 ? "+" : ""}{profit.toFixed(2)}
              </p>
            )}
          </div>
        );
      },
    },
    {
      id: "actions",
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => router.push(`/bets/${row.original.id}/edit`)}>
              <Pencil className="mr-2 h-3.5 w-3.5" /> Редактировать
            </DropdownMenuItem>
            <DropdownMenuItem className="text-destructive" onClick={() => setDeleteId(row.original.id)}>
              <Trash2 className="mr-2 h-3.5 w-3.5" /> Удалить
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const table = useReactTable({
    data: filteredBets, columns, state: { sorting }, onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(), initialState: { pagination: { pageSize: 20 } },
  });

  async function handleDelete() {
    if (!deleteId) return;
    const result = await deleteBet(deleteId);
    if (result?.error) toast.error(result.error);
    else toast.success("Ставка удалена");
    setDeleteId(null);
    router.refresh();
  }

  if (bets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted mb-4">
          <PlusCircle className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="font-semibold mb-1">Ставок пока нет</h3>
        <p className="text-sm text-muted-foreground mb-4">Добавьте первую ставку для начала отслеживания</p>
        <Button onClick={() => router.push("/bets/new")}>
          <PlusCircle className="h-4 w-4 mr-1.5" /> Добавить ставку
        </Button>
      </div>
    );
  }

  return (
    <>
      {/* Search bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Поиск по командам, лигам, спорту..."
          value={query}
          onChange={e => handleSearch(e.target.value)}
          className="pl-9 pr-20 h-9"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
          {query && (
            <>
              <span className="text-[10px] text-muted-foreground">{filteredBets.length} из {bets.length}</span>
              <button onClick={() => handleSearch("")} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="rounded-lg border hidden md:block">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id}>
                {hg.headers.map((h) => (
                  <TableHead key={h.id} className="text-xs">
                    {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="text-center py-8 text-sm text-muted-foreground">
                  Ничего не найдено по запросу &quot;{query}&quot;
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} className="hover:bg-accent/50">
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="py-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile card view */}
      <div className="md:hidden space-y-3">
        {table.getRowModel().rows.length === 0 ? (
          <p className="text-center py-8 text-sm text-muted-foreground">Ничего не найдено по запросу &quot;{query}&quot;</p>
        ) : (
          table.getRowModel().rows.map((row) => {
            const bet = row.original;
            const cfg = statusConfig[bet.status];
            const profit = bet.payout !== null ? bet.payout - bet.stake : null;
            return (
              <div key={row.id} className="rounded-lg border p-3 space-y-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base">{sportIcons[bet.sport] || "🎯"}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{bet.homeTeam} — {bet.awayTeam}</p>
                      <p className="text-[10px] text-muted-foreground">{bet.competition}</p>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => router.push(`/bets/${bet.id}/edit`)}>
                        <Pencil className="mr-2 h-3.5 w-3.5" /> Редактировать
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive" onClick={() => setDeleteId(bet.id)}>
                        <Trash2 className="mr-2 h-3.5 w-3.5" /> Удалить
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{format(new Date(bet.matchDate), "dd MMM yyyy", { locale: ru })}</span>
                  <MatchStatus matchDate={new Date(bet.matchDate)} />
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span>Кэф: <span className="font-mono font-semibold">{bet.odds.toFixed(2)}</span></span>
                  <span>Сумма: <span className="font-mono">${bet.stake.toFixed(2)}</span></span>
                  {bet.betDetail && <Badge variant="outline" className="text-[9px]">{bet.betDetail}</Badge>}
                </div>
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className={`text-[10px] ${cfg?.class}`}>{cfg?.label || bet.status}</Badge>
                  {profit !== null && (
                    <span className={`text-xs font-mono font-semibold ${profit > 0 ? "text-emerald-500" : profit < 0 ? "text-red-500" : ""}`}>
                      {profit > 0 ? "+" : ""}{profit.toFixed(2)}$
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="flex items-center justify-between pt-4">
        <p className="text-xs text-muted-foreground">
          Всего: {filteredBets.length} {filteredBets.length === 1 ? "ставка" : filteredBets.length < 5 ? "ставки" : "ставок"}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="text-xs" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
            Назад
          </Button>
          <Button variant="outline" size="sm" className="text-xs" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            Далее
          </Button>
        </div>
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить ставку?</AlertDialogTitle>
            <AlertDialogDescription>Это действие нельзя отменить.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">Удалить</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
