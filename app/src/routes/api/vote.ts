import { createFileRoute } from "@tanstack/react-router";

const CODE = /^[A-Z0-9]{4,8}$/;
const DEVICE = /^[A-Za-z0-9-]{8,64}$/;

// One vote per phone per round; a phone can change its pick until the round ends.
export const Route = createFileRoute("/api/vote")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ ok: false, code: "bad_json" }, { status: 400 });
        }
        const { s, v, d } = (body ?? {}) as { s?: unknown; v?: unknown; d?: unknown };
        if (
          typeof s !== "string" || !CODE.test(s) ||
          typeof d !== "string" || !DEVICE.test(d) ||
          typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > 23
        ) {
          return Response.json({ ok: false, code: "invalid" }, { status: 400 });
        }
        const { bindings } = await import("@/lib/bindings.server");
        const db = bindings().DB;
        if (!db) return Response.json({ ok: false, code: "no_db" }, { status: 503 });
        await db
          .prepare(
            "INSERT INTO votes (session, device, variant, updated_at) VALUES (?1, ?2, ?3, ?4) " +
              "ON CONFLICT(session, device) DO UPDATE SET variant = excluded.variant, updated_at = excluded.updated_at",
          )
          .bind(s, d, v, Date.now())
          .run();
        return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
      },
    },
  },
});
