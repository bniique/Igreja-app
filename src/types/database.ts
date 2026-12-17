/**
 * Tipos do banco escritos à mão a partir de supabase/migrations.
 * Quando o projeto Supabase estiver criado, substitua por:
 *   npx supabase gen types typescript --project-id <id> > src/types/database.ts
 */

export type AppRole = "member" | "reception" | "leader" | "media" | "projection" | "pastor" | "office" | "admin";
export type MediaRequestStatus = "briefing" | "in_progress" | "approval" | "delivered";
export type MediaFormat =
  | "feed_4_5"
  | "stories_9_16"
  | "telao_16_9"
  | "photo_coverage"
  | "video_recording";
export type BookingType = "video" | "photo" | "meeting";
export type BookingStatus = "confirmed" | "cancelled";
export type AccompanimentType = "orchestra" | "playback";
export type BackgroundCategory = "louvores" | "harpa" | "biblia" | "avisos" | "visitantes";
export type BackgroundMediaType = "image" | "video";
export type RequestStatus = "pending" | "approved" | "rejected" | "completed";
export type DayShift = "manha" | "tarde" | "noite";
export type CalendarStatus = "requested" | "approved" | "rejected";

/** Estrofe/slide de letra: texto livre; "label" identifica coro/estrofe. */
export type LyricSlide = { label?: string; text: string };

type Timestamps = { created_at: string };

export type Profile = Timestamps & {
  id: string;
  full_name: string;
  roles: AppRole[];
  department: string | null;
  departments: string[];
  church_title: string | null;
};

export type Announcement = Timestamps & {
  id: string;
  title: string;
  description: string | null;
  event_date: string | null;
  event_time: string | null;
  theme: string | null;
  preacher: string | null;
  singers: string | null;
  poster_url: string | null;
  is_festivity: boolean;
  gallery_url: string | null;
  reels_url: string | null;
  department: string | null;
  show_on_mural?: boolean;
  show_on_pulpit?: boolean;
  created_by: string | null;
  updated_at: string;
};

export type MediaRequest = Timestamps & {
  id: string;
  department: string;
  event_name: string;
  event_date: string;
  event_time: string;
  kind?: "festividade" | "evento";
  location?: string | null;
  publish_on_mural?: boolean;
  read_on_pulpit?: boolean;
  theme: string | null;
  verse: string | null;
  confirmed_names: string | null;
  formats: MediaFormat[];
  notes: string | null;
  is_urgent: boolean;
  urgency_reason: string | null;
  urgency_accepted: boolean | null;
  status: MediaRequestStatus;
  preview_url: string | null;
  final_url: string | null;
  leader_approved_at: string | null;
  leader_feedback: string | null;
  requester_id: string;
  updated_at: string;
};

export type MediaAvailability = Timestamps & {
  id: string;
  weekday: number;
  start_time: string;
  end_time: string;
  slot_minutes: number;
  booking_types: BookingType[];
  is_active: boolean;
  created_by: string | null;
};

export type MediaBooking = Timestamps & {
  id: string;
  booking_type: BookingType;
  starts_at: string;
  ends_at: string;
  department: string;
  purpose: string;
  status: BookingStatus;
  requester_id: string;
};

export type Congregation = Timestamps & { id: string; name: string };

export type Visitor = Timestamps & {
  id: string;
  service_date: string;
  names: string;
  children: string | null;
  has_congregation: boolean;
  congregation_name: string | null;
  is_invited: boolean;
  invited_by: string | null;
  city: string | null;
  presented: boolean;
  presented_at: string | null;
  created_by: string | null;
};

export type BibleVerse = {
  id: number;
  book_order: number;
  book_abbrev: string;
  book_name_pt: string;
  book_name_es: string;
  chapter: number;
  verse: number;
  text_arc_pt: string;
  text_rvr_es: string | null;
};

