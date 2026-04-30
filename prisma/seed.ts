import * as dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })

import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

const activities = [
  {
    title: 'Cardboard Robot Builder',
    category: 'MAKING',
    ageMin: 6,
    ageMax: 12,
    description: 'Design and build your own robot using cardboard boxes, recycled materials, and your imagination',
  },
  {
    title: 'Scratch Story Game',
    category: 'CODING',
    ageMin: 8,
    ageMax: 12,
    description: 'Create an interactive story game using Scratch where players make choices that change the story',
  },
]

async function main() {
  for (const activity of activities) {
    const existing = await prisma.activity.findFirst({ where: { title: activity.title } })
    if (!existing) {
      await prisma.activity.create({ data: activity })
      console.log(`Inserted: ${activity.title}`)
    } else {
      console.log(`Skipped (already exists): ${activity.title}`)
    }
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
