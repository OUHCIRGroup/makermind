'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

type Role = 'CHILD' | 'CAREGIVER' | 'LIBRARIAN'

const BADGE: Record<Role, string> = {
  CHILD:     'bg-green-100 text-green-700 border-green-200',
  CAREGIVER: 'bg-blue-100 text-blue-700 border-blue-200',
  LIBRARIAN: 'bg-violet-100 text-violet-700 border-violet-200',
}

const DEFAULT_LABEL: Record<Role, string> = {
  CHILD:     '👦 Kid Mode',
  CAREGIVER: '🤗 Caregiver',
  LIBRARIAN: '📚 Librarian',
}

export default function RoleIndicator() {
  const router = useRouter()
  const [role, setRole] = useState<Role | null>(null)
  const [label, setLabel] = useState('')

  useEffect(() => {
    const stored = localStorage.getItem('mm_role') as Role | null
    if (!stored || !(stored in BADGE)) return
    setRole(stored)

    if (stored === 'LIBRARIAN') {
      try {
        const raw = localStorage.getItem('mm_librarian')
        const lib = raw ? (JSON.parse(raw) as { libraryName?: string }) : null
        setLabel(lib?.libraryName ? `📚 ${lib.libraryName}` : DEFAULT_LABEL.LIBRARIAN)
      } catch {
        setLabel(DEFAULT_LABEL.LIBRARIAN)
      }
    } else {
      setLabel(DEFAULT_LABEL[stored])
    }
  }, [])

  if (!role) return null

  function handleSwitch() {
    localStorage.removeItem('mm_role')
    localStorage.removeItem('mm_activity')
    localStorage.removeItem('mm_librarian')
    setRole(null)
    router.push('/')
  }

  return (
    <div className="flex items-center gap-2 min-w-0">
      <span
        className={`px-3 py-1 rounded-full text-sm font-bold border whitespace-nowrap overflow-hidden text-ellipsis max-w-[200px] ${BADGE[role]}`}
        title={label}
      >
        {label}
      </span>
      <button
        onClick={handleSwitch}
        className="shrink-0 text-sm text-gray-400 hover:text-gray-700 font-medium transition-colors"
      >
        Switch Role
      </button>
    </div>
  )
}
