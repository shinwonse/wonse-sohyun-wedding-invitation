import { safely } from "@/lib/api";
import { rpc } from "@/lib/supabase";

const SIDES = ["신랑측", "신부측"];
const MEALS = ["예정", "안 함", "미정"];
const MAX_NAME = 20;
const MAX_PARTY = 10;
const MAX_MESSAGE = 300;

/**
 * Saves one 참석 의사 answer. Side, attendance and name are required; party size comes with "참석";
 * meal and message are optional. Responses are read in the Supabase dashboard (wedding.rsvp).
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const side = String(body?.side ?? "");
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const attending = body?.attending === "참석";
  const partySize = Number(body?.partySize);
  const meal = String(body?.meal ?? "");
  const message = typeof body?.message === "string" ? body.message.trim() : "";

  if (!SIDES.includes(side)) return Response.json({ error: "신랑측·신부측을 선택해 주세요." }, { status: 400 });
  if (!attending && body?.attending !== "불참") return Response.json({ error: "참석 여부를 선택해 주세요." }, { status: 400 });
  if (!name || name.length > MAX_NAME) return Response.json({ error: `성함은 1~${MAX_NAME}자로 입력해 주세요.` }, { status: 400 });
  if (attending && !(Number.isInteger(partySize) && partySize >= 1 && partySize <= MAX_PARTY)) {
    return Response.json({ error: `인원은 1~${MAX_PARTY}명으로 선택해 주세요.` }, { status: 400 });
  }
  if (attending && meal && !MEALS.includes(meal)) return Response.json({ error: "식사 여부를 다시 선택해 주세요." }, { status: 400 });
  if (message.length > MAX_MESSAGE) return Response.json({ error: `전달 사항은 ${MAX_MESSAGE}자까지 쓸 수 있어요.` }, { status: 400 });

  return safely(async () => {
    await rpc("wedding_rsvp_add", {
      p_side: side,
      p_name: name,
      p_attending: attending,
      p_party_size: attending ? partySize : null,
      p_meal: attending && meal ? meal : null,
      p_message: message || null,
    });
    return Response.json({ ok: true }, { status: 201 });
  });
}
