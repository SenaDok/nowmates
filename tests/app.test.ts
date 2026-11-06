import { describe, expect, it } from "vitest";
import { api } from "./helpers";

describe("app basics", () => {
  it("answers the health check", async () => {
    const res = await api().get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("returns the promised error format for unknown routes", async () => {
    const res = await api().get("/nope");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { code: "NOT_FOUND", message: "Route not found" } });
  });

  it("returns INVALID_JSON for a broken body", async () => {
    const res = await api()
      .post("/auth/login")
      .set("Content-Type", "application/json")
      .send("{bad json");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_JSON");
  });

  it("returns PAYLOAD_TOO_LARGE for a huge body", async () => {
    const res = await api()
      .post("/auth/login")
      .send({ email: "a@b.co", password: "x".repeat(200_000) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it("sets security headers and a request id", async () => {
    const res = await api().get("/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-request-id"]).toBeTruthy();
  });

  it("reuses a valid incoming request id and replaces an invalid one", async () => {
    const ok = await api().get("/health").set("X-Request-Id", "abc-123");
    expect(ok.headers["x-request-id"]).toBe("abc-123");
    const bad = await api().get("/health").set("X-Request-Id", "has spaces!");
    expect(bad.headers["x-request-id"]).not.toBe("has spaces!");
  });
});