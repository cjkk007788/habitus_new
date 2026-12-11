export type ItemCategory = "movie" | "book" | "music";

export type Profile = {
  id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  created_at: string;
};

export type Item = {
  id: string;
  user_id: string;
  category: ItemCategory;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  comment: string | null;
  external_id: string | null;
  position: number;
  created_at: string;
};
