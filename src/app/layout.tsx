import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";

import { Toaster } from "@/components/ui/sonner";
import { invitation } from "@/config/invitation";

import { InvitationFonts } from "./invitation-fonts";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  metadataBase: new URL(invitation.meta.siteUrl),
  title: invitation.meta.title,
  description: invitation.meta.description,
  openGraph: {
    type: "website",
    title: invitation.meta.title,
    description: invitation.meta.description,
    images: [{ url: invitation.meta.ogImage, ...invitation.meta.ogImageSize }],
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: invitation.theme.heroBackground,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={inter.variable}>
      <body>
        {children}
        <Toaster position="bottom-center" />
        <InvitationFonts />
      </body>
    </html>
  );
}
