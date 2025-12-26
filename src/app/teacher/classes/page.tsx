
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useUser, useCollection, useMemoFirebase, updateDocumentNonBlocking, useFirestore } from '@/firebase';
import { collection, query, where, doc, getDocs, writeBatch, addDoc } from 'firebase/firestore';
import { type Class } from '@/lib/data';
import { PlusCircle, Trash2, UserPlus, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

function CreateClassDialog() {
    const [isOpen, setIsOpen] = useState(false);
    const [newClassName, setNewClassName] = useState('');
    const [newClassSchedule, setNewClassSchedule] = useState('');
    const { toast } = useToast();
    const { user, firestore } = useUser();
    const teacherId = user?.uid;
    const [isCreating, setIsCreating] = useState(false);

    const handleCreateClass = async () => {
        if (!firestore || !teacherId) {
            toast({
                variant: "destructive",
                title: "Error",
                description: "Cannot create class. User or database not ready.",
            });
            return;
        }
        if (!newClassName.trim() || !newClassSchedule.trim()) {
            toast({
                variant: "destructive",
                title: "Missing Information",
                description: "Please provide a class name and schedule.",
            });
            return;
        }
        setIsCreating(true);

        try {
            const newClassData = {
                name: newClassName,
                schedule: newClassSchedule,
                teacherId: teacherId,
                studentIds: [],
            };
            
            await addDoc(collection(firestore, 'classes'), newClassData);

            toast({
                title: "Class Created",
                description: `"${newClassName}" has been successfully created.`,
            });
            
            setNewClassName('');
            setNewClassSchedule('');
            setIsOpen(false);
        } catch (error) {
            console.error("Error creating class:", error);
            toast({
                variant: "destructive",
                title: "Creation Failed",
                description: "An error occurred while creating the class.",
            });
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button>
                    <PlusCircle className="mr-2 h-4 w-4" /> Create New Class
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Create a New Class</DialogTitle>
                    <DialogDescription>
                        Fill in the details below to add a new class to your schedule.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="name" className="text-right">Name</Label>
                        <Input id="name" value={newClassName} onChange={(e) => setNewClassName(e.target.value)} className="col-span-3" placeholder="e.g. Introduction to AI" />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="schedule" className="text-right">Schedule</Label>
                        <Input id="schedule" value={newClassSchedule} onChange={(e) => setNewClassSchedule(e.target.value)} className="col-span-3" placeholder="e.g. Mon, Wed 11:00 AM" />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button onClick={handleCreateClass} disabled={isCreating || !firestore}>
                        {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Create Class
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function ManageClassesPage() {
  const { user, isUserLoading, firestore } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  
  const [isAddStudentDialogOpen, setIsAddStudentDialogOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [studentEmailToAdd, setStudentEmailToAdd] = useState('');
  const [isAddingStudent, setIsAddingStudent] = useState(false);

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

  
  const handleDeleteClass = async (classId: string) => {
    if (!firestore) return;
     try {
        const batch = writeBatch(firestore);
        
        const classRef = doc(firestore, 'classes', classId);
        batch.delete(classRef);

        const sessionsQuery = query(collection(firestore, 'sessions'), where('classId', '==', classId));
        const sessionsSnapshot = await getDocs(sessionsQuery);
        
        for (const sessionDoc of sessionsSnapshot.docs) {
            const sessionRef = doc(firestore, 'sessions', sessionDoc.id);
            
            const attendanceQuery = query(collection(firestore, 'attendance'), where('sessionId', '==', sessionDoc.id));
            const attendanceSnapshot = await getDocs(attendanceQuery);
            attendanceSnapshot.forEach(attDoc => {
                batch.delete(doc(firestore, 'attendance', attDoc.id));
            });
            
            batch.delete(sessionRef);
        }
        
        await batch.commit();

        toast({
            title: "Class Deleted",
            description: "The class and all its related data have been successfully deleted.",
        });
    } catch (error) {
        console.error("Error deleting class:", error);
        toast({
            variant: "destructive",
            title: "Deletion Failed",
            description: "An error occurred while deleting the class.",
        });
    }
  };

  const handleOpenAddStudentDialog = (cls: Class) => {
    setSelectedClass(cls);
    setStudentEmailToAdd('');
    setIsAddStudentDialogOpen(true);
  };

  const handleAddStudent = async () => {
    if (!studentEmailToAdd || !selectedClass || !firestore) {
        toast({
            variant: "destructive",
            title: "Email required",
            description: "Please enter a student's email.",
        });
        return;
    }
    setIsAddingStudent(true);

    try {
        const studentsRef = collection(firestore, 'students');
        const q = query(studentsRef, where('email', '==', studentEmailToAdd));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            toast({
                variant: "destructive",
                title: "Student not found",
                description: `No student with email ${studentEmailToAdd} found.`,
            });
            return;
        }

        const studentDoc = querySnapshot.docs[0];
        const studentId = studentDoc.id;
        const classRef = doc(firestore, 'classes', selectedClass.id);

        if (selectedClass.studentIds.includes(studentId)) {
            toast({
                variant: "default",
                title: "Already Enrolled",
                description: "This student is already in the class.",
            });
            return;
        }
        
        const updatedStudentIds = [...selectedClass.studentIds, studentId];
        await updateDocumentNonBlocking(classRef, { studentIds: updatedStudentIds });

        toast({
            title: "Student Added",
            description: `Successfully added student to "${selectedClass.name}".`,
        });
        setIsAddStudentDialogOpen(false);

    } catch (error) {
        toast({
            variant: "destructive",
            title: "Error adding student",
            description: "An unexpected error occurred. Please try again.",
        });
        console.error("Error adding student:", error);
    } finally {
        setIsAddingStudent(false);
    }
  };

  if (isUserLoading || !user) {
    return <div className="flex h-full w-full items-center justify-center p-8">
            <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="text-muted-foreground">Loading Class Manager...</p>
            </div>
        </div>;
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
            <h1 className="text-3xl font-bold font-headline">Manage Classes</h1>
            <p className="text-muted-foreground">Create, update, and manage your classes.</p>
        </div>
        <CreateClassDialog />
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Your Class List</CardTitle>
          <CardDescription>A list of all the classes you are currently teaching.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Class Name</TableHead>
                <TableHead>Schedule</TableHead>
                <TableHead>Enrolled Students</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingClasses ? (
                <TableRow><TableCell colSpan={4} className="h-24 text-center">
                    <div className="flex justify-center items-center">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  </TableCell></TableRow>
              ) : teacherClasses && teacherClasses.length > 0 ? (
                teacherClasses.map((cls) => (
                  <TableRow key={cls.id}>
                    <TableCell className="font-medium">{cls.name}</TableCell>
                    <TableCell>{cls.schedule}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{cls.studentIds.length} Students</Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                       <Button variant="outline" size="sm" onClick={() => handleOpenAddStudentDialog(cls)}>
                        <UserPlus className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm">
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete the class
                                and all associated data, including attendance records.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteClass(cls.id)}>
                                Delete
                            </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={4} className="text-center h-24">You haven't created any classes yet.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      <Dialog open={isAddStudentDialogOpen} onOpenChange={setIsAddStudentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Student to "{selectedClass?.name}"</DialogTitle>
            <DialogDescription>
              Enter the student's email address to enroll them in this class.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="student-email" className="text-right">Student Email</Label>
              <Input id="student-email" value={studentEmailToAdd} onChange={(e) => setStudentEmailToAdd(e.target.value)} className="col-span-3" placeholder="student@example.com" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddStudentDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAddStudent} disabled={isAddingStudent}>
                {isAddingStudent && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Student
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
