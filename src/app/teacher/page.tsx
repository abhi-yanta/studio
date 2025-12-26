
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { type Class, type Session, type AttendanceRecord } from '@/lib/data';
import { BookOpen, UsersRound, QrCode, Percent, ArrowRight, CheckCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser, useCollection, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking, useFirestore } from '@/firebase';
import { useRouter } from 'next/navigation';
import { collection, query, where, doc } from 'firebase/firestore';

export default function TeacherDashboardPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const firestore = useFirestore();
  
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/teacher/login');
    }
  }, [user, isUserLoading, router]);

  const teacherId = useMemo(() => user?.uid, [user]);
  const teacherName = useMemo(() => user?.displayName || user?.email, [user]);

  const teacherClassesQuery = useMemoFirebase(() => {
    if (!teacherId || !firestore) return null;
    return query(collection(firestore, 'classes'), where('teacherId', '==', teacherId));
  }, [teacherId, firestore]);
  const { data: teacherClasses, isLoading: isLoadingClasses } = useCollection<Class>(teacherClassesQuery);

  const activeSessionQuery = useMemoFirebase(() => {
      if (!teacherId || !firestore) return null;
      // This assumes a teacher can only have one active session at a time, which is enforced by the UI logic.
      // For more robust enforcement, a Firestore transaction or cloud function would be needed.
      const teacherClassIds = teacherClasses?.map(c => c.id) || [];
      if (teacherClassIds.length === 0) return null;

      return query(
          collection(firestore, 'sessions'), 
          where('classId', 'in', teacherClassIds), 
          where('active', '==', true)
      );
  }, [teacherId, firestore, teacherClasses]);

  const {data: activeSessions} = useCollection<Session>(activeSessionQuery);
  
  useEffect(() => {
      if(activeSessions && activeSessions.length > 0) {
        const session = activeSessions[0];
        setActiveSession(session);
        setSelectedClass(session.classId); // Sync selected class with active session
        const sessionData = JSON.stringify({ classId: session.classId, sessionId: session.id });
        setQrCodeUrl(`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(sessionData)}&qzone=1`);
      } else {
        setActiveSession(null);
        setQrCodeUrl('');
      }
  }, [activeSessions]);


  const activeSessionAttendanceQuery = useMemoFirebase(() => {
    if (!activeSession || !firestore) return null;
    return query(collection(firestore, 'attendance'), where('sessionId', '==', activeSession.id));
  }, [activeSession, firestore]);

  const { data: presentStudents, isLoading: isLoadingAttendance } = useCollection<AttendanceRecord>(activeSessionAttendanceQuery);

  const totalStudentsInClass = useMemo(() => {
    if (!activeSession || !teacherClasses) return 0;
    return teacherClasses.find(c => c.id === activeSession.classId)?.studentIds.length || 0;
  }, [activeSession, teacherClasses]);

  const startSession = async () => {
    if (!selectedClass || !firestore || !teacherId) {
      toast({
        title: "No class selected",
        description: "Please select a class to start a session.",
        variant: "destructive",
      });
      return;
    }
    if (activeSession) {
       toast({
        title: "Session already active",
        description: "You already have an active session. Please end it before starting a new one.",
        variant: "destructive",
      });
      return;
    }
    
    const cls = teacherClasses?.find(c => c.id === selectedClass);
    if (cls) {
      const sessionData: Omit<Session, 'id'> = {
        classId: cls.id,
        teacherId: teacherId, // Important for security rules
        startTime: Date.now(),
        endTime: null,
        active: true,
      };

      await addDocumentNonBlocking(collection(firestore, 'sessions'), sessionData);
    }
  };

  const endSession = async () => {
    if (!activeSession || !firestore) return;
    const sessionRef = doc(firestore, 'sessions', activeSession.id);
    await updateDocumentNonBlocking(sessionRef, { active: false, endTime: Date.now() });
    // State will be cleared by the real-time listener for activeSessions
    setSelectedClass(null);
  };
  
  const attendanceRate = totalStudentsInClass > 0 && presentStudents ? Math.round((presentStudents.length / totalStudentsInClass) * 100) : 0;
  
  if (isUserLoading || !user) {
    return (
        <div className="flex h-full w-full items-center justify-center p-8">
            <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="text-muted-foreground">Loading Dashboard...</p>
            </div>
        </div>
    );
  }


  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold font-headline">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back, {teacherName}. Here's your overview.</p>
      </header>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Classes</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoadingClasses ? <Loader2 className="h-6 w-6 animate-spin" /> : <div className="text-2xl font-bold">{teacherClasses?.length || 0}</div>}
            <p className="text-xs text-muted-foreground">Classes you are teaching</p>
          </CardContent>
        </Card>
        <Card className="shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <UsersRound className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
             {isLoadingClasses ? <Loader2 className="h-6 w-6 animate-spin" /> : <div className="text-2xl font-bold">{teacherClasses?.reduce((acc, c) => acc + c.studentIds.length, 0) || 0}</div>}
            <p className="text-xs text-muted-foreground">Across all your classes</p>
          </CardContent>
        </Card>
        <Card className="shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Live Attendance</CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{attendanceRate}%</div>
            <p className="text-xs text-muted-foreground">For the current active session</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <Card className="lg:col-span-2 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><QrCode className="text-primary"/> Live Attendance Session</CardTitle>
            <CardDescription>{activeSession ? `Session for "${teacherClasses?.find(c=>c.id === activeSession.classId)?.name}" is active.` : "Start a new session to generate a QR code for attendance."}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {activeSession ? (
              <div className="grid md:grid-cols-2 gap-6 items-center">
                <div className="flex items-center justify-center p-4 border-2 border-dashed rounded-xl">
                  {qrCodeUrl ? <Image src={qrCodeUrl} width={250} height={250} alt="Session QR Code" className="rounded-md"/> : <Loader2 className="h-10 w-10 animate-spin" />}
                </div>
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Real-time Tracking</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-baseline">
                      <p className="text-sm text-muted-foreground">Students Present</p>
                      <p className="text-xl font-bold">{isLoadingAttendance ? <Loader2 className="h-5 w-5 animate-spin" /> : `${presentStudents?.length || 0} / ${totalStudentsInClass}`}</p>
                    </div>
                    <Progress value={attendanceRate} />
                  </div>
                  <div className="bg-green-500/10 border border-green-500/20 text-green-700 text-sm rounded-lg p-3 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4"/>
                    <span>Students are now scanning and joining...</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center gap-4 py-10 bg-secondary/50 rounded-xl">
                <QrCode className="w-16 h-16 text-muted-foreground" />
                <h3 className="text-xl font-semibold">No Active Session</h3>
                <p className="text-muted-foreground max-w-sm">Select a class and click 'Start Session' to begin tracking attendance.</p>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col sm:flex-row gap-2 justify-between items-center bg-secondary/30 py-4">
            <Select onValueChange={setSelectedClass} value={selectedClass || ''} disabled={!!activeSession}>
              <SelectTrigger className="w-full sm:w-[250px] bg-background">
                <SelectValue placeholder="Select a class..." />
              </SelectTrigger>
              <SelectContent>
                {isLoadingClasses && <SelectItem value="loading" disabled>Loading classes...</SelectItem>}
                {teacherClasses && teacherClasses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                 {teacherClasses?.length === 0 && <SelectItem value="no-classes" disabled>No classes found.</SelectItem>}
              </SelectContent>
            </Select>
            {!activeSession ? (
              <Button size="lg" onClick={startSession} className="w-full sm:w-auto" disabled={!selectedClass || isLoadingClasses}>Start Session</Button>
            ) : (
              <Button size="lg" onClick={endSession} variant="destructive" className="w-full sm:w-auto">End Session</Button>
            )}
          </CardFooter>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Your Classes</CardTitle>
            <CardDescription>An overview of classes you teach.</CardDescription>
          </CardHeader>
          <CardContent>
             {isLoadingClasses ? (
                <div className="flex justify-center items-center h-24">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Class</TableHead>
                  <TableHead>Students</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teacherClasses && teacherClasses.length > 0 ? (
                  teacherClasses.slice(0, 5).map(c => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell>{c.studentIds.length}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={2} className="h-24 text-center">No classes created yet.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            )}
          </CardContent>
          <CardFooter>
             <Button variant="outline" className="w-full" asChild>
                <Link href="/teacher/classes">
                  Manage All Classes <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

    