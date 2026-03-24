import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AutoSettle } from "@/components/auto-settle";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <SidebarProvider>
      <AppSidebar user={session.user!} />
      <SidebarInset>
        <AppHeader user={session.user!} />
        <main className="flex-1 p-4 md:p-6">
          <AutoSettle />
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
