import { prisma } from '@/lib/prisma'

const VALID_ROLES = ['CHILD', 'CAREGIVER', 'LIBRARIAN'] as const

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid role' }, { status: 400 })
  }

  const { role, name } = body as { role?: string; name?: string }

  if (!role || !VALID_ROLES.includes(role as (typeof VALID_ROLES)[number])) {
    return Response.json({ error: 'Invalid role' }, { status: 400 })
  }

  try {
    const session = await prisma.session.create({
      data: { role, name: name ?? null },
    })
    return Response.json(session, { status: 201 })
  } catch {
    return Response.json({ error: 'Failed to create session' }, { status: 500 })
  }
}
