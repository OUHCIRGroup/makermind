'use client'

import { usePathname } from 'next/navigation'

export default function ConditionalFooter() {
  const pathname = usePathname()
  if (pathname === '/' || pathname.startsWith('/session')) return null

  return (
    <footer className="border-t border-gray-100 py-6 text-center text-sm text-gray-400">
      MakerMind — AI Learning for Young Makers &nbsp;·&nbsp; {new Date().getFullYear()}
    </footer>
  )
}
