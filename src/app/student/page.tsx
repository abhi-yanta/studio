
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
import { BarChart, CheckCircle2, ScanLine, XCircle, Loader2 } from 'lucide-react';
import { Bar, CartesianGrid, XAxis, YAxis, ResponsiveContainer, BarChart as RechartsBarChart } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { useUser, useCollection, useMemoFirebase, setDocumentNonBlocking, useFirestore } from '@/firebase';
import { useRouter } from 'next/navigation';
import { collection, query, where, doc, getDocs } from 'firebase/firestore';

export default function StudentDashboardPage() {
  const { toast } = useToast();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const firestore = useFirestore();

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
  
  const attendanceRecordsQuery = useMemoFirebase(() => {
    if (!studentId || !firestore) return null;
    return query(collection(firestore, 'attendance'), where('studentId', '==', studentId));
  }, [studentId, firestore]);

  const { data: attendance, isLoading: isLoadingAttendance } = useCollection<AttendanceRecord>(attendanceRecordsQuery);


  // fetch all classes to map attendance records to class names
  useEffect(() => {
    if (!firestore) return;
    const fetchAllClasses = async () => {
        const classSnap = await getDocs(collection(firestore, 'classes'));
        setAllClasses(classSnap.docs.map(d => ({...d.data(), id: d.id} as Class)));
    }
    fetchAllClasses();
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
        
        await setDocumentNonBlocking(attendanceRef, attendanceData, {});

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
    if (!firestore || !studentClasses) return;
    const findActiveSession = async () => {
        if (!studentClasses || studentClasses.length === 0) {
             toast({
                variant: 'destructive',
                title: 'Not Enrolled',
                description: 'You are not enrolled in any classes.',
            });
            return;
        }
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
    
    // We need total number of sessions for each class to calculate percentage accurately.
    // This is not easily available without another query.
    // For now, let's calculate based on recorded attendance. This is not a true percentage
    // of all time attendance, but percentage of recorded sessions student was present for.
    return studentClasses.map(c => {
        const records = attendance.filter(a => a.classId === c.id);
        const present = records.filter(r => r.status === 'Present').length;
        const total = records.length; 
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
                        <Image src="https://picsum.photos/seed/camera-bg/400/400" alt="Camera feed placeholder" fill objectFit="cover" className="opacity-30 blur-sm" data-ai-hint="camera blur" />
                        <div className="absolute top-0 left-0 w-full h-full bg-black/50" />
                        {isScanning && (
                           <div className="absolute top-0 left-0 w-full h-1 bg-primary/70 animate-scan-line shadow-primary" />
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
                  {isLoadingAttendance && <TableRow><TableCell colSpan={3} className="h-24 text-center">
                      <div className="flex justify-center items-center">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      </div>
                    </TableCell></TableRow>}
                  {attendance && attendance.length > 0 && attendance.slice(0, 5).map((record) => {
                    const className = allClasses.find(c => c.id === record.classId)?.name || 'Unknown Class';
                    return (
                      <TableRow key={record.id}>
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
                   {attendance?.length === 0 && !isLoadingAttendance && <TableRow><TableCell colSpan={3} className="h-24 text-center">No attendance records yet.</TableCell></TableRow>}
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
              {isLoadingClasses && <div className="flex justify-center items-center py-4">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>}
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
                 {studentClasses?.length === 0 && !isLoadingClasses && <p className="text-sm text-muted-foreground text-center py-4">You are not enrolled in any classes.</p>}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
