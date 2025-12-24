
'use client';

import { AuthForm } from '@/components/auth/auth-form';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { setDocumentNonBlocking, useUser } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

export default function StudentLoginPage() {
  const { user, isUserLoading, firestore } = useUser();
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/student');
    }
  }, [user, isUserLoading, router]);

  const handleAuthSuccess = (user, mode, formData) => {
    if (mode === 'signup' && firestore) {
      const studentData = {
        id: user.uid,
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: user.email,
        studentId: formData.studentId,
      };
      const studentRef = doc(firestore, 'students', user.uid);
      setDocumentNonBlocking(studentRef, studentData, { merge: true });
    }
    // No need to await, optimistic update will redirect immediately
    router.push('/student');
  };

  if (isUserLoading || user) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
            <div className="flex flex-col items-center justify-center gap-4">
                <Loader2 className="h-16 w-16 animate-spin text-primary" />
                <p className="text-muted-foreground">Loading...</p>
            </div>
        </div>
    );
  }

  return (
    <FirebaseClientProvider>
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        {isClient ? (
          <AuthForm
            userType="Student"
            onAuthSuccess={handleAuthSuccess}
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-4">
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
            <p className="text-muted-foreground">Loading Login...</p>
          </div>
        )}
      </div>
    </FirebaseClientProvider>
  );
}
