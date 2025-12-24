"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MOCK_CLASSES, MOCK_STUDENTS } from '@/lib/data';
import { BookOpen, UsersRound, QrCode, Percent, ArrowRight, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/firebase';
import { useRouter } from 'next/navigation';

export default function TeacherDashboardPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  
  const [activeSession, setActiveSession] = useState<{ classId: string; className: string } | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [presentStudents, setPresentStudents] = useState(0);
  const [totalStudents, setTotalStudents] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/teacher/login');
    }
  }, [user, isUserLoading, router]);

  const teacherName = useMemo(() => user?.displayName || user?.email, [user]);

  const teacherClasses = useMemo(() => {
    if (!teacherName) return [];
    return MOCK_CLASSES.filter(c => c.teacher === teacherName);
  }, [teacherName]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (activeSession) {
      const studentCount = MOCK_CLASSES.find(c => c.id === activeSession.classId)?.studentIds.length || 0;
      setTotalStudents(studentCount);
      setPresentStudents(0);

      if (studentCount > 0) {
        interval = setInterval(() => {
          setPresentStudents(prev => {
            if (prev < studentCount) {
              return prev + 1;
            }
            clearInterval(interval);
            return prev;
          });
        }, 2000);
      }
    }
    return () => clearInterval(interval);
  }, [activeSession]);

  const startSession = () => {
    if (!selectedClass) {
      toast({
        title: "No class selected",
        description: "Please select a class to start a session.",
        variant: "destructive",
      });
      return;
    }
    const cls = MOCK_CLASSES.find(c => c.id === selectedClass);
    if (cls) {
      const sessionData = `QwickAttend:classId=${cls.id}&sessionId=${Date.now()}`;
      setActiveSession({ classId: cls.id, className: cls.name });
      setQrCodeUrl(`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(sessionData)}&qzone=1`);
    }
  };

  const endSession = () => {
    setActiveSession(null);
    setQrCodeUrl('');
    setPresentStudents(0);
    setTotalStudents(0);
    setSelectedClass(null);
  };
  
  const attendanceRate = totalStudents > 0 ? Math.round((presentStudents / totalStudents) * 100) : 0;
  
  if (isUserLoading || !user) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }


  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold font-headline">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back, {teacherName}. Here's your overview.</p>
      </header>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Classes</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{teacherClasses.length}</div>
            <p className="text-xs text-muted-foreground">Classes you are teaching</p>
          </CardContent>
        </Card>
        <Card className="shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <UsersRound className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{MOCK_STUDENTS.length}</div>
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
            <CardDescription>{activeSession ? `Session for "${activeSession.className}" is active.` : "Start a new session to generate a QR code for attendance."}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {activeSession ? (
              <div className="grid md:grid-cols-2 gap-6 items-center">
                <div className="flex items-center justify-center p-4 border-2 border-dashed rounded-xl">
                  {qrCodeUrl && <Image src={qrCodeUrl} width={250} height={250} alt="Session QR Code" className="rounded-md"/>}
                </div>
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Real-time Tracking</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-baseline">
                      <p className="text-sm text-muted-foreground">Students Present</p>
                      <p className="text-xl font-bold">{presentStudents} / {totalStudents}</p>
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
                {teacherClasses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {!activeSession ? (
              <Button size="lg" onClick={startSession} className="w-full sm:w-auto">Start Session</Button>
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
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Class</TableHead>
                  <TableHead>Students</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teacherClasses.map(c => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell>{c.studentIds.length}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
          <CardFooter>
            <Button variant="outline" className="w-full">
              Manage All Classes <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
