import { prisma } from '@/lib/prisma'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  try {
    const notes = await prisma.broadcastNote.findMany({
      where: { librarianSessionId: id },
      orderBy: { sentAt: 'desc' },
      select: { id: true, note: true, sentAt: true },
    })
    return Response.json(notes)
  } catch {
    return Response.json({ error: 'Failed to fetch notes' }, { status: 500 })
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const { note, librarianId } = body as { note?: string; librarianId?: string }

  if (!note?.trim() || !librarianId?.trim()) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const session = await prisma.librarianSession.findUnique({ where: { id } })
  if (!session) {
    return Response.json({ error: 'Session not found' }, { status: 404 })
  }
  if (session.librarianId !== librarianId) {
    return Response.json({ error: 'Unauthorized' }, { status: 403 })
  }

  try {
    const broadcast = await prisma.broadcastNote.create({
      data: { note: note.trim(), librarianSessionId: id, librarianId },
      select: { id: true, note: true, sentAt: true },
    })
    return Response.json({ success: true, ...broadcast }, { status: 201 })
  } catch {
    return Response.json({ error: 'Failed to send note' }, { status: 500 })
  }
}
