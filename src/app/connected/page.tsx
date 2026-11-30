import type { Metadata } from "next";

export const metadata: Metadata = { title: "Connected · Creedok", robots: { index: false } };

// Strava's OAuth callback lands here. The query only drives what's shown; the saved setting lives in the database.
export default async function Connected({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { connected, keep } = await searchParams;
  const updated = connected === "updated";
  const keeping = keep === "1";

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">{updated ? "Settings updated." : "You're connected."}</h1>
        <p className="text-lg text-black/70">
          {updated
            ? "Creedok has your new choice. Your place in the lyrics stays where it was."
            : "Your next activity is ready for its power ballad."}
        </p>
        <div role="status" className="rounded-lg bg-black/5 px-4 py-3 space-y-1">
          <p className="font-semibold">{keeping ? "Creed lyrics on everything: on" : "Lyrics on Strava's default names only"}</p>
          <p className="text-black/70">
            {keeping
              ? "Every activity gets a lyric, even ones you or another app already named. The old name moves to the top of the description."
              : "Anything you or another app has named is left alone."}
          </p>
        </div>
      </section>

      <section className="space-y-3 text-black/70">
        <h2 className="text-xl font-semibold text-black">What happens next</h2>
        <p>
          {keeping
            ? "Upload or rename an activity on Strava. Within a few seconds its title becomes the next lyric."
            : "Upload an activity and leave Strava's default name (“Morning Run”). Within a few seconds it becomes the next lyric."}
        </p>
        <p>
          Changed your mind? <a href="/" className="underline">Connect again</a> with the box {keeping ? "unticked" : "ticked"}.
        </p>
        <a
          href="https://www.strava.com/dashboard"
          className="inline-block rounded-lg bg-black px-4 py-2 font-semibold text-white"
          data-event="open_strava_clicked"
        >
          Open Strava
        </a>
      </section>
    </div>
  );
}
