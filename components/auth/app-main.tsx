"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function AppMain({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/login";

  return (
    <main
      className={cn(
        "flex-1 min-w-0 min-h-screen overflow-y-auto",
        !isLoginPage && "pt-14 lg:pt-0"
      )}
    >
      {children}
    </main>
  );
}
