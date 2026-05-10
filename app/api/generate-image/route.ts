import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const { prompt, activityTitle } = body as {
    prompt?: string
    activityTitle?: string
  }

  if (!prompt || !activityTitle) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const dallePrompt = `A simple, clear cartoon drawing of ${prompt}.
Style: Simple thick black outlines, flat bright colors, minimal details,
large easy-to-see shapes, like a children's coloring book illustration.
Only show the main object or character, no background clutter,
no text, no labels, white or plain background,
suitable as a building reference for a child aged 6-12.`

  try {
    const response = await openai.images.generate({
      model: 'dall-e-3',
      prompt: dallePrompt,
      n: 1,
      size: '1024x1024',
      quality: 'standard',
      style: 'vivid',
    })
    const imageUrl = response.data?.[0]?.url
    if (!imageUrl) throw new Error('No image URL returned')
    return Response.json({ imageUrl })
  } catch {
    return Response.json({ error: 'Could not generate image' }, { status: 500 })
  }
}
