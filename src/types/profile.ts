export interface Profile {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  role: string;
  approved: boolean;
  created_at: string;
  updated_at: string;
}