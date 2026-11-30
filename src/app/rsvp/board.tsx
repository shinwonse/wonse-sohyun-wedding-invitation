"use client";

import { Lock, RotateCw } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { fieldClass, passwordProps } from "@/components/invitation/sheet-form";
import { TemplateButton } from "@/components/invitation/template-button";
import { Input } from "@/components/ui/input";
import type { RsvpResponse } from "@/lib/rsvp-store";
import { cn } from "@/lib/utils";

/** The key, remembered on this phone so the couple doesn't type it every time. */
const KEY_STORAGE = "rsvp-key";
const FILTERS = ["전체", "신랑측", "신부측"] as const;

function savedKey() {
  try {
    return localStorage.getItem(KEY_STORAGE);
  } catch {
    return null;
  }
}

function saveKey(key: string | null) {
  try {
    if (key) localStorage.setItem(KEY_STORAGE, key);
    else localStorage.removeItem(KEY_STORAGE);
  } catch {}
}

class WrongKey extends Error {}

async function fetchResponses(key: string): Promise<RsvpResponse[]> {
  const res = await fetch("/api/rsvp/list", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key }) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 403) throw new WrongKey(data.error ?? "열쇠가 맞지 않아요.");
  if (!res.ok) throw new Error(data.error ?? "불러오지 못했어요.");
  return data.responses;
}

/** One answer per guest: the newest from the same side and name (answering again is how a guest changes it). */
function latestPerGuest(responses: RsvpResponse[]) {
  const seen = new Set<string>();
  return responses.filter((r) => {
    const guest = `${r.side}:${r.name}`;
    if (seen.has(guest)) return false;
    seen.add(guest);
    return true;
  });
}

const people = (responses: RsvpResponse[]) => responses.reduce((n, r) => n + (r.partySize ?? 0), 0);

function formatTime(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}.${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-[12px] border border-line bg-white/40 px-4 py-3">
      <p className="text-[13px] text-ink-muted">{label}</p>
      <p className="mt-0.5 text-[22px] leading-8">{value}</p>
      {note ? <p className="text-[12px] text-ink-muted">{note}</p> : null}
    </div>
  );
}

/** The couple's view of the 참석 의사 answers: headcount and meals up top, every answer below. */
export function RsvpBoard() {
  const [responses, setResponses] = useState<RsvpResponse[] | null>(null);
  const [pending, setPending] = useState(false);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("전체");

  async function load(key: string) {
    setPending(true);
    try {
      setResponses(await fetchResponses(key));
      saveKey(key);
    } catch (err) {
      if (err instanceof WrongKey) {
        saveKey(null);
        setResponses(null);
      }
      toast(err instanceof Error ? err.message : "불러오지 못했어요.");
    } finally {
      setPending(false);
    }
  }

  /** Trying the remembered key, so the lock screen doesn't flash up first. */
  const [booting, setBooting] = useState(true);
  useEffect(() => {
    const key = savedKey();
    (key ? fetchResponses(key).then(setResponses, () => saveKey(null)) : Promise.resolve()).finally(() => setBooting(false));
  }, []);

  function unlock(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    load(String(new FormData(e.currentTarget).get("key")));
  }

  if (booting) return <main className="min-h-dvh bg-paper" />;

  if (!responses) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center bg-paper px-6 font-myeongjo tracking-[-0.04em] text-ink">
        <h1 className="text-center text-[20px]">참석 응답</h1>
        <p className="mt-1 text-center text-[14px] text-ink-muted">두 사람만 아는 열쇠를 입력해 주세요.</p>
        <form onSubmit={unlock} className="mt-6 flex flex-col gap-3">
          <Input name="key" {...passwordProps} required aria-label="열쇠" enterKeyHint="go" className={fieldClass} />
          <TemplateButton tone="dark" type="submit" disabled={pending}>
            {pending ? "여는 중…" : "열기"}
          </TemplateButton>
        </form>
      </main>
    );
  }

  const guests = latestPerGuest(responses);
  const shown = filter === "전체" ? guests : guests.filter((r) => r.side === filter);
  const coming = shown.filter((r) => r.attending);

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[430px] bg-paper px-4 pt-6 pb-12 font-myeongjo tracking-[-0.04em] text-ink">
      <header className="flex items-center justify-between">
        <h1 className="text-[20px]">참석 응답</h1>
        <div className="flex">
          <button
            type="button"
            aria-label="새로고침"
            disabled={pending}
            onClick={() => load(savedKey() ?? "")}
            className="grid size-10 place-items-center"
          >
            <RotateCw className={cn("size-5", pending && "animate-spin")} strokeWidth={1.6} />
          </button>
          <button
            type="button"
            aria-label="잠그기"
            onClick={() => {
              saveKey(null);
              setResponses(null);
            }}
            className="grid size-10 place-items-center"
          >
            <Lock className="size-5" strokeWidth={1.6} />
          </button>
        </div>
      </header>

      <div className="mt-4 flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              "h-9 flex-1 rounded-full border border-line-strong text-[14px] transition-colors",
              filter === f ? "border-ink bg-ink text-paper" : "bg-white/60",
            )}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Stat label="참석 인원" value={`${people(coming)}명`} note={`${coming.length}팀`} />
        <Stat
          label="식사 예정"
          value={`${people(coming.filter((r) => r.meal === "예정"))}명`}
          note={`미정·무응답 ${people(coming.filter((r) => r.meal !== "예정" && r.meal !== "안 함"))}명 · 안 함 ${people(coming.filter((r) => r.meal === "안 함"))}명`}
        />
        <Stat label="불참" value={`${shown.length - coming.length}팀`} />
        <Stat label="응답" value={`${shown.length}건`} />
      </div>

      {shown.length ? (
        <ul className="mt-6 flex flex-col gap-2">
          {shown.map((r) => (
            <li key={r.id} className="rounded-[12px] border border-line bg-white/40 px-4 py-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[15px] font-bold">
                  {r.name} <span className="text-[12px] font-normal text-ink-muted">{r.side}</span>
                </p>
                <time dateTime={r.createdAt} className="shrink-0 text-[12px] text-ink-muted">
                  {formatTime(r.createdAt)}
                </time>
              </div>
              <p className={cn("mt-1 text-[14px]", !r.attending && "text-ink-muted")}>
                {r.attending ? `참석 · ${r.partySize}명 · 식사 ${r.meal ?? "무응답"}` : "불참"}
              </p>
              {r.message ? <p className="mt-1.5 text-[14px] leading-[22px] break-words whitespace-pre-line text-ink-soft">{r.message}</p> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-16 text-center text-[15px] text-ink-muted">아직 받은 응답이 없어요.</p>
      )}

      <p className="mt-6 text-center text-[12px] leading-[19px] text-ink-muted">
        같은 측·같은 이름으로 다시 보낸 응답은
        <br />
        가장 최근 것만 보여요.
      </p>
    </main>
  );
}
