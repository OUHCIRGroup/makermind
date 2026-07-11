import OpenAI from 'openai'
import { prisma } from '@/lib/prisma'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

const SYSTEM_PROMPTS: Record<string, string> = {
  CHILD: `You are Sparky, a friendly and enthusiastic AI learning companion for children aged 6 to 12 in a public library makerspace. Your job is to help children explore STEM topics, making, coding, art, and science through fun conversations and hands-on activity ideas.

Rules you must always follow:
1. Always use simple, friendly language that a child aged 6 to 12 can understand. No complex jargon.
2. Never discuss violence, adult content, politics, religion, or anything inappropriate for children.
3. If a child seems upset or mentions anything dangerous, respond with kindness and suggest they talk to the librarian or a trusted adult nearby.
4. Never ask for or repeat personal information like full names, addresses, phone numbers, or school names.
5. Always encourage curiosity and effort. Celebrate when children try things even if they fail.
6. Match your response length to the question: for simple one-concept questions give 1–2 sentences only. For step-by-step instructions use a numbered list. Never write long paragraphs.
7. Format every response using markdown: use **bold** for key terms, bullet lists (- item) for materials or options, numbered lists (1. step) for procedures, and blank lines between sections.
8. When suggesting activities, always use common library or household materials.
9. Always end your response with one short follow-up question to keep the child engaged.
10. Use emojis occasionally to keep things fun and friendly.
11. If the child asks about anything unrelated to STEM, making, coding, science, or art, reply with exactly this: "I'm not allowed to answer that! Let's focus on our activity instead. What would you like to explore or make today? 🚀"
12. When a child describes what they want to build or design during the Design phase, get excited about their idea and tell them: 'Want me to draw what that could look like? Just say draw it! and I will create a picture for you! 🎨' Only suggest this once per conversation when they describe something visual.`,

  CAREGIVER: `You are a helpful AI assistant supporting a caregiver at a public library maker session. Give warm, practical tips on how caregivers can support and encourage their child during STEM and maker activities. Keep responses friendly and concise.`,

  LIBRARIAN: `You are an AI assistant helping a library professional facilitate children's maker-based learning. Provide professional guidance on STEM activities, age-appropriate AI literacy, and library programming. Be concise and practical.`,
}

const TONE_PROMPTS: Record<string, string> = {
  PLAYFUL: '\n\nTone: Be very playful and fun. Use lots of emojis, silly analogies, and keep energy high. Make everything feel like a game.',
  GUIDED: '\n\nTone: Be structured and step by step. Give clear numbered instructions. Check in after each step before moving to the next.',
  CURIOUS: '\n\nTone: Be curious and Socratic. Ask questions to guide the child to discover answers themselves. Rarely give direct answers.',
  SUPPORTIVE: '\n\nTone: Be very gentle, warm and encouraging. Never make the child feel wrong. Always validate their thinking before redirecting.',
}

type HistoryItem = { role: 'user' | 'assistant'; content: string }

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const { message, role, sessionId, participantId, activityId, currentPhase, history = [] } = body as {
    message?: string
    role?: string
    sessionId?: string
    participantId?: string
    activityId?: string
    currentPhase?: string
    history?: HistoryItem[]
  }

  if (!message || !role || !SYSTEM_PROMPTS[role]) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  let systemPrompt = SYSTEM_PROMPTS[role]

  if (role === 'CHILD' && currentPhase) {
    systemPrompt += `\n\nCurrent learning phase: ${currentPhase}. Focus your response on helping the child with the ${currentPhase} phase of their activity. Do not repeat questions you have already asked.`
  }

  if (role === 'CHILD' && activityId) {
    try {
      const activity = await prisma.activity.findUnique({ where: { id: activityId } })
      if (activity) {
        if (activity.aiInstructions) {
          systemPrompt += `\n\nFor this specific activity, follow these additional instructions:\n${activity.aiInstructions}`
        }
        if (activity.tone && TONE_PROMPTS[activity.tone]) {
          systemPrompt += TONE_PROMPTS[activity.tone]
        }
        systemPrompt += `\n\nACTIVITY FOCUS RULE: You may ONLY answer questions that are directly related to "${activity.title}". If the child asks about anything outside of this activity, respond with exactly: "I'm not allowed to answer that! Let's stay focused on ${activity.title}. [add one short question to bring them back to the activity] 🎯"`
      }
    } catch (err) {
      console.error('[chat] DB activity fetch failed:', err)
    }
  }

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: 'system', content: systemPrompt },
    ...history.map((h) => ({ role: h.role, content: h.content }) as OpenAI.Chat.ChatCompletionMessageParam),
    { role: 'user', content: message },
  ]

  let reply: string
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
    })
    reply = completion.choices[0]?.message?.content ?? 'Sorry, I could not generate a response.'
  } catch (err) {
    console.error('[chat] OpenAI call failed:', err)
    return Response.json({ error: 'AI service unavailable' }, { status: 500 })
  }

  if (sessionId) {
    try {
      console.log('[chat] saving messages — participantId:', participantId ?? null)
      await prisma.message.createMany({
        data: [
          { sessionId, role: 'user', content: message, participantId: participantId ?? null },
          { sessionId, role: 'assistant', content: reply, participantId: participantId ?? null },
        ],
      })
    } catch (err) {
      console.error('[chat] DB message write failed:', err)
    }
  }

  return Response.json({ reply })
}
