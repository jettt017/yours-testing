export type SubmissionStatus = 'pending' | 'review' | 'approved' | 'revision' | 'rejected';

export type Category =
  | 'Seni Rupa'
  | 'Terapan'
  | 'Kriya'
  | 'Fotografi'
  | 'Tari'
  | 'Musik'
  | 'Teater'
  | 'Digital Art';

export interface Submission {
  id: string;
  name: string;
  email: string;
  wa: string;
  inst: string;
  city: string;
  portfolio: string;
  bio?: string;
  title: string;
  year: string;
  medium: string;
  desc: string;
  cat: Category | string;
  link: string;
  collab_post?: boolean;
  status: SubmissionStatus;
  note: string;
  date: string;
}

export type ViewType = 'home' | 'submit' | 'success' | 'track' | 'admin';

export type UserRole = 'creator' | 'admin' | 'superadmin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface SubmissionFormData {
  name: string;
  email: string;
  wa: string;
  inst: string;
  city: string;
  portfolio: string;
  bio: string;
  title: string;
  year: string;
  medium: string;
  desc: string;
  cat: string;
  link: string;
  collab_post: 'with' | 'without' | '';
  terms_accepted: boolean;
}

export interface ValidationErrors {
  name?: string;
  email?: string;
  wa?: string;
  portfolio?: string;
  bio?: string;
  title?: string;
  desc?: string;
  cat?: string;
  link?: string;
  collab_post?: string;
  terms_accepted?: string;
  [key: string]: string | undefined;
}
