
export type SelectionSession = {
  session_id: string;
  gallery_id: string;
  gallery_name: string;
  selection_limit: number;
  selected_count: number;
  status: "draft" | "submitted";
  expires_at: string | null;
};

export type GalleryPhoto = {
  id: string;
  original_filename: string;
  width: number | null;
  height: number | null;
  thumbnail_url: string | null;
  is_selected: boolean;
};

export type PaginatedResponse<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export type SelectionActionResponse = {
  message: string;
  selected?: boolean;
  selected_count: number;
  selection_limit: number;
};
