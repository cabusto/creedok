import { db } from "./db";
import { advance, nameAt, renamedDescription } from "./rename";
import { NAMES, SONGS } from "@/names";

const STRAVA = "https://www.strava.com";
const EXPIRY_MARGIN = 60; // seconds; refresh a little early rather than fail a rename

type Tokens = { access_token: string; refresh_token: string; expires_at: number; athlete?: { id: number } };
type Sql = ReturnType<typeof db>;
// Where an athlete is in the lyrics: song/line is the lyric they get next.
type Position = { song: number; line: number };
type Claim = Position & { next: Position };

const nowSeconds = () => Math.floor(Date.now() / 1000);

export async function exchangeToken(params: Record<string, string>): Promise<Tokens> {
  const res = await fetch(`${STRAVA}/oauth/token`, {
    method: "POST",
    body: new URLSearchParams({
      client_id: process.env.STRAVA_CLIENT_ID!,
      client_secret: process.env.STRAVA_CLIENT_SECRET!,
      ...params,
    }),
  });
  if (!res.ok) throw new Error(`Strava token request failed: ${res.status}`);
  return res.json();
}

// Only one event at a time may spend an athlete's refresh token: the lock means a concurrent event waits
// for the winner's token instead of refreshing again (which can invalidate the first refresh's token).
async function accessTokenFor(athleteId: number): Promise<string | null> {
  const sql = db();
  const [row] = await sql`select access_token, expires_at from athletes where id = ${athleteId}`;
  if (!row) return null;
  if (Number(row.expires_at) > nowSeconds() + EXPIRY_MARGIN) return row.access_token;

  // Takes the lock only if nobody else holds a live one, so a crash can't block the athlete for long.
  const [claim] = await sql`update athletes set refresh_lock_at = now()
      where id = ${athleteId} and expires_at <= ${nowSeconds() + EXPIRY_MARGIN}
        and (refresh_lock_at is null or refresh_lock_at < now() - interval '30 seconds')
      returning refresh_token`;
  if (!claim) return await tokenFromOtherRefresh(sql, athleteId);

  try {
    const t = await exchangeToken({ grant_type: "refresh_token", refresh_token: claim.refresh_token });
    await sql`update athletes set access_token = ${t.access_token}, refresh_token = ${t.refresh_token},
              expires_at = ${t.expires_at}, refresh_lock_at = null where id = ${athleteId}`;
    return t.access_token;
  } catch (err) {
    // Release the lock so the next event can try; one bad refresh shouldn't block the athlete for 30s.
    await sql`update athletes set refresh_lock_at = null where id = ${athleteId}`;
    throw err;
  }
}

// The loser of a refresh race: wait briefly for the winner to store the new token, rather than refresh again.
async function tokenFromOtherRefresh(sql: Sql, athleteId: number): Promise<string | null> {
  for (let attempt = 0; attempt < 6; attempt++) {
    if (attempt) await new Promise((resolve) => setTimeout(resolve, 200)); // under Strava's 2s webhook budget
    const [row] = await sql`select access_token, expires_at from athletes where id = ${athleteId}`;
    if (!row) return null;
    if (Number(row.expires_at) > nowSeconds() + EXPIRY_MARGIN) return row.access_token;
  }
  console.error(`Strava token refresh still in progress for athlete ${athleteId}; skipping this rename`);
  return null;
}

// Reserves the athlete's next lyric atomically. Concurrent events read the same position, so the update
// only lands if nothing moved since; a loser re-reads and takes the line after the winner's.
async function claimLine(sql: Sql, athleteId: number, position: Position): Promise<Claim | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const next = advance(SONGS, position.song, position.line);
    const taken = await sql`update athletes set next_name = ${next.line}, song = ${next.song}
        where id = ${athleteId} and next_name = ${position.line} and song = ${position.song}
        returning next_name`;
    if (taken.length) return { ...position, next };
    const [athlete] = await sql`select next_name, song from athletes where id = ${athleteId}`;
    if (!athlete) return null; // revoked access while we were working
    position = { song: athlete.song, line: athlete.next_name };
  }
  return null;
}

// onlyIfKeeping: the event was a title change, which only matters to athletes who asked us to move other apps' names.
export async function renameActivity(athleteId: number, activityId: number, onlyIfKeeping = false) {
  if (!NAMES.length) return;
  const sql = db();
  const [athlete] = await sql`select next_name, song, keep_other_names from athletes where id = ${athleteId}`;
  if (!athlete || (onlyIfKeeping && !athlete.keep_other_names)) return;
  const token = await accessTokenFor(athleteId);
  if (!token) return;
  const url = `${STRAVA}/api/v3/activities/${activityId}`;
  const headers = { Authorization: `Bearer ${token}` };

  const get = await fetch(url, { headers });
  if (!get.ok) throw new Error(`Strava activity fetch failed: ${get.status}`);
  const { name, description } = await get.json();
  const newDescription = renamedDescription(name, description, athlete.keep_other_names, NAMES);
  if (newDescription === null) return; // athlete named it themselves, or it's already a lyric

  // Claim before renaming so two events for the same athlete can't both take this lyric.
  const claim = await claimLine(sql, athleteId, { song: athlete.song, line: athlete.next_name });
  if (!claim) return; // athlete left, or the row moved four times over; a later event picks it up
  const newName = nameAt(SONGS[claim.song % SONGS.length], claim.line)!;

  try {
    const put = await fetch(url, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName, description: newDescription }),
    });
    if (!put.ok) throw new Error(`Strava rename failed: ${put.status}`);
  } catch (err) {
    // A failed rename must not skip a lyric: put the position back, unless another event moved past it.
    await sql`update athletes set next_name = ${claim.line}, song = ${claim.song}
        where id = ${athleteId} and next_name = ${claim.next.line} and song = ${claim.next.song}`;
    throw err;
  }
}
