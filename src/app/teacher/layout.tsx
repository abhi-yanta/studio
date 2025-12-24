'use client';

import Link from 'next/link';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { Icons } from '@/components/icons';
import { UserNav } from '@/components/dashboard/user-nav';
import {
  BookOpen,
  BarChart3,
  LayoutDashboard,
  UsersRound,
  Settings,
  LogOut,
} from 'lucide-react';
import { useUser } from '@/firebase';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/teacher', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/teacher/classes', icon: BookOpen, label: 'Classes' },
  { href: '/teacher/students', icon: UsersRound, label: 'Students' },
  { href: '/teacher/reports', icon: BarChart3, label: 'Reports' },
  { href: '/teacher/settings', icon: Settings, label: 'Settings' },
];

function TeacherLayoutContent({ children }: { children: React.ReactNode }) {
  const { user, auth } = useUser();
  const pathname = usePathname();

  const handleLogout = () => {
    if (auth) {
      auth.signOut();
    }
  };

  // Avatar fallback is the first letter of the email if name is not available
  const name = user?.displayName || user?.email || 'Teacher';
  const email = user?.email || '';
  const avatarUrl = user?.photoURL || `https://avatar.vercel.sh/${email}`;
  const avatarFallback = name.charAt(0).toUpperCase();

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
                  <SidebarMenuButton
                    href={item.href}
                    tooltip={item.label}
                    isActive={pathname === item.href}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
          <SidebarFooter>
            {user ? (
              <UserNav
                userType='teacher'
                name={name}
                email={email}
                avatarUrl={avatarUrl}
                avatarFallback={avatarFallback}
              />
            ) : (
               <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton href="/teacher/login">
                    <LogOut />
                    <span>Logout</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            )}
          </SidebarFooter>
        </Sidebar>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 bg-secondary/20">{children}</main>
      </div>
    </SidebarProvider>
  );
}

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <FirebaseClientProvider>
      <TeacherLayoutContent>{children}</TeacherLayoutContent>
    </FirebaseClientProvider>
  );
}
