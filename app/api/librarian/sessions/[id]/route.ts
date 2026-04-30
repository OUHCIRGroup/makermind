import { prisma } from '@/lib/prisma'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  try {
    const session = await prisma.librarianSession.findUnique({
      where: { id },
      include: {
        activity: true,
        librarian: { select: { libraryName: true } },
      },
    })
    if (!session) {
      return Response.json({ error: 'Session not found' }, { status: 404 })
    }
    return Response.json(session)
  } catch {
    return Response.json({ error: 'Failed to fetch session' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  let librarianId: string | undefined
  try {
    const body = await request.json()
    librarianId = body.librarianId
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 })
  }

  if (!librarianId) {
    return Response.json({ error: 'librarianId is required' }, { status: 400 })
  }

  try {
    const session = await prisma.librarianSession.findUnique({ where: { id } })
    if (!session) {
      return Response.json({ error: 'Session not found' }, { status: 404 })
    }
    if (session.librarianId !== librarianId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 })
    }

    await prisma.broadcastNote.deleteMany({ where: { librarianSessionId: id } })
    await prisma.participant.deleteMany({ where: { librarianSessionId: id } })
    await prisma.librarianSession.delete({ where: { id } })

    return Response.json({ success: true })
  } catch {
    return Response.json({ error: 'Failed to delete session' }, { status: 500 })
  }
}
