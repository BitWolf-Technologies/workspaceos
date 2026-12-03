import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "./globals.css";
import './readability.css';
import { Providers } from "@/components/providers";
export const metadata: Metadata = {
  title: "WorkspaceOS — Your business, in sync",
  description:
    "A secure multi-tenant workspace. A demonstration developed by BIT-WOLF.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
