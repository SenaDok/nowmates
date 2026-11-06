import { describe, expect, it } from "vitest";
import { api, auth, createInterests, createUser, PASSWORD, prisma } from "./helpers";

describe("registration and login", () => {
  it("registers a user, lowercases the email and returns a token", async () => {
    const res = await api()
      .post("/auth/register")
      .send({ email: "Anna@Example.com", password: PASSWORD, displayName: "Anna" });
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe("anna@example.com");
    expect(res.body.user).not.toHaveProperty("passwordHash");
  });

  it("stores a hash and never the password", async () => {
    await api()
      .post("/auth/register")
      .send({ email: "b@example.com", password: PASSWORD, displayName: "B" });
    const user = await prisma.user.findUniqueOrThrow({ where: { email: "b@example.com" } });
    expect(user.passwordHash).not.toBe(PASSWORD);
    expect(user.passwordHash.startsWith("$2")).toBe(true);
  });

  it("rejects a duplicate email", async () => {
    const existing = await createUser();
    const res = await api()
      .post("/auth/register")
      .send({ email: existing.email, password: PASSWORD, displayName: "Copy" });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EMAIL_TAKEN");
  });

  it("rejects invalid input", async () => {
    const res = await api()
      .post("/auth/register")
      .send({ email: "not-an-email", password: "short", displayName: "" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("logs in with the right password", async () => {
    const user = await createUser();
    const res = await api().post("/auth/login").send({ email: user.email, password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it("gives the same error for a wrong password and an unknown email", async () => {
    const user = await createUser();
    const wrongPassword = await api()
      .post("/auth/login")
      .send({ email: user.email, password: "wrong-password" });
    const unknownEmail = await api()
      .post("/auth/login")
      .send({ email: "nobody@test.example", password: PASSWORD });
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
    expect(wrongPassword.body.error.code).toBe("INVALID_CREDENTIALS");
  });
});

describe("tokens", () => {
  it("rejects requests without a token or with a garbage token", async () => {
    expect((await api().get("/me")).status).toBe(401);
    const res = await api().get("/me").set("Authorization", "Bearer not.a.token");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects a valid token whose account no longer exists", async () => {
    const user = await createUser();
    await prisma.user.delete({ where: { id: user.id } });
    const res = await api().get("/me").set(auth(user));
    expect(res.status).toBe(401);
  });
});

describe("interests", () => {
  it("lists interests without login", async () => {
    await createInterests();
    const res = await api().get("/interests");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  it("replaces the user's interests", async () => {
    const { cafe, gaming } = await createInterests();
    const user = await createUser();
    const res = await api()
      .put("/me/interests")
      .set(auth(user))
      .send({ interestIds: [cafe.id, gaming.id] });
    expect(res.status).toBe(200);
    expect(res.body.interests).toHaveLength(2);

    const again = await api()
      .put("/me/interests")
      .set(auth(user))
      .send({ interestIds: [gaming.id] });
    expect(again.body.interests.map((i: { slug: string }) => i.slug)).toEqual(["gaming"]);
  });

  it("rejects an interest that does not exist", async () => {
    const user = await createUser();
    const res = await api()
      .put("/me/interests")
      .set(auth(user))
      .send({ interestIds: ["00000000-0000-4000-8000-000000000000"] });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_INTEREST");
  });
});