import "server-only";

import { DbError, rpc } from "./supabase";

/**
 * 참석 의사 answers (wedding.rsvp) in Supabase. Anyone may add one; reading them takes the couple's key,
 * which the database checks (wedding.rsvp_settings).
 */

export type RsvpResponse = {
  id: string;
  side: "신랑측" | "신부측";
  name: string;
  attending: boolean;
  /** Guests including themselves; null when not attending. */
  partySize: number | null;
  meal: "예정" | "안 함" | "미정" | null;
  message: string | null;
  createdAt: string;
};

export async function addRsvp(input: Omit<RsvpResponse, "id" | "createdAt">): Promise<void> {
  await rpc("wedding_rsvp_add", {
    p_side: input.side,
    p_name: input.name,
    p_attending: input.attending,
    p_party_size: input.partySize,
    p_meal: input.meal,
    p_message: input.message,
  });
}

/** Newest first, or "wrong_key". */
export async function listRsvp(key: string): Promise<RsvpResponse[] | "wrong_key"> {
  try {
    const rows = await rpc<(Omit<RsvpResponse, "partySize" | "createdAt"> & { party_size: number | null; created_at: string })[]>(
      "wedding_rsvp_list",
      { p_key: key },
    );
    return rows.map(({ party_size, created_at, ...row }) => ({ ...row, partySize: party_size, createdAt: created_at }));
  } catch (err) {
    if (err instanceof DbError && err.message === "rsvp_wrong_key") return "wrong_key";
    throw err;
  }
}
