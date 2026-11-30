"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { invitation } from "@/config/invitation";
import { useWeddingPhase } from "@/lib/use-now";
import { describeWeddingDate } from "@/lib/wedding-date";

import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";
import { blurOnEnter, dismissKeyboard, fieldClass, fullScreenClass, SheetForm, textareaClass } from "./sheet-form";
import { TemplateButton } from "./template-button";

const date = describeWeddingDate(invitation.date);

/** localStorage: "sent" once answered, or the day the guest picked "오늘 하루 보지 않기". */
const STORAGE_KEY = "rsvp";

function popupSnoozed() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "sent" || value === new Date().toDateString();
  } catch {
    return false;
  }
}

function remember(value: string) {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {}
}

/** Scroll events this soon after a touch drag, wheel or key press are the guest's own scrolling. */
const USER_SCROLL_MS = 1000;

/** Radio buttons drawn as toggle chips. Native radios keep `required` and keyboard selection working. */
function Choices({
  legend,
  name,
  options,
  required = false,
  onChange,
}: {
  legend: string;
  name: string;
  options: string[];
  required?: boolean;
  onChange?: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm leading-none font-medium">{legend}</legend>
      <div className="flex gap-2">
        {options.map((option) => (
          <label key={option} className="relative flex-1">
            <input type="radio" name={name} value={option} required={required} onChange={() => onChange?.(option)} className="peer sr-only" />
            <span className="flex h-11 cursor-pointer items-center justify-center rounded-[12px] border border-line-strong bg-white/60 text-[15px] transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50">
              {option}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Mounted fresh each time the modal opens, so a half-filled answer never lingers. */
function RsvpForm({ onSent, onSnooze }: { onSent: () => void; onSnooze?: () => void }) {
  const [attending, setAttending] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    try {
      const res = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "전달하지 못했어요.");
      remember("sent");
      dismissKeyboard();
      onSent();
      toast(attending === "참석" ? "참석 의사가 전달되었어요. 그날 뵙겠습니다!" : "마음 전해주셔서 감사합니다.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "전달하지 못했어요.");
    } finally {
      setPending(false);
    }
  }

  return (
    <SheetForm
      onSubmit={submit}
      submit={
        <>
          <TemplateButton tone="dark" type="submit" disabled={pending}>
            {pending ? "전달 중…" : "전달하기"}
          </TemplateButton>
          {onSnooze ? (
            <button type="button" onClick={onSnooze} className="mt-3 w-full text-[13px] text-ink-muted underline-offset-2 hover:underline">
              오늘 하루 보지 않기
            </button>
          ) : null}
        </>
      }
    >
      {/* scrolls with the fields, so the keyboard leaves them as much room as it can */}
      <DialogDescription className="pt-4 pb-1 text-center text-[14px] leading-[23px] text-ink-soft">
        축하의 마음으로 함께해 주실 모든 분을
        <br />
        귀하게 모실 수 있도록 참석 여부를 알려주세요.
        <span className="mt-3 block text-[13px] leading-[21px] text-ink-muted">
          {date.fullKo}
          <br />
          {invitation.location.venue} {invitation.location.hall}
        </span>
      </DialogDescription>
      <Choices legend="어느 분의 하객이신가요?" name="side" options={["신랑측", "신부측"]} required />
      <Choices legend="참석 여부" name="attending" options={["참석", "불참"]} required onChange={setAttending} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="rsvp-name">성함</Label>
        <Input
          id="rsvp-name"
          name="name"
          required
          maxLength={20}
          autoComplete="name"
          enterKeyHint="done"
          onKeyDown={blurOnEnter}
          className={fieldClass}
        />
      </div>
      {attending === "참석" ? (
        <>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rsvp-party">참석 인원 (본인 포함)</Label>
            <select id="rsvp-party" name="partySize" defaultValue="1" className={`${fieldClass} w-full border px-3`}>
              {Array.from({ length: 10 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}명
                </option>
              ))}
            </select>
          </div>
          <Choices legend="식사 여부 (선택)" name="meal" options={["예정", "안 함", "미정"]} />
        </>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="rsvp-message">전달 사항 (선택)</Label>
        <Textarea
          id="rsvp-message"
          name="message"
          maxLength={300}
          rows={4}
          placeholder="두 사람에게 전하고 싶은 말이나 미리 알려주실 내용"
          className={`${textareaClass} placeholder:text-[14px]`}
        />
      </div>
    </SheetForm>
  );
}

/**
 * 참석 의사 전달: a section with a button, plus the same full-screen form popping up once the guest has
 * scrolled halfway down themselves. It pops up at most once a visit (not at all if they already opened it),
 * and stops after they answer, for the day after "오늘 하루 보지 않기", and once the wedding starts.
 */
export function Rsvp() {
  const phase = useWeddingPhase();
  const [open, setOpen] = useState(false);
  /** Opened by the scroll popup (offers "오늘 하루 보지 않기") rather than the button. */
  const [popup, setPopup] = useState(false);
  /** The form has been opened this visit, one way or the other. */
  const offered = useRef(false);

  function show(fromPopup: boolean) {
    offered.current = true;
    setPopup(fromPopup);
    setOpen(true);
    // a history entry for the modal, so Android's back button closes it instead of leaving the invitation
    history.pushState({ rsvp: true }, "");
  }

  function close() {
    setOpen(false);
    if (history.state?.rsvp) history.back();
  }

  useEffect(() => {
    const onPopState = () => setOpen(false);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (Date.now() >= new Date(invitation.date).getTime()) return;
    // A jump (a hero notification heading for the guestbook, scroll restored on reload) isn't the guest
    // scrolling: popping up then would stop them short of where they were going.
    let lastInput = 0;
    const onInput = () => {
      lastInput = Date.now();
    };
    const onScroll = () => {
      if (offered.current) return stop();
      if (Date.now() - lastInput > USER_SCROLL_MS) return;
      if (window.scrollY < (document.documentElement.scrollHeight - window.innerHeight) / 2) return;
      // never on top of another sheet or the photo viewer; try again on the next scroll
      if (document.querySelector('[role="dialog"]')) return;
      stop();
      if (!popupSnoozed()) show(true);
    };
    const inputs = ["touchmove", "wheel", "keydown"] as const;
    function stop() {
      window.removeEventListener("scroll", onScroll);
      inputs.forEach((type) => window.removeEventListener(type, onInput));
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    inputs.forEach((type) => window.addEventListener(type, onInput, { passive: true }));
    return stop;
  }, []);

  if (phase && phase.kind !== "upcoming" && phase.kind !== "today") return null;

  return (
    <Reveal aria-label="참석 의사 전달" className="flex flex-col items-center px-4 py-12">
      <SectionHeading label="RSVP" title="참석 의사 전달" />
      <p className="mt-4 text-center text-[15px] leading-[27px] text-ink-soft">
        축하의 마음으로 함께해 주실 모든 분을
        <br />
        귀하게 모실 수 있도록 참석 여부를 알려주세요.
      </p>
      <TemplateButton className="mt-6" onClick={() => show(false)}>
        참석 의사 전달하기
      </TemplateButton>

      <Dialog open={open} onOpenChange={(next) => !next && close()}>
        <DialogContent
          data-fullscreen
          showCloseButton={false}
          className={fullScreenClass}
          // focus the modal itself, not the close button (a popup that just appeared shouldn't light up a focus ring)
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
        >
          <header className="relative flex h-14 shrink-0 items-center justify-center border-b border-line">
            <DialogTitle className="text-[17px] font-normal">참석 의사 전달</DialogTitle>
            <DialogClose className="absolute top-2 right-2 grid size-10 place-items-center text-ink" aria-label="닫기">
              <X className="size-5" strokeWidth={1.6} />
            </DialogClose>
          </header>
          <RsvpForm
            onSent={close}
            onSnooze={
              popup
                ? () => {
                    remember(new Date().toDateString());
                    close();
                  }
                : undefined
            }
          />
        </DialogContent>
      </Dialog>
    </Reveal>
  );
}
