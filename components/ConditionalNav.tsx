"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import RoleIndicator from "@/components/RoleIndicator";

function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="px-4 py-2 rounded-lg text-base font-semibold text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
    >
      {children}
    </Link>
  );
}

export default function ConditionalNav() {
  const pathname = usePathname();
  if (pathname === "/" || pathname.startsWith("/session")) return null;

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="flex items-center gap-2 text-xl font-extrabold text-gray-800 hover:text-gray-600 transition-colors shrink-0"
        >
          <span aria-hidden="true">🧸</span>
          MakerMind
        </Link>

        <div className="hidden sm:flex items-center gap-1">
          <NavLink href="/">Home</NavLink>
          <NavLink href="/activities">Activities</NavLink>
          <NavLink href="/session">Chat</NavLink>
        </div>

        <RoleIndicator />
      </div>
    </nav>
  );
}
