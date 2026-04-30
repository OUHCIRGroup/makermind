import { prisma } from '@/lib/prisma'

const VALID_CATEGORIES = ['MAKING', 'CODING', 'SCIENCE', 'ART'] as const

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const librarianId = searchParams.get('librarianId')

  try {
    const activities = await prisma.activity.findMany({
      where: librarianId
        ? { OR: [{ librarianId: null }, { librarianId }] }
        : { librarianId: null },
      orderBy: { createdAt: 'asc' },
    })
    return Response.json(activities)
  } catch {
    return Response.json({ error: 'Failed to fetch activities' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const { title, description, category, ageMin, ageMax, aiInstructions, tone, librarianId } =
    body as {
      title?: string
      description?: string
      category?: string
      ageMin?: number
      ageMax?: number
      aiInstructions?: string
      tone?: string
      librarianId?: string
    }

  if (!title?.trim() || !description?.trim() || !category || ageMin == null || ageMax == null || !librarianId?.trim()) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  if (!VALID_CATEGORIES.includes(category as (typeof VALID_CATEGORIES)[number])) {
    return Response.json({ error: 'Invalid category' }, { status: 400 })
  }

  if (ageMin < 4 || ageMin > 12 || ageMax < 4 || ageMax > 12 || ageMin >= ageMax) {
    return Response.json({ error: 'Invalid age range' }, { status: 400 })
  }

  try {
    const activity = await prisma.activity.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        category,
        ageMin,
        ageMax,
        aiInstructions: aiInstructions?.trim() || null,
        tone: tone || null,
        librarianId,
      },
    })
    return Response.json(activity, { status: 201 })
  } catch {
    return Response.json({ error: 'Failed to create activity' }, { status: 500 })
  }
}
