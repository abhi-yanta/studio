
'use client';

import { AuthForm } from '@/components/auth/auth-form';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { setDocumentNonBlocking, useFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

function StudentLoginContent() {
  const { user, isUserLoading, firestore } = useFirebase();
  const router = useRouter();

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
      <AuthForm
        userType="Student"
        onAuthSuccess={handleAuthSuccess}
      />
  );
}


export default function StudentLoginPage() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      {isClient ? (
        <FirebaseClientProvider>
            <StudentLoginContent />
        </FirebaseClientProvider>
      ) : (
        <div className="flex flex-col items-center justify-center gap-4">
          <Loader2 className="h-16 w-16 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading Login...</p>
        </div>
      )}
    </div>
  );
}
