export interface Contest {
  id: string;
  title: string;
  description: string | null;
  category: string;
  start_date: string | null;
  end_date: string | null;
  registration_deadline: string | null;
  max_participants: number | null;
  current_participants: number;
  rules: string | null;
  prizes: string | null;
  organizer_id: string;
  status: "upcoming" | "active" | "finished" | "cancelled";
  image_url: string | null;
  attachments?: Array<{ name: string; url: string }> | null;
  created_at: string;
  updated_at: string;
}