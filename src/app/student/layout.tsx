import Link from "next/link";
import { Icons } from "@/components/icons";
import { UserNav } from "@/components/dashboard/user-nav";
import { MOCK_CURRENT_STUDENT } from "@/lib/data";

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-40 w-full border-b bg-card">
        <div className="container flex h-16 items-center space-x-4 sm:justify-between sm:space-x-0">
          <div className="flex gap-6 md:gap-10">
            <Link href="/" className="flex items-center space-x-2">
              <Icons.logo className="h-8 w-8 text-primary" />
              <span className="inline-block font-bold text-lg font-headline">QwickAttend</span>
            </Link>
          </div>
          <div className="flex flex-1 items-center justify-end space-x-4">
            <UserNav
              name={MOCK_CURRENT_STUDENT.name}
              email={MOCK_CURRENT_STUDENT.email}
              avatarUrl={MOCK_CURRENT_STUDENT.avatarUrl}
            />
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
