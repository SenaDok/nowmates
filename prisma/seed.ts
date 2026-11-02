import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const interests = [
  ["cafe", "Café"],
  ["walk", "Walk"],
  ["hiking", "Hiking"],
  ["gaming", "Gaming"],
  ["kicker", "Table football"],
  ["cinema", "Cinema"],
  ["cooking", "Cooking"],
  ["studying", "Studying together"],
  ["sports", "Sports & exercise"],
  ["exploring", "Exploring the town"],
];

async function main() {
  for (const [slug, name] of interests) {
    await prisma.interest.upsert({
      where: { slug },
      update: { name },
      create: { slug, name },
    });
  }
  console.log(`Seeded ${interests.length} interests`);
}

main().finally(() => prisma.$disconnect());