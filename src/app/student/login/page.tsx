'use client';

import { AuthForm } from '@/components/auth/auth-form';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { setDocumentNonBlocking, useAuth, useUser } from '@/firebase';
import { doc, getFirestore } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function StudentLoginPage() {
  const { user, isUserLoading, firestore } = useUser();
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/student');
    }
  }, [user, isUserLoading, router]);

  const handleAuthSuccess = async (user, mode, formData) => {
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
    router.push('/student');
  };

  return (
    <FirebaseClientProvider>
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <AuthForm
          userType="Student"
          onAuthSuccess={handleAuthSuccess}
        />
      </div>
    </FirebaseClientProvider>
  );
}
