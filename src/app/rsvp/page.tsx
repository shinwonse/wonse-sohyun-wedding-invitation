import type { Metadata } from "next";

import { RsvpBoard } from "./board";

export const metadata: Metadata = { title: "참석 응답" };

/** The couple's view of the 참석 의사 answers. Not linked from the invitation; opens with their key. */
export default function RsvpPage() {
  return <RsvpBoard />;
}
