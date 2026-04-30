import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const { librarianId, activityId } = body as {
    librarianId?: string
    activityId?: string
  }

  if (!librarianId?.trim()) {
    return Response.json({ error: 'librarianId is required' }, { status: 400 })
  }

  if (!activityId?.trim()) {
    return Response.json({ error: 'Activity is required' }, { status: 400 })
  }

  let code: string | null = null
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = String(Math.floor(Math.random() * 9000) + 1000)
    const existing = await prisma.librarianSession.findFirst({
      where: { code: candidate, status: 'ACTIVE' },
    })
    if (!existing) {
      code = candidate
      break
    }
  }

  if (!code) {
    return Response.json({ error: 'Could not generate a unique session code' }, { status: 500 })
  }

  try {
    const session = await prisma.librarianSession.create({
      data: {
        code,
        librarianId,
        activityId: activityId ?? null,
        status: 'ACTIVE',
      },
      select: {
        id: true,
        code: true,
        librarianId: true,
        activityId: true,
        status: true,
        createdAt: true,
      },
    })
    return Response.json(session, { status: 201 })
  } catch {
    return Response.json({ error: 'Failed to create session' }, { status: 500 })
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const librarianId = searchParams.get('librarianId')

  if (!librarianId) {
    return Response.json({ error: 'librarianId is required' }, { status: 400 })
  }

  try {
    const sessions = await prisma.librarianSession.findMany({
      where: { librarianId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        code: true,
        status: true,
        createdAt: true,
        closedAt: true,
        activity: {
          select: { id: true, title: true, category: true },
        },
        _count: { select: { participants: true } },
      },
    })

    const result = sessions.map((s: (typeof sessions)[number]) => ({
      id: s.id,
      code: s.code,
      status: s.status,
      createdAt: s.createdAt,
      closedAt: s.closedAt,
      activity: s.activity ?? null,
      participantCount: s._count.participants,
    }))

    return Response.json(result)
  } catch {
    return Response.json({ error: 'Failed to fetch sessions' }, { status: 500 })
  }
}
