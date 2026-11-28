import type { EventRow } from "./types";

export const EVENT_SELECT =
  "*, venue:venues(id,slug,name,neighborhood,address,city,state,lat,lng), event_artists(artist:artists(id,slug,name,kind,kind_en,avatar_url))";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeEvent(r: any): EventRow {
  const { event_artists, ...rest } = r;
  return {
    ...rest,
    price: Number(rest.price || 0),
    access: rest.access || [],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    artists: (event_artists || []).map((x: any) => x.artist).filter(Boolean),
  };
}
