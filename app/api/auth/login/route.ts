import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

const INVALID = { error: 'Invalid username or password' }

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const { username, password } = body as { username?: string; password?: string }

  if (!username?.trim() || !password?.trim()) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const librarian = await prisma.librarian
    .findFirst({
      where: { OR: [{ username }, { email: username }] },
    })
    .catch(() => null)

  if (!librarian) {
    return Response.json(INVALID, { status: 401 })
  }

  const match = await bcrypt.compare(password, librarian.passwordHash)
  if (!match) {
    return Response.json(INVALID, { status: 401 })
  }

  const { passwordHash: _, ...safe } = librarian
  return Response.json(safe)
}
