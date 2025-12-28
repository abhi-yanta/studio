
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUser, useCollection, useMemoFirebase, useFirestore } from '@/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { type Class, type Student, type AttendanceRecord, type Session } from '@/lib/data';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { BarChart, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Bar, CartesianGrid, XAxis, YAxis, ResponsiveContainer, BarChart as RechartsBarChart } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { format } from 'date-fns';

export default function ReportsPage() {
    const { user, isUserLoading } = useUser();
    const router = useRouter();
    const firestore = useFirestore();

    const [selectedClassId, setSelectedClassId] = useState<string>('all');
    const [students, setStudents] = useState<Student[]>([]);
    const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
    const [sessions, setSessions] = useState<Session[]>([]);
    const [isLoadingData, setIsLoadingData] = useState(false);

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/teacher/login');
        }
    }, [user, isUserLoading, router]);

    const teacherId = useMemo(() => user?.uid, [user]);

    const teacherClassesQuery = useMemoFirebase(() => {
        if (!teacherId || !firestore) return null;
        return query(collection(firestore, 'classes'), where('teacherId', '==', teacherId));
    }, [teacherId, firestore]);
    const { data: teacherClasses, isLoading: isLoadingClasses } = useCollection<Class>(teacherClassesQuery);

    useEffect(() => {
        if (!teacherClasses || !firestore) return;

        const fetchData = async () => {
            setIsLoadingData(true);
            const classIds = teacherClasses.map(c => c.id);
            if (classIds.length === 0) {
                 setIsLoadingData(false);
                 return;
            };
            
            const allStudentIds = [...new Set(teacherClasses.flatMap(c => c.studentIds))];
            if (allStudentIds.length > 0) {
                const studentChunks: Student[] = [];
                for (let i = 0; i < allStudentIds.length; i += 30) {
                    const chunkIds = allStudentIds.slice(i, i + 30);
                    const studentsQuery = query(collection(firestore, 'students'), where('id', 'in', chunkIds));
                    const studentSnap = await getDocs(studentsQuery);
                    studentChunks.push(...studentSnap.docs.map(d => ({...d.data(), id: d.id } as Student)));
                }
                setStudents(studentChunks);
            }

            const sessionChunks: Session[] = [];
             for (let i = 0; i < classIds.length; i += 30) {
                const chunkIds = classIds.slice(i, i + 30);
                const sessionsQuery = query(collection(firestore, 'sessions'), where('classId', 'in', chunkIds));
                const sessionsSnap = await getDocs(sessionsQuery);
                sessionChunks.push(...sessionsSnap.docs.map(d => ({ ...d.data(), id: d.id } as Session)));
            }
            setSessions(sessionChunks);

            const sessionIds = sessionChunks.map(s => s.id);
             if (sessionIds.length > 0) {
                const attendanceChunks: AttendanceRecord[] = [];
                for (let i = 0; i < sessionIds.length; i += 30) {
                    const chunkIds = sessionIds.slice(i, i + 30);
                    const attendanceQuery = query(collection(firestore, `sessions/${chunkIds.join()}/attendance`));
                    try {
                        const attendanceSnap = await getDocs(attendanceQuery);
                        attendanceChunks.push(...attendanceSnap.docs.map(d => ({...d.data(), id: d.id} as AttendanceRecord)));
                    } catch (e) {
                        // This might fail if a session has no attendance, which is fine.
                        console.log("Could not fetch attendance for some sessions, likely empty.");
                    }
                }
                setAttendanceRecords(attendanceChunks);
            }
            setIsLoadingData(false);
        };

        fetchData();

    }, [teacherClasses, firestore]);

    const filteredRecords = useMemo(() => {
        if (selectedClassId === 'all') {
            return attendanceRecords;
        }
        return attendanceRecords.filter(r => r.classId === selectedClassId);
    }, [selectedClassId, attendanceRecords]);

    const classAttendanceSummary = useMemo(() => {
        if (!teacherClasses || sessions.length === 0) return [];
        return teacherClasses.map(c => {
            const classSessions = sessions.filter(s => s.classId === c.id);
            if (classSessions.length === 0) {
                return { name: c.name, attendance: 0 };
            }
            const classSessionIds = classSessions.map(s => s.id);
            
            // For reports, we need to read from student's own records as the session ones might be incomplete
            // or structured differently. This is a slow operation and not ideal for real-time.
            // A better solution would be a backend function to aggregate this data.
            // Given the constraints, we'll calculate based on what we have.
            
            let totalPresent = 0;
            attendanceRecords.forEach(rec => {
                if(classSessionIds.includes(rec.sessionId)){
                    totalPresent++;
                }
            })

            const totalPossibleAttendance = c.studentIds.length * classSessions.length;
            const attendanceRate = totalPossibleAttendance > 0 ? (totalPresent / totalPossibleAttendance) * 100 : 0;
            
            return {
                name: c.name,
                attendance: attendanceRate,
            };
        });
    }, [teacherClasses, sessions, attendanceRecords]);
    
    const chartConfig = { attendance: { label: "Avg. Attendance (%)", color: "hsl(var(--primary))" } };

    if (isUserLoading || !user) {
       return <div className="flex h-full w-full items-center justify-center p-8">
            <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="text-muted-foreground">Loading Reports...</p>
            </div>
        </div>;
    }

    return (
        <div className="container mx-auto py-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold font-headline">Attendance Reports</h1>
                    <p className="text-muted-foreground">Analyze attendance data across your classes.</p>
                </div>
            </div>

            <Card className="mb-8 shadow-lg">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><BarChart className="h-5 w-5 text-muted-foreground" /> Class Attendance Overview</CardTitle>
                    <CardDescription>Average attendance rate across all your classes.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoadingClasses || isLoadingData ? (
                         <div className="flex justify-center items-center h-[250px]">
                           <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                         </div>
                    ) : (
                    <ChartContainer config={chartConfig} className="w-full h-[250px]">
                        <RechartsBarChart data={classAttendanceSummary} margin={{ top: 20, right: 20, bottom: 5, left: -20 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                            <YAxis domain={[0, 100]} unit="%" />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Bar dataKey="attendance" fill="var(--color-attendance)" radius={4} />
                        </RechartsBarChart>
                    </ChartContainer>
                    )}
                </CardContent>
            </Card>

            <Card className="shadow-lg">
                <CardHeader>
                     <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Detailed Attendance Log</CardTitle>
                            <CardDescription>A complete log of all attendance records.</CardDescription>
                        </div>
                        <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                            <SelectTrigger className="w-[280px]">
                                <SelectValue placeholder="Filter by class..." />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Classes</SelectItem>
                                {teacherClasses?.map(c => (
                                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student</TableHead>
                                <TableHead>Class</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead className="text-right">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoadingData ? (
                                <TableRow><TableCell colSpan={4} className="h-24 text-center">
                                    <div className="flex justify-center items-center">
                                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                                    </div>
                                </TableCell></TableRow>
                            ) : filteredRecords.length > 0 ? (
                                filteredRecords.sort((a,b) => b.scanTime - a.scanTime).map((record) => {
                                    const student = students.find(s => s.id === record.studentId);
                                    const className = teacherClasses?.find(c => c.id === record.classId)?.name || 'Unknown Class';
                                    const sessionDate = sessions.find(s => s.id === record.sessionId)?.startTime;
                                    return (
                                        <TableRow key={record.id}>
                                            <TableCell className="font-medium">{student ? `${student.firstName} ${student.lastName}` : 'Unknown Student'}</TableCell>
                                            <TableCell>{className}</TableCell>
                                            <TableCell>{sessionDate ? format(new Date(sessionDate), 'PPP') : 'Unknown Date'}</TableCell>
                                            <TableCell className="text-right">
                                                <Badge variant={record.status === 'Present' ? 'default' : 'destructive'} className={`${record.status === 'Present' ? 'bg-green-500/20 text-green-700 border-green-500/30' : 'bg-red-500/20 text-red-700 border-red-500/30'}`}>
                                                    {record.status === 'Present' ? <CheckCircle2 className="mr-1 h-3 w-3" /> : <XCircle className="mr-1 h-3 w-3" />}
                                                    {record.status}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            ) : (
                                <TableRow><TableCell colSpan={4} className="h-24 text-center">No attendance records found for this selection.</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
