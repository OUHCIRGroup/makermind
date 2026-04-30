import { prisma } from '@/lib/prisma'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  const session = await prisma.librarianSession.findUnique({ where: { id } })
  if (!session) {
    return Response.json({ error: 'Session not found' }, { status: 404 })
  }

  try {
    const updated = await prisma.librarianSession.update({
      where: { id },
      data: { status: 'CLOSED', closedAt: new Date() },
      select: {
        id: true,
        code: true,
        status: true,
        createdAt: true,
        closedAt: true,
      },
    })
    return Response.json(updated)
  } catch {
    return Response.json({ error: 'Failed to close session' }, { status: 500 })
  }
}
