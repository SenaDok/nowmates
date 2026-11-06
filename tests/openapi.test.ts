import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";
import SwaggerParser from "@apidevtools/swagger-parser";

const SPEC = path.join(process.cwd(), "docs", "openapi.yaml");
const ROUTES_DIR = path.join(process.cwd(), "src", "routes");

// Where each router file is mounted in src/app.ts
const MOUNTS: Record<string, string> = {
  "auth.ts": "/auth",
  "me.ts": "/me",
  "interests.ts": "/interests",
  "hangouts.ts": "/hangouts",
  "notifications.ts": "/notifications",
  "blocks.ts": "/blocks",
  "reports.ts": "/reports",
  "admin.ts": "/admin",
};

function routesInCode(): Set<string> {
  const found = new Set<string>(["get /health"]); // defined in app.ts
  for (const [file, prefix] of Object.entries(MOUNTS)) {
    const source = fs.readFileSync(path.join(ROUTES_DIR, file), "utf8");
    const pattern = /\w+Router\.(get|post|put|delete)\(\s*"([^"]*)"/g;
    for (const m of source.matchAll(pattern)) {
      const sub = m[2] === "/" ? "" : m[2].replace(/:(\w+)/g, "{$1}");
      found.add(`${m[1]} ${prefix}${sub}`);
    }
  }
  return found;
}

describe("OpenAPI spec", () => {
  it("is a valid OpenAPI document", async () => {
    const api = await SwaggerParser.validate(SPEC);
    expect(api.openapi).toMatch(/^3\./);
  });

  it("documents exactly the routes that exist in the code", async () => {
    const api = await SwaggerParser.validate(SPEC);
    const documented = new Set<string>();
    for (const [route, ops] of Object.entries(api.paths ?? {})) {
      for (const method of ["get", "post", "put", "delete"]) {
        if ((ops as Record<string, unknown>)[method]) documented.add(`${method} ${route}`);
      }
    }
    const inCode = routesInCode();

    const missingFromSpec = [...inCode].filter((r) => !documented.has(r));
    const missingFromCode = [...documented].filter((r) => !inCode.has(r));
    expect(missingFromSpec, "routes in code but not documented").toEqual([]);
    expect(missingFromCode, "documented but not in code").toEqual([]);
  });
});