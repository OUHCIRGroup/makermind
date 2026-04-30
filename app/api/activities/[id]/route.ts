import { prisma } from '@/lib/prisma'

const VALID_CATEGORIES = ['MAKING', 'CODING', 'SCIENCE', 'ART'] as const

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
    const activity = await prisma.activity.findUnique({ where: { id } })
    if (!activity) {
      return Response.json({ error: 'Activity not found' }, { status: 404 })
    }
    if (activity.librarianId === null) {
      return Response.json({ error: 'Default activities cannot be deleted' }, { status: 403 })
    }
    if (activity.librarianId !== librarianId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 })
    }

    await prisma.activity.delete({ where: { id } })
    return Response.json({ success: true })
  } catch {
    return Response.json({ error: 'Failed to delete activity' }, { status: 500 })
  }
}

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

  const { librarianId, title, description, category, ageMin, ageMax, aiInstructions, tone } =
    body as {
      librarianId?: string
      title?: string
      description?: string
      category?: string
      ageMin?: number
      ageMax?: number
      aiInstructions?: string
      tone?: string
    }

  if (!librarianId?.trim()) {
    return Response.json({ error: 'librarianId is required' }, { status: 400 })
  }

  try {
    const activity = await prisma.activity.findUnique({ where: { id } })
    if (!activity) {
      return Response.json({ error: 'Activity not found' }, { status: 404 })
    }
    if (activity.librarianId === null) {
      return Response.json({ error: 'Default activities cannot be edited' }, { status: 403 })
    }
    if (activity.librarianId !== librarianId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 })
    }

    if (!VALID_CATEGORIES.includes(category as (typeof VALID_CATEGORIES)[number])) {
      return Response.json({ error: 'Invalid category' }, { status: 400 })
    }

    if (
      ageMin == null ||
      ageMax == null ||
      ageMin < 4 ||
      ageMin > 12 ||
      ageMax < 4 ||
      ageMax > 12 ||
      ageMin >= ageMax
    ) {
      return Response.json({ error: 'Invalid age range' }, { status: 400 })
    }

    const updated = await prisma.activity.update({
      where: { id },
      data: {
        title: title?.trim(),
        description: description?.trim(),
        category,
        ageMin,
        ageMax,
        aiInstructions: aiInstructions?.trim() || null,
        tone: tone || null,
      },
    })
    return Response.json(updated)
  } catch {
    return Response.json({ error: 'Failed to update activity' }, { status: 500 })
  }
}
