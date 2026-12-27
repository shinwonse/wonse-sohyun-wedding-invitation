"use client";

import dynamic from "next/dynamic";

// The cover uses Inter. Load the Korean unicode-range stylesheets after the first paint.
export const InvitationFonts = dynamic(() => import("./body-fonts"), { ssr: false });