export type HarpaHymn = {
  number: number;
  title_pt: string;
  title_es: string | null;
  verses_pt: LyricSlide[];
  verses_es: LyricSlide[] | null;
  updated_by: string | null;
  updated_at: string;
};

export type Song = Timestamps & {
  id: string;
  title: string;
  artist: string | null;
  lyrics_slides: LyricSlide[];
  created_by: string | null;
  updated_at: string;
};

export type ServiceSetlistItem = Timestamps & {
  id: string;
  service_date: string;
  department: string;
  song_id: string | null;
  harpa_number: number | null;
  custom_title: string | null;
  accompaniment_type: AccompanimentType;
  playback_url: string | null;
  order_index: number;
  service_schedule_id: string | null;
  notes: string | null;
  created_by: string | null;
};

export type ProjectionBackground = Timestamps & {
  id: string;
  title: string;
  category: BackgroundCategory;
  media_type: BackgroundMediaType;
  image_url: string;
  overlay_opacity: number;
  is_default: boolean;
  is_active: boolean;
  created_by: string | null;
};

export type CalendarEvent = Timestamps & {
  id: string;
  title: string;
  department: string;
  event_date: string;
  shift: DayShift;
  description: string | null;
  status: CalendarStatus;
  requester_id: string;
  start_time: string | null;
  visibility: "all" | "departments";
  visible_to: string[];
  admin_note: string | null;
  reviewed_at: string | null;
  updated_at: string;
};

export type AdminRequest = Timestamps & {
  id: string;
  requester_id: string;
  department: string;
  category: string;
  title: string;
  details: string;
  requested_date: string | null;
  status: RequestStatus;
  admin_notes: string | null;
  updated_at: string;
};

export type AdminRequestNote = Timestamps & {
  id: string;
  request_id: string;
  author_id: string | null;
  note: string | null;
  from_status: RequestStatus | null;
  to_status: RequestStatus | null;
};

export type ServiceSchedule = {
  id: string;
  name: string;
  department: string | null;
  /** 0 = domingo … 6 = sábado */
  weekday: number;
  /** null = toda semana; 1..5 = só na Nª semana do mês */
  week_of_month: number | null;
  start_time: string;
  banner_url: string | null;
  description: string | null;
  active: boolean;
  sort: number;
  /** Departamentos que enviam louvores para este culto (lembrete na véspera). */
  setlist_departments?: string[];
};

export type ServiceBannerChange = {
  id: string;
  schedule_id: string;
  starts_on: string;
  only_that_day: boolean;
  banner_url: string | null;
  cancelled: boolean;
  note: string | null;
  created_at: string;
};

export type MuralRequestStatus = "pending" | "published" | "dismissed";

export type MuralRequest = {
  id: string;
  title: string;
  details: string;
  event_date: string | null;
  event_time: string | null;
  image_url: string | null;
  status: MuralRequestStatus;
  media_note: string | null;
  announcement_id: string | null;
  read_on_pulpit?: boolean;
  show_on_mural?: boolean;
  department?: string | null;
  requester_id: string;
  handled_by: string | null;
  created_at: string;
  updated_at: string;
};

export type ConvertDecision = "accepted" | "reconciled";
export type ConvertStatus = "new" | "following" | "integrated" | "no_contact";

export type NewConvert = {
  id: string;
  service_date: string;
  full_name: string;
  phone: string | null;
  decision: ConvertDecision;
  neighborhood: string | null;
  city: string | null;
  wants_visit: boolean;
  prayer_request: string | null;
  status: ConvertStatus;
  followup_notes: string | null;
  registered_by: string | null;
  created_at: string;
  updated_at: string;
};

export type SecretaryMessageStatus = "open" | "answered" | "closed";

export type SecretaryMessage = {
  id: string;
  requester_id: string;
  full_name: string;
  phone: string;
  topic: string;
  message: string;
  status: SecretaryMessageStatus;
  reply: string | null;
  replied_by: string | null;
  replied_at: string | null;
  created_at: string;
  updated_at: string;
};
