import { prisma } from "../db";

// IDs of everyone with a block between them and this user, in either direction
export async function blockedUserIds(userId: string): Promise<string[]> {
  const blocks = await prisma.block.findMany({
    where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
  });
  return blocks.map((b) => (b.blockerId === userId ? b.blockedId : b.blockerId));
}