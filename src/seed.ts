import { prisma } from "./db";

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

export async function seedInterests() {
  for (const [slug, name] of interests) {
    await prisma.interest.upsert({
      where: { slug },
      update: { name },
      create: { slug, name },
    });
  }
  return interests.length;
}

if (require.main === module) {
  seedInterests()
    .then((n) => console.log(`Seeded ${n} interests`))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}