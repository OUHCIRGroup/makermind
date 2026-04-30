import { prisma } from '@/lib/prisma'

const VALID_ROLES = ['CHILD', 'CAREGIVER'] as const
type JoinRole = (typeof VALID_ROLES)[number]

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const { code, role } = body as { code?: string; role?: string }

  if (!code?.trim() || !role || !VALID_ROLES.includes(role as JoinRole)) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const librarianSession = await prisma.librarianSession.findFirst({
    where: { code: code.trim(), status: 'ACTIVE' },
    include: {
      activity: { select: { id: true, title: true } },
      librarian: { select: { libraryName: true } },
    },
  })

  if (!librarianSession) {
    return Response.json(
      { error: 'Invalid or expired session code' },
      { status: 404 },
    )
  }

  const prefix = role === 'CHILD' ? 'KID' : 'CGV'
  let participantCode: string | null = null

  for (let attempt = 0; attempt < 10; attempt++) {
    const digits = String(Math.floor(Math.random() * 9000) + 1000)
    const candidate = `${prefix}-${digits}`
    const existing = await prisma.participant.findUnique({
      where: { participantCode: candidate },
    })
    if (!existing) {
      participantCode = candidate
      break
    }
  }

  if (!participantCode) {
    return Response.json(
      { error: 'Could not generate a unique participant code' },
      { status: 500 },
    )
  }

  try {
    const participant = await prisma.participant.create({
      data: {
        participantCode,
        role,
        librarianSessionId: librarianSession.id,
      },
    })

    return Response.json({
      id: participant.id,
      participantCode: participant.participantCode,
      librarianSessionId: librarianSession.id,
      activityId: librarianSession.activityId ?? null,
      activityTitle: librarianSession.activity?.title ?? null,
      libraryName: librarianSession.librarian.libraryName,
    })
  } catch {
    return Response.json({ error: 'Failed to join session' }, { status: 500 })
  }
}
