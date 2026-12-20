import type { Metadata } from "next";
import { Suspense } from "react";
import { SidebarWrapper } from "@/components/auth/sidebar-wrapper";
import { AppMain } from "@/components/auth/app-main";
import "./globals.css";

export const metadata: Metadata = {
  title: "PTP - Connect",
  description: "Real-time overview of your generator fleet & rental business",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex bg-[#f8fafc] text-slate-900 antialiased">
        <Suspense fallback={null}>
          <SidebarWrapper />
        </Suspense>
        <AppMain>{children}</AppMain>
      </body>
    </html>
  );
}
