"use client";

import { usePathname } from "next/navigation";
import SiteHeader from "@/components/site-header";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdminArea = pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdminArea) {
    return <>{children}</>;
  }

  return (
    <>
      <SiteHeader />
      <div className="pt-[76px]">{children}</div>
    </>
  );
}
