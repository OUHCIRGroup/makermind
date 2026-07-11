import { prisma } from '@/lib/prisma'

type Phase = 'BRAINSTORM' | 'DESIGN' | 'MAKE' | 'TEST'

function escapeCSV(value: string | null | undefined): string {
  if (value === null || value === undefined) return ''
  const str = String(value)
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return '"' + str.replace(/"/g, '""') + '"'
  }
  return str
}

function formatTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  )
}

function phaseForUserMessageCount(count: number): Phase {
  if (count <= 2) return 'BRAINSTORM'
  if (count <= 5) return 'DESIGN'
  if (count <= 10) return 'MAKE'
  return 'TEST'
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
        activity: { select: { title: true, category: true } },
        librarian: { select: { libraryName: true, username: true } },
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
      return new Response('Session not found', {
        status: 404,
        headers: { 'Content-Type': 'text/plain' },
      })
    }

    const rows: string[] = []
    rows.push(
      [
        'session_code',
        'library_name',
        'activity_title',
        'activity_category',
        'participant_code',
        'participant_role',
        'message_index',
        'sender',
        'message_content',
        'timestamp',
        'phase',
      ].join(','),
    )

    for (const participant of session.participants) {
      let userMessageCount = 0
      let currentPhase: Phase = 'BRAINSTORM'

      participant.messages.forEach((msg, index) => {
        const isUser = msg.role === 'user'
        const sender = isUser ? participant.participantCode : 'Sparky'

        if (isUser) {
          currentPhase = phaseForUserMessageCount(userMessageCount)
          userMessageCount += 1
        }

        rows.push(
          [
            escapeCSV(session.code),
            escapeCSV(session.librarian.libraryName),
            escapeCSV(session.activity?.title),
            escapeCSV(session.activity?.category),
            escapeCSV(participant.participantCode),
            escapeCSV(participant.role),
            escapeCSV(String(index)),
            escapeCSV(sender),
            escapeCSV(msg.content),
            escapeCSV(formatTimestamp(msg.timestamp)),
            escapeCSV(currentPhase),
          ].join(','),
        )
      })
    }

    const csv = rows.join('\n')

    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="session-${code}-data.csv"`,
      },
    })
  } catch {
    return new Response('Export failed', {
      status: 500,
      headers: { 'Content-Type': 'text/plain' },
    })
  }
}
