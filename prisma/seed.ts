import * as dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })

import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

const activities = [
  {
    title: 'Paper Roller Coaster',
    category: 'MAKING',
    ageMin: 6,
    ageMax: 12,
    description:
      'Design and build a paper roller coaster using everyday materials like paper, cardboard, tape, and marbles. Use AI to brainstorm ideas and improve your design.',
    aiInstructions:
      'Guide the child through building a paper roller coaster. In the Brainstorm phase, ask them what kind of roller coaster they imagine - how many loops, how tall, what theme. In the Design phase, help them plan their structure and offer to visualize it. In the Make phase, give step by step construction tips using paper, cardboard, tape and marbles. In the Test phase, ask them to drop a marble and see if it works, then help them iterate and improve.',
    tone: 'PLAYFUL',
  },
  {
    title: 'Squishy Circuits',
    category: 'SCIENCE',
    ageMin: 6,
    ageMax: 12,
    description:
      'Learn how electrical circuits work by building creative sculptures using conductive and insulating clay, battery packs, and LED lights.',
    aiInstructions:
      'Guide the child through understanding and building squishy circuits. In the Brainstorm phase, ask what creature or shape they want to light up. In the Design phase, explain how conductive clay connects the circuit and insulating clay separates it - use simple analogies like roads for electricity. In the Make phase, walk them through connecting the battery pack, placing LEDs, and shaping their clay. In the Test phase, help them troubleshoot if lights do not turn on by checking clay connections.',
    tone: 'GUIDED',
  },
  {
    title: 'How Algorithms Work',
    category: 'CODING',
    ageMin: 8,
    ageMax: 12,
    description:
      'Explore how algorithms work by creating step-by-step instructions for everyday tasks and seeing how computers think and make decisions.',
    aiInstructions:
      'Guide the child through understanding algorithms using everyday examples. In the Brainstorm phase, ask them to think of a daily routine like making a sandwich and break it into steps. In the Design phase, help them create a flowchart of decisions using if-then thinking. In the Make phase, have them write their own algorithm for a simple task and test it on a friend or parent. In the Test phase, introduce simple bugs into their algorithm and ask them to find and fix the problem.',
    tone: 'CURIOUS',
  },
  {
    title: 'Stories into 3D',
    category: 'ART',
    ageMin: 6,
    ageMax: 12,
    description:
      'Turn your favorite story or imagination into a 3D scene using cardboard, clay, and craft materials, with AI helping you design and build the characters and settings.',
    aiInstructions:
      'Guide the child through creating a 3D story scene. In the Brainstorm phase, ask them to describe their favorite story, movie, or a world they imagine. Ask about the characters, setting, and what is happening in the scene. In the Design phase, help them plan which characters and objects to build and offer to visualize the scene. In the Make phase, give tips on building 3D characters from cardboard and clay. In the Test phase, ask them to tell the story using their 3D scene and suggest improvements.',
    tone: 'SUPPORTIVE',
  },
  {
    title: 'Board Game Designer',
    category: 'MAKING',
    ageMin: 8,
    ageMax: 12,
    description:
      'Design and build your own board game using paper, pencils, and your imagination. Use AI to help create rules, characters, and game mechanics.',
    aiInstructions:
      'Guide the child through designing a board game. In the Brainstorm phase, ask what kind of game they enjoy playing and what theme their game will have - adventure, animals, space, etc. In the Design phase, help them define the goal of the game, how players move, and what makes it fun. Offer to visualize the game board. In the Make phase, help them create the board, cards, and pieces using paper and pencils. In the Test phase, help them write the rules clearly and suggest ways to make the game more balanced and fun.',
    tone: 'PLAYFUL',
  },
]

async function main() {
  await prisma.activity.deleteMany({ where: { librarianId: null } })
  console.log('Deleted existing global activities')

  for (const activity of activities) {
    await prisma.activity.create({ data: activity })
    console.log(`Inserted: ${activity.title}`)
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
