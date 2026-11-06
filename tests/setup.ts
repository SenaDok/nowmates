import { afterAll, beforeEach } from "vitest";
import { prisma, resetDb } from "./helpers";

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());