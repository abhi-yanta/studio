import Link from "next/link";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarInset,
} from "@/components/ui/sidebar";
import { Icons } from "@/components/icons";
import { UserNav } from "@/components/dashboard/user-nav";
import { BookOpen, BarChart3, LayoutDashboard, UsersRound, Settings } from "lucide-react";
import { MOCK_TEACHER } from "@/lib/data";

const navItems = [
  { href: "/teacher", icon: LayoutDashboard, label: "Dashboard" },
  { href: "#", icon: BookOpen, label: "Classes" },
  { href: "#", icon: UsersRound, label: "Students" },
  { href: "#", icon: BarChart3, label: "Reports" },
  { href: "#", icon: Settings, label: "Settings" },
];

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen">
        <Sidebar>
          <SidebarHeader>
            <Link href="/" className="flex items-center gap-2">
              <Icons.logo className="w-8 h-8 text-primary" />
              <span className="text-lg font-semibold tracking-tight font-headline">
                QwickAttend
              </span>
            </Link>
          </SidebarHeader>
          <SidebarContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <SidebarMenuButton href={item.href} tooltip={item.label} isActive={item.label === "Dashboard"}>
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
          <SidebarFooter>
            <UserNav 
              name={MOCK_TEACHER.name} 
              email={MOCK_TEACHER.email} 
              avatarUrl={MOCK_TEACHER.avatarUrl}
            />
          </SidebarFooter>
        </Sidebar>
        <SidebarInset>
          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
