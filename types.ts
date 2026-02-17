
export type StatusType = 'Completed' | 'Not Set' | 'Null';

export interface ClassData {
  id?: string;
  subject: string;
  class_no: number;
  date: string;
  topic: string;
  video_link: string;
  status: StatusType; 
  createdAt: number;
}

export interface UserProgress {
  completedClassIds: string[];
}

export interface UserProfile {
  uid: string;
  email: string | null;
  role: 'admin' | 'student';
}

export enum SortOption {
  DateAsc = 'date_asc',
  DateDesc = 'date_desc',
  ClassNoAsc = 'class_no_asc',
  ClassNoDesc = 'class_no_desc'
}

export type ActiveTab = 'dashboard' | 'analysis' | 'subject_view' | 'completed_view';
