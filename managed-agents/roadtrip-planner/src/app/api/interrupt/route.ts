import { cookies } from "next/headers";
import { SESSION_COOKIE, client, ownedSession } from "@/lib/client";

/**
 * The stop button. `user.interrupt` stops the running turn: the agent winds
 * down, the session goes idle, and both land on the stream like everything
 * else (the `session.status_idle` that follows is what flips the UI back to
 * ready).
 */
export async function POST() {
  const jar = await cookies();
  const cookie = jar.get(SESSION_COOKIE)?.value;
  const session = await ownedSession(cookie).catch(() => null);
  if (!session) return new Response(null, { status: 403 });
  try {
    await client.beta.sessions.events.send(session.id, {
      events: [{ type: "user.interrupt" }],
    });
  } catch {
    // The turn may have finished between the first lookup and the send.
    const current = await ownedSession(cookie).catch(() => null);
    if (current?.status !== "idle") {
      return Response.json({ error: "Could not confirm the stop request." }, { status: 502 });
    }
  }
  return new Response(null, { status: 204 });
}
