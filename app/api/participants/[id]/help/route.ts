import { prisma } from '@/lib/prisma'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const { needsHelp } = body as { needsHelp?: boolean }

  if (typeof needsHelp !== 'boolean') {
    return Response.json({ error: 'needsHelp must be a boolean' }, { status: 400 })
  }

  try {
    await prisma.participant.update({
      where: { id },
      data: { needsHelp },
    })
    return Response.json({ ok: true })
  } catch {
    return Response.json({ error: 'Participant not found' }, { status: 404 })
  }
}
