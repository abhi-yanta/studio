
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUser, useCollection, useMemoFirebase, useFirestore } from '@/firebase';
import { collection, query, where, doc, getDocs, collectionGroup } from 'firebase/firestore';
import { type Class, type Student } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function ManageStudentsPage() {
    const { user, isUserLoading } = useUser();
    const router = useRouter();
    const firestore = useFirestore();

    const [selectedClassId, setSelectedClassId] = useState<string>('all');
    const [students, setStudents] = useState<Student[]>([]);
    const [isLoadingStudents, setIsLoadingStudents] = useState(false);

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

        const fetchStudents = async () => {
            setIsLoadingStudents(true);
            let studentIdsToFetch: string[] = [];

            if (selectedClassId === 'all') {
                // Get unique student IDs from all classes
                const allStudentIds = teacherClasses.flatMap(c => c.studentIds);
                studentIdsToFetch = [...new Set(allStudentIds)];
            } else {
                // Get student IDs from the selected class
                const selectedClass = teacherClasses.find(c => c.id === selectedClassId);
                if (selectedClass) {
                    studentIdsToFetch = selectedClass.studentIds;
                }
            }

            if (studentIdsToFetch.length === 0) {
                setStudents([]);
                setIsLoadingStudents(false);
                return;
            }

            // Firestore 'in' query is limited to 30 items per query.
            const studentChunks: Student[] = [];
            for (let i = 0; i < studentIdsToFetch.length; i += 30) {
                const chunkIds = studentIdsToFetch.slice(i, i + 30);
                if (chunkIds.length > 0) {
                    const studentsQuery = query(collection(firestore, 'students'), where('id', 'in', chunkIds));
                    const studentSnap = await getDocs(studentsQuery);
                    const chunkData = studentSnap.docs.map(d => d.data() as Student);
                    studentChunks.push(...chunkData);
                }
            }

            setStudents(studentChunks);
            setIsLoadingStudents(false);
        };

        fetchStudents();
    }, [selectedClassId, teacherClasses, firestore]);
    
    if (isUserLoading || !user) {
        return <div className="flex h-full w-full items-center justify-center p-8">
             <div className="flex flex-col items-center gap-4">
                 <Loader2 className="h-12 w-12 animate-spin text-primary" />
                 <p className="text-muted-foreground">Loading Student Roster...</p>
             </div>
         </div>;
   }

    return (
        <div className="container mx-auto py-8">
            <div className="flex justify-between items-center mb-8">
                 <div>
                    <h1 className="text-3xl font-bold font-headline">Student Roster</h1>
                    <p className="text-muted-foreground">View students enrolled in your classes.</p>
                </div>
                <Select value={selectedClassId} onValueChange={setSelectedClassId} disabled={isLoadingClasses}>
                    <SelectTrigger className="w-[280px]">
                        <SelectValue placeholder="Select a class..." />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All My Students</SelectItem>
                        {teacherClasses?.map(c => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle>
                        {selectedClassId === 'all' 
                            ? 'All Students' 
                            : `Students in "${teacherClasses?.find(c => c.id === selectedClassId)?.name}"`
                        }
                    </CardTitle>
                    <CardDescription>A list of all students based on your selection.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Student ID</TableHead>
                                <TableHead>Classes Enrolled</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoadingClasses || isLoadingStudents ? (
                                <TableRow><TableCell colSpan={4} className="h-24 text-center">
                                    <div className="flex justify-center items-center">
                                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                                    </div>
                                    </TableCell></TableRow>
                            ) : students.length > 0 ? (
                                students.map((student) => {
                                    const enrolledClasses = teacherClasses?.filter(c => c.studentIds.includes(student.id)) || [];
                                    return (
                                        <TableRow key={student.id}>
                                            <TableCell className="font-medium flex items-center gap-3">
                                                <Avatar>
                                                    <AvatarImage src={`https://avatar.vercel.sh/${student.email}`} />
                                                    <AvatarFallback>{student.firstName?.charAt(0)}{student.lastName?.charAt(0)}</AvatarFallback>
                                                </Avatar>
                                                {student.firstName} {student.lastName}
                                            </TableCell>
                                            <TableCell>{student.email}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline">{student.studentId}</Badge>
                                            </TableCell>
                                            <TableCell>{enrolledClasses.length}</TableCell>
                                        </TableRow>
                                    );
                                })
                            ) : (
                                <TableRow><TableCell colSpan={4} className="h-24 text-center">No students found for this selection.</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
