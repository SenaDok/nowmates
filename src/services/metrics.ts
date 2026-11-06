import { prisma } from "../db";

const USEFUL_SIZE = 3; // participants including the host. Change if the group defines "useful" differently
const MIN_MEETUP_SIZE = 2;

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
const r1 = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10);
const pct = (part: number, whole: number) => (whole === 0 ? null : r1((part / whole) * 100));

export async function getMetrics(days = 7) {
  const now = new Date();
  const since = new Date(now.getTime() - days * 86_400_000);
  const inPeriod = { createdAt: { gte: since } };

  const [
    registeredTotal,
    registeredInPeriod,
    usersWithInterests,
    usersPaused,
    notifSent,
    notifOpened,
    notifJoined,
    reports,
    blocks,
    hangouts,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: inPeriod }),
    prisma.user.count({ where: { interests: { some: {} } } }),
    prisma.user.count({ where: { notificationsPaused: true } }),
    prisma.notification.count({ where: { type: "NEW_HANGOUT", ...inPeriod } }),
    prisma.notification.count({ where: { type: "NEW_HANGOUT", ...inPeriod, readAt: { not: null } } }),
    prisma.notification.count({ where: { type: "NEW_HANGOUT", ...inPeriod, joinedAt: { not: null } } }),
    prisma.report.count({ where: inPeriod }),
    prisma.block.count({ where: inPeriod }),
    prisma.hangout.findMany({
      where: inPeriod,
      select: {
        hostId: true,
        createdAt: true,
        expiresAt: true,
        status: true,
        participants: { select: { userId: true, joinedAt: true } },
        feedback: { select: { met: true } },
      },
    }),
  ]);

  let responded = 0;
  let reachedUsefulSize = 0;
  let expiredWithoutResponse = 0;
  let cancelled = 0;
  let eligibleHangouts = 0;
  let answersPossible = 0;
  let answersReceived = 0;
  let withAtLeastOneYes = 0;
  let confirmedByTwo = 0;
  const firstResponseMinutes: number[] = [];
  const joinsPerUser = new Map<string, number>();
  const activeUsers = new Set<string>();

  for (const h of hangouts) {
    activeUsers.add(h.hostId);
    const others = h.participants.filter((p) => p.userId !== h.hostId);
    for (const p of others) {
      activeUsers.add(p.userId);
      joinsPerUser.set(p.userId, (joinsPerUser.get(p.userId) ?? 0) + 1);
    }

    const hasResponse = others.length > 0;
    if (hasResponse) {
      responded++;
      const first = Math.min(...others.map((p) => p.joinedAt.getTime()));
      firstResponseMinutes.push((first - h.createdAt.getTime()) / 60_000);
    }
    if (h.participants.length >= USEFUL_SIZE) reachedUsefulSize++;
    if (h.status === "CANCELLED") cancelled++;

    const ended = h.status === "EXPIRED" || (h.status === "ACTIVE" && h.expiresAt <= now);
    if (ended && !hasResponse) expiredWithoutResponse++;

    if (ended && h.participants.length >= MIN_MEETUP_SIZE) {
      eligibleHangouts++;
      answersPossible += h.participants.length;
      answersReceived += h.feedback.length;
      const yes = h.feedback.filter((f) => f.met).length;
      if (yes >= 1) withAtLeastOneYes++;
      if (yes >= 2) confirmedByTwo++;
    }
  }

  const avg =
    firstResponseMinutes.length === 0
      ? null
      : firstResponseMinutes.reduce((a, b) => a + b, 0) / firstResponseMinutes.length;

  return {
    period: { days, since: since.toISOString(), until: now.toISOString() },
    users: {
      registeredTotal,
      registeredInPeriod,
      withInterests: usersWithInterests,
      interestSetupRatePercent: pct(usersWithInterests, registeredTotal),
      notificationsPausedPercent: pct(usersPaused, registeredTotal),
      activeInPeriod: activeUsers.size,
      repeatParticipants: [...joinsPerUser.values()].filter((n) => n >= 2).length,
    },
    hangouts: {
      created: hangouts.length,
      withResponse: responded,
      responseRatePercent: pct(responded, hangouts.length),
      usefulSizeThreshold: USEFUL_SIZE,
      reachedUsefulSize,
      usefulSizeRatePercent: pct(reachedUsefulSize, hangouts.length),
      expiredWithoutResponse,
      cancelled,
      timeToFirstResponseMinutes: {
        median: r1(median(firstResponseMinutes)),
        average: r1(avg),
        samples: firstResponseMinutes.length,
      },
    },
    notifications: {
      sent: notifSent,
      opened: notifOpened,
      openedPercent: pct(notifOpened, notifSent),
      joined: notifJoined,
      joinedPercent: pct(notifJoined, notifSent),
    },
    meetups: {
      eligibleHangouts,
      answersReceived,
      answersPossible,
      feedbackRatePercent: pct(answersReceived, answersPossible),
      hangoutsWithAtLeastOneYes: withAtLeastOneYes,
      hangoutsConfirmedByTwo: confirmedByTwo,
    },
    safety: { reports, blocks },
  };
}