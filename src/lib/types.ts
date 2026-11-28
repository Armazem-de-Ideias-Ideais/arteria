export type VenueLite = {
  id: string;
  slug: string;
  name: string;
  neighborhood: string;
  address: string;
  city: string;
  state: string;
  lat: number | null;
  lng: number | null;
};

export type ArtistLite = { id: string; slug: string; name: string; kind: string; kind_en: string | null; avatar_url: string | null };

export type EventRow = {
  id: string;
  slug: string;
  created_by: string | null;
  title: string;
  title_en: string | null;
  description: string;
  description_en: string | null;
  category: string;
  venue_id: string | null;
  place_name: string | null;
  place_address: string | null;
  lat: number | null;
  lng: number | null;
  city: string;
  state: string;
  starts_at: string;
  ends_at: string;
  daily_until: string | null;
  price_kind: "free" | "paid" | "contrib";
  price: number;
  ticket_url: string | null;
  access: string[];
  cover_url: string | null;
  going_count: number;
  saves_count: number;
  views: number;
  status: "published" | "canceled" | "hidden";
  is_demo: boolean;
  created_at: string;
  venue: VenueLite | null;
  artists: ArtistLite[];
};

export type Artist = {
  id: string;
  slug: string;
  owner_id: string | null;
  name: string;
  kind: string;
  kind_en: string | null;
  bio: string;
  bio_en: string | null;
  city: string;
  state: string;
  categories: string[];
  avatar_url: string | null;
  instagram: string | null;
  followers_count: number;
  is_demo: boolean;
};

export type Venue = Omit<Artist, "categories" | "avatar_url"> & {
  address: string;
  neighborhood: string;
  lat: number | null;
  lng: number | null;
  real_place: boolean;
};

export type Profile = {
  id: string;
  name: string;
  role: "public" | "artist" | "venue";
  lang: "pt" | "en";
  notif_follow: boolean;
  notif_remind: boolean;
  is_admin: boolean;
};
