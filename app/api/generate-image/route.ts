import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function POST(req: NextRequest) {
  try {
    const { prompt, activityTitle } = await req.json()

    if (!prompt || !activityTitle) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const dallePrompt = `A simple, clear cartoon drawing of ${prompt}. Simple thick black outlines, flat bright colors, minimal details, large easy-to-see shapes, like a children's coloring book illustration. Only show the main object or character, no background clutter, no text, no labels, white or plain background, suitable as a building reference for a child aged 6-12.`

    console.log('[generate-image] starting with model gpt-image-1, prompt:', dallePrompt.slice(0, 80))

    const response = await openai.images.generate({
      model: 'gpt-image-1',
      prompt: dallePrompt,
      n: 1,
      size: '1024x1024',
    })

    const imageData = response.data?.[0]

    if (!imageData) throw new Error('No image data returned')

    let imageUrl: string

    if (imageData.url) {
      imageUrl = imageData.url
    } else if (imageData.b64_json) {
      imageUrl = `data:image/png;base64,${imageData.b64_json}`
    } else {
      throw new Error('No image URL or base64 data returned')
    }

    console.log('[generate-image] success, type:', imageData.url ? 'url' : 'base64')
    return NextResponse.json({ imageUrl })

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[generate-image] error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
