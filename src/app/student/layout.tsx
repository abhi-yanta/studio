'use client';

import Link from 'next/link';
import { Icons } from '@/components/icons';
import { UserNav } from '@/components/dashboard/user-nav';
import { useUser } from '@/firebase';
import { FirebaseClientProvider } from '@/firebase/client-provider';

function StudentLayoutContent({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();

  // Avatar fallback is the first letter of the email if name is not available
  const name = user?.displayName || user?.email || 'Student';
  const email = user?.email || '';
  const avatarUrl = user?.photoURL || `https://avatar.vercel.sh/${email}`;
  const avatarFallback = name.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen flex flex-col bg-secondary/20">
      <header className="sticky top-0 z-40 w-full border-b bg-card">
        <div className="container flex h-16 items-center space-x-4 sm:justify-between sm:space-x-0">
          <div className="flex gap-6 md:gap-10">
            <Link href="/" className="flex items-center space-x-2">
              <Icons.logo className="h-8 w-8 text-primary" />
              <span className="inline-block font-bold text-lg font-headline">
                QwickAttend
              </span>
            </Link>
          </div>
          <div className="flex flex-1 items-center justify-end space-x-4">
            {user && (
              <UserNav
                userType="student"
                name={name}
                email={email}
                avatarUrl={avatarUrl}
                avatarFallback={avatarFallback}
              />
            )}
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <FirebaseClientProvider>
      <StudentLayoutContent>{children}</StudentLayoutContent>
    </FirebaseClientProvider>
  );
}
