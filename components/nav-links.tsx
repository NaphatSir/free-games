"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "เกมฟรี", shortLabel: "เกมฟรี" },
  { href: "/guide", label: "วิธีรับเกม", shortLabel: "วิธีรับ" },
  { href: "/settings", label: "ตั้งค่าแจ้งเตือน", shortLabel: "ตั้งค่า" },
] as const;

export function NavLinks() {
  const pathname = usePathname();

  return (
    <nav aria-label="เมนูหลัก" className="flex items-center gap-0.5 sm:gap-1">
      {LINKS.map((link) => {
        const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium transition sm:px-3 sm:text-sm ${
              active
                ? "bg-white/[0.08] text-zinc-50 ring-1 ring-white/[0.1]"
                : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
            }`}
          >
            <span className="sm:hidden">{link.shortLabel}</span>
            <span className="hidden sm:inline">{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
