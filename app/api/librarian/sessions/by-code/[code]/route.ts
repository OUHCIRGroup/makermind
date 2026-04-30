import { prisma } from '@/lib/prisma'

function computeStarCount(messages: { role: string; content: string }[]): number {
  const validCount = messages.filter((msg, i) => {
    if (msg.role !== 'user') return false
    const next = messages[i + 1]
    return next?.role === 'assistant' && !next.content.startsWith("I'm not allowed to answer that!")
  }).length
  if (validCount >= 12) return 5
  if (validCount >= 8) return 4
  if (validCount >= 5) return 3
  if (validCount >= 3) return 2
  if (validCount >= 1) return 1
  return 0
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params

  try {
    const session = await prisma.librarianSession.findFirst({
      where: { code },
      include: {
        activity: { select: { id: true, title: true, category: true } },
        participants: {
          orderBy: { createdAt: 'asc' },
          include: {
            messages: {
              orderBy: { timestamp: 'asc' },
              select: { role: true, content: true, timestamp: true },
            },
          },
        },
      },
    })

    if (!session) {
      return Response.json({ error: 'Session not found' }, { status: 404 })
    }

    return Response.json({
      id: session.id,
      code: session.code,
      status: session.status,
      createdAt: session.createdAt,
      closedAt: session.closedAt,
      activity: session.activity ?? null,
      participants: session.participants.map((p: (typeof session.participants)[number]) => ({
        id: p.id,
        participantCode: p.participantCode,
        role: p.role,
        createdAt: p.createdAt,
        messageCount: p.messages.filter((m: (typeof p.messages)[number]) => m.role === 'user').length,
        lastMessageAt: p.messages.at(-1)?.timestamp ?? null,
        starCount: computeStarCount(p.messages),
        needsHelp: p.needsHelp,
      })),
    })
  } catch {
    return Response.json({ error: 'Failed to fetch session' }, { status: 500 })
  }
}
