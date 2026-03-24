"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, List, PlusCircle, TrendingUp } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
} from "@/components/ui/sidebar";

const NAV = [
  { href: "/dashboard", label: "Дашборд", icon: LayoutDashboard },
  { href: "/bets", label: "Мои ставки", icon: List },
  { href: "/bets/new", label: "Новая ставка", icon: PlusCircle },
];

export function AppSidebar({ user }: { user: { name?: string | null } }) {
  const pathname = usePathname();

  return (
    <Sidebar>
      <SidebarHeader className="p-5 border-b">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight">Bet Tracker</p>
            <p className="text-[10px] text-muted-foreground">Аналитика ставок</p>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent className="pt-2">
        <SidebarGroup>
          <SidebarGroupLabel>Навигация</SidebarGroupLabel>
          <SidebarMenu>
            {NAV.map((item) => (
              <SidebarMenuItem key={item.href}>
                <Link href={item.href}>
                  <SidebarMenuButton isActive={pathname === item.href}>
                    <item.icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t p-4">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-bold">
            {user.name?.charAt(0)?.toUpperCase() || "?"}
          </div>
          <p className="text-xs text-muted-foreground truncate">{user.name}</p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
