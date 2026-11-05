import { io, Socket } from "socket.io-client";

const base = "http://localhost:3000";

async function call(path: string, token?: string, method = "GET", body?: unknown) {
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

const code = (r: { status: number; body: any }) =>
  r.status < 400 ? `ok (${r.status})` : r.body.error.code;

const login = async (email: string) =>
  (await call("/auth/login", undefined, "POST", { email, password: "password123" })).body;

function connect(token: string) {
  return new Promise<Socket>((resolve, reject) => {
    const s = io(base, { auth: { token } });
    s.on("connect", () => resolve(s));
    s.on("connect_error", reject);
  });
}

const emit = (s: Socket, event: string, payload: unknown) =>
  new Promise<any>((resolve) => s.emit(event, payload, resolve));
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const [a, b, c] = await Promise.all([
    login("test@example.com"),
    login("test2@example.com"),
    login("test3@example.com"),
  ]);
  const interests = (await call("/interests")).body;
  const interestId = interests[0].id;

  // A hosts a chat, B and C join
  const hangout = (
    await call("/hangouts", a.token, "POST", {
      interestId, title: "DEMO safety", maxParticipants: 4, durationMinutes: 30,
    })
  ).body;
  await call(`/hangouts/${hangout.id}/join`, b.token, "POST");
  await call(`/hangouts/${hangout.id}/join`, c.token, "POST");

  const [sa, sb, sc] = await Promise.all([connect(a.token), connect(b.token), connect(c.token)]);
  const got = { a: [] as string[], b: [] as string[] };
  sa.on("chat:message", (m) => got.a.push(m.body));
  sb.on("chat:message", (m) => got.b.push(m.body));
  for (const s of [sa, sb, sc]) await emit(s, "chat:join", { hangoutId: hangout.id });

  console.log("== Blocking ==");
  console.log("B blocks C:", code(await call("/blocks", b.token, "POST", { userId: c.user.id })));
  console.log("B blocks themselves:", code(await call("/blocks", b.token, "POST", { userId: b.user.id })), "(expected CANNOT_BLOCK_SELF)");
  console.log("B's block list:", (await call("/blocks", b.token)).body.map((x: any) => x.displayName));

  await emit(sc, "chat:send", { hangoutId: hangout.id, body: "hi from C" });
  await wait(300);
  const histA = (await call(`/hangouts/${hangout.id}/messages`, a.token)).body;
  const histB = (await call(`/hangouts/${hangout.id}/messages`, b.token)).body;
  console.log("A received C's message live:", got.a.includes("hi from C"), "(expected true)");
  console.log("B received C's message live:", got.b.includes("hi from C"), "(expected false)");
  console.log("A's history has C's message:", histA.some((m: any) => m.body === "hi from C"), "(expected true)");
  console.log("B's history has C's message:", histB.some((m: any) => m.body === "hi from C"), "(expected false)");

  const cHang = await call("/hangouts", c.token, "POST", { interestId, title: "DEMO C hangout", durationMinutes: 30 });
  console.log("C creates a hangout:", code(cHang), "(if TOO_MANY_HANGOUTS, cancel old ones and rerun)");
  if (cHang.status === 201) {
    const list = (await call("/hangouts?scope=all", b.token)).body;
    console.log("B sees C's hangout in the list:", list.some((h: any) => h.title === "DEMO C hangout"), "(expected false)");
    console.log("B tries to join it:", code(await call(`/hangouts/${cHang.body.id}/join`, b.token, "POST")), "(expected NOT_FOUND)");
  }

  console.log("B unblocks C:", code(await call(`/blocks/${c.user.id}`, b.token, "DELETE")));
  const histB2 = (await call(`/hangouts/${hangout.id}/messages`, b.token)).body;
  console.log("B's history has C's message again:", histB2.some((m: any) => m.body === "hi from C"), "(expected true)");

  console.log("\n== Reporting ==");
  const msg = histB2.find((m: any) => m.body === "hi from C");
  const report = { targetType: "MESSAGE", targetId: msg.id, reason: "Testing the report flow" };
  console.log("B reports C's message:", code(await call("/reports", b.token, "POST", report)));
  console.log("B reports it again:", code(await call("/reports", b.token, "POST", report)), "(expected ALREADY_REPORTED)");
  console.log("C reports themselves:", code(await call("/reports", c.token, "POST", { targetType: "USER", targetId: c.user.id, reason: "Testing self report" })), "(expected CANNOT_REPORT_SELF)");
  console.log("Reason too short:", code(await call("/reports", b.token, "POST", { ...report, reason: "no" })), "(expected VALIDATION_ERROR)");

  console.log("\n== Account deletion ==");
  const email = `delete-me-${Date.now()}@example.com`;
  const d = (await call("/auth/register", undefined, "POST", { email, password: "password123", displayName: "Delete Me" })).body;
  const dHang = (await call("/hangouts", d.token, "POST", { interestId, title: "DEMO to be deleted", durationMinutes: 30 })).body;
  console.log("Wrong password:", code(await call("/me", d.token, "DELETE", { password: "wrongwrong" })), "(expected INVALID_PASSWORD)");
  console.log("Correct password:", code(await call("/me", d.token, "DELETE", { password: "password123" })));
  console.log("Old token afterwards:", code(await call("/me", d.token)), "(expected UNAUTHORIZED)");
  console.log("Their hangout afterwards:", code(await call(`/hangouts/${dHang.id}`, a.token)), "(expected NOT_FOUND)");
  console.log("Login afterwards:", code(await call("/auth/login", undefined, "POST", { email, password: "password123" })), "(expected INVALID_CREDENTIALS)");

  // Cleanup
  await call(`/hangouts/${hangout.id}/cancel`, a.token, "POST");
  if (cHang.status === 201) await call(`/hangouts/${cHang.body.id}/cancel`, c.token, "POST");
  [sa, sb, sc].forEach((s) => s.close());
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});