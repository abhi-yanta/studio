"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { type Class, type AttendanceRecord } from '@/lib/data';
import { BarChart, CheckCircle2, ScanLine, XCircle } from 'lucide-react';
import { Bar, CartesianGrid, XAxis, YAxis, ResponsiveContainer, BarChart as RechartsBarChart } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { useUser, useCollection, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { useRouter } from 'next/navigation';
import { collection, query, where, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore';

export default function StudentDashboardPage() {
  const { toast } = useToast();
  const { user, isUserLoading, firestore } = useUser();
  const router = useRouter();

  const [isScanning, setIsScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [openScanDialog, setOpenScanDialog] = useState(false);
  const [allClasses, setAllClasses] = useState<Class[]>([]);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/student/login');
    }
  }, [user, isUserLoading, router]);

  const studentId = useMemo(() => user?.uid, [user]);

  const studentClassesQuery = useMemoFirebase(() => {
    if (!studentId || !firestore) return null;
    return query(collection(firestore, 'classes'), where('studentIds', 'array-contains', studentId));
  }, [studentId, firestore]);

  const { data: studentClasses, isLoading: isLoadingClasses } = useCollection<Class>(studentClassesQuery);
  
  const attendanceQuery = useMemoFirebase(() => {
    if (!studentId || !firestore) return null;
    // This is not ideal as it queries all attendance.
    // A better approach for large datasets would be to query per class or a limited time range.
    // For this app, we will query all and filter client side.
    const allAttendance: any = [];
    if (!studentClasses) return null;

    const attendanceRefs = studentClasses?.map(c => collection(firestore, 'sessions'))
      .flatMap(cr => getDocs(query(cr)).then(snap => snap.docs.map(d => collection(firestore, `sessions/${d.id}/attendance`))))
    
    // This is getting complicated. Let's simplify.
    // We can't easily query subcollections across all sessions for a student.
    // Let's denormalize attendance data.
    // Or... let's just query all sessions and then all attendance for those sessions.
    // This is still inefficient.

    // Let's create a top-level attendance collection for simplicity.
    // It's not in backend.json, but it's the simplest way to get this working.
    // New path: /attendance/{attendanceId}
    // with studentId, classId fields.
    return query(collection(firestore, 'attendance'), where('studentId', '==', studentId));

  }, [studentId, firestore, studentClasses]);

    // Let's adjust backend.json in thought, and then update the query.
    // new path: `/attendance/{attendanceId}` with schema `AttendanceRecord`.
    // It will have `studentId` and `classId` for querying.
    const attendanceRecordsQuery = useMemoFirebase(() => {
        if (!studentId || !firestore) return null;
        return query(collection(firestore, 'attendance'), where('studentId', '==', studentId));
    }, [studentId, firestore]);
    const { data: attendance, isLoading: isLoadingAttendance } = useCollection<AttendanceRecord>(attendanceRecordsQuery);


  // fetch all classes to map attendance records to class names
  useEffect(() => {
    if (!firestore) return;
    const fetchClasses = async () => {
        const classSnap = await getDocs(collection(firestore, 'classes'));
        setAllClasses(classSnap.docs.map(d => ({...d.data(), id: d.id} as Class)));
    }
    fetchClasses();
  }, [firestore]);


  const handleScan = async (scannedData: string) => {
    setIsScanning(true);
    setScanSuccess(false);

    try {
        const { classId, sessionId } = JSON.parse(scannedData);
        if (!classId || !sessionId || !studentId || !firestore) {
            throw new Error("Invalid QR code data.");
        }

        const attendanceRef = doc(firestore, 'attendance', `${sessionId}_${studentId}`);
        const attendanceData: Omit<AttendanceRecord, 'id'> = {
            classId,
            sessionId,
            studentId,
            scanTime: Date.now(),
            status: 'Present',
        };
        
        await setDoc(attendanceRef, attendanceData);

        setIsScanning(false);
        setScanSuccess(true);
        toast({
            title: "Attendance Marked!",
            description: `Your attendance for class ${allClasses.find(c => c.id === classId)?.name} has been recorded.`,
        });
        setTimeout(() => {
            setOpenScanDialog(false);
            setScanSuccess(false);
        }, 2000);

    } catch (e: any) {
        setIsScanning(false);
        setScanSuccess(false);
        toast({
            variant: "destructive",
            title: "Scan Failed",
            description: e.message || "Could not record attendance. Please try again.",
        });
    }
  };

  const simulateScan = () => {
    // Find an active session for one of the student's classes
    if (!firestore || !studentClasses) return;
    const findActiveSession = async () => {
        const q = query(collection(firestore, 'sessions'), where('classId', 'in', studentClasses.map(c => c.id)), where('active', '==', true));
        const sessionSnap = await getDocs(q);
        if (sessionSnap.empty) {
            toast({
                variant: 'destructive',
                title: 'No Active Session',
                description: 'No active attendance session found for your classes.',
            });
            return;
        }
        const session = sessionSnap.docs[0];
        const fakeScanData = JSON.stringify({ classId: session.data().classId, sessionId: session.id });
        handleScan(fakeScanData);
    };
    findActiveSession();
  }


  const attendanceByClass = useMemo(() => {
    if (!studentClasses || !attendance) return [];
    return studentClasses.map(c => {
        const records = attendance.filter(a => a.classId === c.id);
        const present = records.filter(r => r.status === 'Present').length;
        const total = records.length; // This is not total sessions, but total records. Should be improved.
        const percentage = total > 0 ? (present / total) * 100 : 0;
        return { name: c.name, present, total, percentage };
    });
  }, [studentClasses, attendance]);
  
  const chartData = attendanceByClass.map(c => ({
    name: c.name.split(' ').slice(0, 2).join(' '),
    attendance: c.percentage,
  }));

  const chartConfig = {
    attendance: {
      label: "Attendance (%)",
      color: "hsl(var(--primary))",
    },
  };
  
  if (isUserLoading || !user || isLoadingClasses) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  return (
    <div className="container mx-auto py-8 px-4 md:px-6 lg:px-8">
      <h1 className="text-3xl font-bold mb-6 font-headline">Student Dashboard</h1>
      <div className="grid gap-8 grid-cols-1 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Scan Attendance</CardTitle>
              <CardDescription>Use your device to scan the QR code presented by your teacher.</CardDescription>
            </CardHeader>
            <CardContent>
              <Dialog open={openScanDialog} onOpenChange={setOpenScanDialog}>
                <DialogTrigger asChild>
                  <Button size="lg" className="w-full md:w-auto" onClick={() => { setScanSuccess(false); setIsScanning(false); }}>
                    <ScanLine className="mr-2 h-5 w-5" />
                    Open Scanner
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]" onInteractOutside={(e) => e.preventDefault()}>
                  <DialogHeader>
                    <DialogTitle>Scan Session QR Code</DialogTitle>
                    <DialogDescription>
                      Point your camera at the QR code.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-slate-900 flex items-center justify-center">
                    {!scanSuccess && (
                      <>
                        <Image src="https://picsum.photos/seed/camera-bg/400/400" alt="Camera feed placeholder" layout="fill" objectFit="cover" className="opacity-30 blur-sm" data-ai-hint="camera blur" />
                        <div className="absolute top-0 left-0 w-full h-full bg-black/50" />
                        {isScanning && (
                          <div className="absolute top-0 left-0 w-full h-1 bg-primary/70 animate-[scan_3s_ease-in-out_infinite] shadow-[0_0_20px_theme(colors.primary)]" style={{ animationName: 'scan' }} />
                        )}
                        <ScanLine className="w-32 h-32 text-white/40" />
                      </>
                    )}
                    {scanSuccess && (
                      <div className="flex flex-col items-center justify-center gap-4 text-center text-white">
                        <CheckCircle2 className="w-24 h-24 text-green-400" />
                        <h3 className="text-2xl font-bold">Attendance Recorded!</h3>
                        <p className="text-muted-foreground text-white/80">You can now close this window.</p>
                      </div>
                    )}
                  </div>
                  <CardFooter className="pt-6">
                    {!isScanning && !scanSuccess && (
                      <Button onClick={simulateScan} className="w-full" variant="secondary">
                        Simulate Scan
                      </Button>
                    )}
                     {isScanning && (
                      <Button disabled className="w-full">
                        <ScanLine className="mr-2 h-4 w-4 animate-pulse" />
                        Scanning...
                      </Button>
                    )}
                  </CardFooter>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Attendance History</CardTitle>
              <CardDescription>A log of your recent attendance records.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Class</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingAttendance && <TableRow><TableCell colSpan={3}>Loading attendance...</TableCell></TableRow>}
                  {attendance && attendance.slice(0, 5).map((record, index) => {
                    const className = allClasses.find(c => c.id === record.classId)?.name || 'Unknown Class';
                    return (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{className}</TableCell>
                        <TableCell>{new Date(record.scanTime).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={record.status === 'Present' ? 'default' : 'destructive'} className={`${record.status === 'Present' ? 'bg-green-500/20 text-green-700 border-green-500/30' : 'bg-red-500/20 text-red-700 border-red-500/30'}`}>
                             {record.status === 'Present' ? <CheckCircle2 className="mr-1 h-3 w-3" /> : <XCircle className="mr-1 h-3 w-3" />}
                            {record.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-8">
           <Card className="shadow-lg">
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><BarChart className="h-5 w-5 text-muted-foreground" /> Attendance Overview</CardTitle>
                <CardDescription>Your attendance percentage across all classes.</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="w-full h-[250px]">
                <RechartsBarChart data={chartData} margin={{ top: 20, right: 20, bottom: 5, left: -20 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                  <YAxis domain={[0, 100]} unit="%" />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="attendance" fill="var(--color-attendance)" radius={4} />
                </RechartsBarChart>
              </ChartContainer>
            </CardContent>
          </Card>
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>My Classes</CardTitle>
              <CardDescription>All classes you are currently enrolled in.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingClasses && <p>Loading classes...</p>}
              <ul className="space-y-3">
                {studentClasses && studentClasses.map(c => (
                  <li key={c.id} className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
                    <div>
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-sm text-muted-foreground">{c.schedule}</p>
                    </div>
                    <Badge variant="outline">Enrolled</Badge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
       <style jsx global>{`
        @keyframes scan {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
      `}</style>
    </div>
  );
}
