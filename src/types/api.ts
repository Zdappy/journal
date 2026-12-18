export interface User {
  id: number;
  username: string;
  role: string;
  lastname: string;
  firstname: string;
  middlename?: string | null;
  url_avatar?: string | null;
  created_at?: string;
}

export interface Subject {
  id: number;
  name: string;
  description?: string | null;
}

export interface SchoolClass {
  id: number;
  name: string;
  academic_year?: number;
}

export interface Assignment {
  id: number;
  teacher_id?: number;
  subject_id?: number;
  class_id?: number;
  classId?: number;
  subject?: Subject | null;
  school_class?: SchoolClass | null;
  schoolClass?: SchoolClass | null;
  class?: SchoolClass | null;
}

export interface Student {
  id: number;
  user_id?: number;
  class_id?: number;
  user?: User | null;
}

export interface GradeItem {
  id: number;
  student_id?: number;
  assignment_id?: number;
  value: number | null;
  grade_value?: number | null;
  lesson_date?: string;
  grade_type?: string;
  comment?: string | null;
  weight?: number;
  assignment?: Assignment | null;
  subject?: Subject | null;
  teacherSubjectClass?: Assignment | null;
}

export interface AbsenceItem {
  id: number;
  student_id?: number;
  assignment_id?: number;
  lesson_date?: string;
  absence_type?: string;
  reason?: string | null;
  assignment?: { id: number } | null;
}

export interface SubjectAverage {
  subject_id?: number;
  subject_name: string;
  average: number | null;
  grades_count?: number;
  total_weight?: number;
}

export interface ChildLink {
  id: number;
  parent_id: number;
  student_id: number;
  student?: Student | null;
}

export interface ParentReportSubject {
  subject_id: number;
  subject_name: string;
  average: number | null;
  grades_count?: number;
  total_weight?: number;
}

export interface ParentReport {
  student_id: number;
  student_name?: string;
  class_name?: string | null;
  overall_average?: number | null;
  subjects: ParentReportSubject[];
  absences_summary?: unknown;
  absences?: unknown;
}