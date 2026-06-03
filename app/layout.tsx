import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

const studioName = process.env.NEXT_PUBLIC_STUDIO_NAME || "Jiha Studios";

export const metadata: Metadata = {
  title: `${studioName} — Photography, Content & Podcast Studio`,
  description: "Book a photography, content, or podcast session at Jiha Studios in Ibadan.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground" suppressHydrationWarning>
        {children}
        <Toaster richColors closeButton position="top-right" />
      </body>
    </html>
  );
}
