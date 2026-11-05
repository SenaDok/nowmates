import { io, Socket } from "socket.io-client";

const base = "http://localhost:3000";

async function api(path: string, token?: string, method = "GET", body?: unknown) {
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json: any = await res.json();
  if (!res.ok) throw new Error(`${method} ${path}: ${JSON.stringify(json)}`);
  return json;
}

const login = (email: string) =>
  api("/auth/login", undefined, "POST", { email, password: "password123" });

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
const short = (r: any) => (r.ok ? "ok" : `${r.error.code}`);

async function main() {
  const [a, b, c] = await Promise.all([
    login("test@example.com"),
    login("test2@example.com"),
    login("test3@example.com"),
  ]);
  const interests = await api("/interests");
  const hangout = await api("/hangouts", a.token, "POST", {
    interestId: interests[0].id,
    title: "DEMO chat",
    maxParticipants: 3,
    durationMinutes: 30,
  });
  await api(`/hangouts/${hangout.id}/join`, b.token, "POST");

  const sa = await connect(a.token);
  const sb = await connect(b.token);
  const sc = await connect(c.token);

  let bLeft = false;
  sb.on("chat:message", (m) =>
    console.log(bLeft ? "  B received a message AFTER leaving (BUG)" : `  B received: ${m.sender.displayName}: ${m.body}`)
  );
  sc.on("chat:message", () => console.log("  C received a message (BUG)"));

  console.log("A joins room:", short(await emit(sa, "chat:join", { hangoutId: hangout.id })));
  console.log("B joins room:", short(await emit(sb, "chat:join", { hangoutId: hangout.id })));
  console.log("C joins room (not a participant):", short(await emit(sc, "chat:join", { hangoutId: hangout.id })));

  console.log("A sends:", short(await emit(sa, "chat:send", { hangoutId: hangout.id, body: "Hello from A" })));
  console.log("C sends (not a participant):", short(await emit(sc, "chat:send", { hangoutId: hangout.id, body: "let me in" })));
  console.log("A sends empty message:", short(await emit(sa, "chat:send", { hangoutId: hangout.id, body: "   " })));
  await wait(300);

  await api(`/hangouts/${hangout.id}/messages`, b.token, "POST", { body: "Hello from B via REST" });
  const history = await api(`/hangouts/${hangout.id}/messages`, a.token);
  console.log("History:", history.map((m: any) => `${m.sender.displayName}: ${m.body}`));

  try {
    await api(`/hangouts/${hangout.id}/messages`, c.token);
  } catch (e) {
    console.log("C reads history (not a participant):", (e as Error).message.includes("FORBIDDEN") ? "FORBIDDEN" : "unexpected");
  }

  await api(`/hangouts/${hangout.id}/leave`, b.token, "POST");
  bLeft = true;
  console.log("A sends after B left:", short(await emit(sa, "chat:send", { hangoutId: hangout.id, body: "Is B still listening?" })));
  await wait(300);

  await api(`/hangouts/${hangout.id}/cancel`, a.token, "POST");
  console.log("A sends after cancel:", short(await emit(sa, "chat:send", { hangoutId: hangout.id, body: "too late" })));

  [sa, sb, sc].forEach((s) => s.close());
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});