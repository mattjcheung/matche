"use client";

import { usePathname } from "next/navigation";
import { PageSkeleton } from "@/components/PageSkeleton";

const PUBLIC_PAGES = ["/", "/how-it-works", "/about", "/contact"];

/** The app skeleton would flash the wrong layout on the public pages, so they load without one. */
export default function Loading() {
  return PUBLIC_PAGES.includes(usePathname()) ? null : <PageSkeleton />;
}
