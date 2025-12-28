
import Link from 'next/link';
import { ArrowRight, User, UserCog } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icons } from '@/components/icons';

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="flex flex-col items-center text-center mb-12">
        <Icons.logo className="h-20 w-20 mb-4 text-primary" />
        <h1 className="text-5xl font-bold tracking-tighter text-foreground font-headline">
          Welcome to QwickAttend
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">
          The smart, simple, and secure way to manage attendance. Choose your role to get started.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl w-full">
        <Card className="hover:shadow-xl transition-shadow duration-300 transform hover:-translate-y-1">
          <CardHeader className="items-center text-center">
            <div className="p-4 bg-primary/10 rounded-full mb-4">
              <UserCog className="h-10 w-10 text-primary" />
            </div>
            <CardTitle className="text-2xl font-headline">Teacher Portal</CardTitle>
            <CardDescription>
              Manage classes, start sessions, and track attendance in real-time.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button asChild size="lg" className="w-full">
              <Link href="/teacher">
                Go to Teacher Login / Dashboard <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-xl transition-shadow duration-300 transform hover:-translate-y-1">
          <CardHeader className="items-center text-center">
            <div className="p-4 bg-primary/10 rounded-full mb-4">
              <User className="h-10 w-10 text-primary" />
            </div>
            <CardTitle className="text-2xl font-headline">Student Portal</CardTitle>
            <CardDescription>
              Scan QR codes to mark your attendance and view your history.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button asChild size="lg" className="w-full">
              <Link href="/student">
                Go to Student Login / Dashboard <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
       <footer className="mt-16 text-center text-muted-foreground text-sm">
          <p>&copy; {new Date().getFullYear()} QwickAttend. All rights reserved.</p>
        </footer>
    </div>
  );
}
