import { safely } from "@/lib/api";
import { listRsvp } from "@/lib/rsvp-store";

/** The 참석 의사 answers for the couple's /rsvp page. The database checks the key (wedding.rsvp_settings). */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { key?: unknown } | null;
  const key = typeof body?.key === "string" ? body.key : "";
  return safely(async () => {
    const result = await listRsvp(key);
    if (result === "wrong_key") return Response.json({ error: "열쇠가 맞지 않아요." }, { status: 403 });
    return Response.json({ responses: result });
  });
}
