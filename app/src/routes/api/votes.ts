import { createFileRoute } from "@tanstack/react-router";

const CODE = /^[A-Z0-9]{4,8}$/;

// Live tally for one round, polled by the studio every second.
export const Route = createFileRoute("/api/votes")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const s = new URL(request.url).searchParams.get("s") ?? "";
        if (!CODE.test(s)) return Response.json({ ok: false, code: "invalid" }, { status: 400 });
        const { bindings } = await import("@/lib/bindings.server");
        const db = bindings().DB;
        if (!db) return Response.json({ ok: false, code: "no_db" }, { status: 503 });
        const { results } = await db
          .prepare("SELECT variant, COUNT(*) AS n FROM votes WHERE session = ?1 GROUP BY variant")
          .bind(s)
          .all<{ variant: number; n: number }>();
        const counts = Array.from({ length: 24 }, () => 0);
        for (const r of results ?? []) {
          const i = Number(r.variant);
          if (Number.isInteger(i) && i >= 0 && i < 24) counts[i] = Number(r.n);
        }
        return Response.json({ ok: true, counts }, { headers: { "cache-control": "no-store" } });
      },
    },
  },
});
