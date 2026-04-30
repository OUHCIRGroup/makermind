import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

function toUsername(libraryName: string): string {
  return libraryName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '')
}

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const { libraryName, password } = body as {
    libraryName?: string
    password?: string
  }

  if (!libraryName?.trim() || !password?.trim()) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const username = toUsername(libraryName)
  const email = `${username}@makermind.lib`

  const existing = await prisma.librarian
    .findFirst({ where: { OR: [{ username }, { email }] } })
    .catch(() => null)

  if (existing) {
    return Response.json(
      { error: 'A librarian account for this library already exists' },
      { status: 409 },
    )
  }

  let librarian
  try {
    const passwordHash = await bcrypt.hash(password, 10)
    librarian = await prisma.librarian.create({
      data: { libraryName, username, email, passwordHash },
      select: { id: true, libraryName: true, username: true, email: true },
    })
  } catch {
    return Response.json({ error: 'Failed to create account' }, { status: 500 })
  }

  return Response.json(librarian, { status: 201 })
}
