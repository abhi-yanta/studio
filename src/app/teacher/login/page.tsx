
'use client';

import { AuthForm } from '@/components/auth/auth-form';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { setDocumentNonBlocking, useUser, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';


function TeacherLoginContent() {
    const router = useRouter();
    const firestore = useFirestore();

    const handleAuthSuccess = async (user, mode, formData) => {
        if (mode === 'signup' && firestore) {
          const teacherData = {
            id: user.uid,
            firstName: formData.firstName,
            lastName: formData.lastName,
            email: user.email,
            teacherId: formData.teacherId,
          };
          const teacherRef = doc(firestore, 'teachers', user.uid);
          setDocumentNonBlocking(teacherRef, teacherData, { merge: true });
        }
        router.push('/teacher');
    };

    return (
        <AuthForm
            userType="Teacher"
            onAuthSuccess={handleAuthSuccess}
        />
    )
}

export default function TeacherLoginPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/teacher');
    }
  }, [user, isUserLoading, router]);

  if (!isClient || isUserLoading || user) {
     return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
            <div className="flex flex-col items-center justify-center gap-4">
                <Loader2 className="h-16 w-16 animate-spin text-primary" />
                <p className="text-muted-foreground">Loading Login...</p>
            </div>
        </div>
      );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <TeacherLoginContent />
    </div>
  );
}
