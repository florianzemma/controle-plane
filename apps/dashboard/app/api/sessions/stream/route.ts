import { type NextRequest, NextResponse } from "next/server";

const CP_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get("workspace_id") ?? "default";

  const upstream = await fetch(
    `${CP_BASE}/api/sessions/stream?workspace_id=${workspaceId}`,
    {
      headers: { Accept: "text/event-stream", "Cache-Control": "no-cache" },
      // @ts-expect-error -- Node fetch supports duplex for streaming
      duplex: "half",
    },
  );

  if (!upstream.ok || !upstream.body) {
    return NextResponse.json({ error: "upstream failed" }, { status: 502 });
  }

  return new Response(upstream.body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
