import { ChatOpenAI } from '@langchain/openai'
import { ChatPromptTemplate } from '@langchain/core/prompts'
import { StringOutputParser } from '@langchain/core/output_parsers'
import { prisma } from '@/lib/prisma'

const TONE_LABELS: Record<string, string> = {
  PLAYFUL: 'playful and fun',
  GUIDED: 'structured and step-by-step',
  CURIOUS: 'curious and Socratic',
  SUPPORTIVE: 'gentle and encouraging',
}

type HistoryItem = { role: 'user' | 'assistant'; content: string }

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const { history = [], activityId } = body as {
    history?: HistoryItem[]
    activityId?: string
  }

  let activityTitle = ''
  let activityContext = ''
  if (activityId) {
    try {
      const activity = await prisma.activity.findUnique({ where: { id: activityId } })
      if (activity) {
        activityTitle = activity.title
        const toneLabel = activity.tone ? (TONE_LABELS[activity.tone] ?? activity.tone) : 'supportive'
        activityContext = [
          `Activity title: "${activity.title}"`,
          `Description: ${activity.description}`,
          activity.aiInstructions ? `Additional instructions: ${activity.aiInstructions}` : '',
          `Age range: ${activity.ageMin}–${activity.ageMax} years old`,
          `Tone: ${toneLabel}`,
        ].filter(Boolean).join('\n')
      }
    } catch {
      // DB failure — continue without activity context
    }
  }

  const historyText = history
    .slice(-8)
    .map((h) => `${h.role === 'user' ? 'Child' : 'Sparky'}: ${h.content}`)
    .join('\n')

  const systemContent = activityContext
    ? `You suggest follow-up questions for a child doing a specific activity with an AI named Sparky.

${activityContext}

STRICT RULE: Every suggestion MUST be directly and specifically about "${activityTitle}". Do not suggest anything outside this activity — no general science, no other topics, nothing unrelated. Each question must be something Sparky can answer within the scope of this exact activity. Questions should naturally continue the conversation and match the tone.`
    : `You suggest follow-up questions for a child (ages 6–12) chatting with an AI named Sparky about STEM topics: making, science, coding, or art. Every question must stay within these STEM topics only.`

  const model = new ChatOpenAI({
    model: 'gpt-4o-mini',
    temperature: 0.5,
    maxTokens: 160,
    apiKey: process.env.OPENAI_API_KEY,
  })

  const prompt = ChatPromptTemplate.fromMessages([
    ['system', systemContent],
    [
      'human',
      `Here is the recent conversation:\n{history}\n\nSuggest exactly 4 short follow-up questions the child might ask next about "${activityTitle || 'this STEM topic'}". Each question must be directly about this activity and naturally follow from the conversation. Return only the 4 questions, one per line, no numbering, no bullet points, no extra text.`,
    ],
  ])

  const chain = prompt.pipe(model).pipe(new StringOutputParser())

  let raw: string
  try {
    raw = await chain.invoke({ history: historyText })
  } catch {
    return Response.json({ error: 'AI service unavailable' }, { status: 500 })
  }

  const suggestions = raw
    .split('\n')
    .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
    .filter((line) => line.length > 0)
    .slice(0, 4)

  while (suggestions.length < 4) {
    suggestions.push('Tell me more! 🚀')
  }

  return Response.json({ suggestions })
}
