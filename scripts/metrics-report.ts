import { prisma } from "../src/db";
import { getMetrics } from "../src/services/metrics";

async function main() {
  const days = Number(process.argv[2] ?? 7);
  console.log(JSON.stringify(await getMetrics(days), null, 2));
}

main().finally(() => prisma.$disconnect());