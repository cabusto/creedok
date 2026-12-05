import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { renameActivity } from "@/lib/strava";

export const dynamic = "force-dynamic";

// Strava calls this once when the webhook subscription is created.
export function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  if (p.get("hub.verify_token") !== process.env.STRAVA_VERIFY_TOKEN) return new Response("Forbidden", { status: 403 });
  return Response.json({ "hub.challenge": p.get("hub.challenge") });
}

// shortcut: renames inline; Strava wants a reply within 2s and retries otherwise (a retry is harmless,
// the name is now a lyric). Move to a background job if renames start timing out.
export async function POST(req: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  // Strava doesn't sign events; the key in the registered callback_url proves the sender (athlete IDs are public).
  // It's a path segment, not ?key=, because Strava appends its own query when verifying the URL.
  if ((await params).key !== process.env.STRAVA_VERIFY_TOKEN) return new Response("Forbidden", { status: 403 });
  // Never answer Strava with a 5xx: it retries, and repeated failures can get the subscription disabled.
  // A failed rename costs one activity's name, so log it and accept the delivery.
  try {
    const e = await req.json();
    if (e.object_type === "activity" && e.aspect_type === "create") {
      await renameActivity(e.owner_id, e.object_id);
    } else if (e.object_type === "activity" && e.aspect_type === "update" && e.updates?.title) {
      await renameActivity(e.owner_id, e.object_id, true); // another app (or the athlete) retitled it
    } else if (e.object_type === "athlete" && e.updates?.authorized === "false") {
      await db()`delete from athletes where id = ${e.owner_id}`; // athlete revoked access in Strava
    }
  } catch (err) {
    console.error("Strava webhook failed", err);
  }
  return new Response("ok");
}
