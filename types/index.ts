export type DocumentCategory =
  | 'Policies/Policy templates'
  | 'Performance Appraisal/Mgt'
  | 'Onboarding'
  | 'Employee Contracts'
  | 'Benefits'
  | 'Retention'
  | 'Handbook'
  | 'Code of Conduct';

export const CATEGORIES: DocumentCategory[] = [
  'Policies/Policy templates',
  'Performance Appraisal/Mgt',
  'Onboarding',
  'Employee Contracts',
  'Benefits',
  'Retention',
  'Handbook',
  'Code of Conduct',
];

export interface HRDocument {
  id: string;
  title: string;
  description: string;
  category: DocumentCategory;
  type: 'single' | 'bundle';
  price: number;
  file_url: string | null;
  preview_url: string | null;
  seller_id: string;
  seller_name: string;
  downloads: number;
  created_at: string;
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: 'admin';
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
}

export interface Purchase {
  id: string;
  buyer_email: string;
  document_id: string;
  amount: number;
  stripe_session_id: string;
  created_at: string;
}
