const MESSAGES: Record<string, string> = {
  cancelled: "Connection cancelled. No harm done.",
  scope: "Creedok needs permission to edit your activities. Try again and leave the edit permission ticked on Strava's page.",
  failed: "Something went wrong connecting to Strava. Please try again.",
};

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { error } = await searchParams;
  const message = error && MESSAGES[error];

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">Your activities deserve a power ballad.</h1>
        <p className="text-lg text-black/70">
          Connect Strava. Run, ride or walk like normal. If you leave the default name (&ldquo;Morning Run&rdquo;),
          Creedok swaps it for a Creed lyric.
        </p>
        {message && <p role="status" className="rounded-lg bg-black/5 px-4 py-3">{message}</p>}
        <p className="text-sm text-black/60">
          By connecting, you let Creedok read and edit your Strava activities. We store only your Strava athlete
          ID, access tokens and the choice below. You can disconnect at any time, and we delete your data when you do.
          See the <a href="/privacy" className="underline" data-event="privacy_clicked">privacy policy and terms</a>.
        </p>
        <form action="/api/auth/start" method="get" className="space-y-4">
          <label className="flex items-start gap-2 text-black/70">
            <input type="checkbox" name="keep" value="1" className="mt-1.5" />
            <span>
              <strong className="text-black">Creed lyrics on everything. I need to feel it.</strong>
              <span className="block text-sm text-black/60">Every activity gets a lyric, even ones you or another app already named. The old name moves to the top of the description.</span>
            </span>
          </label>
          <button type="submit" className="block" data-event="connect_clicked">
            {/* Official Strava asset, unmodified, per Strava's brand guidelines. */}
            <img src="/btn_strava_connect_with_orange.svg" alt="Connect with Strava" width={237} height={48} />
          </button>
        </form>
      </section>

      <section className="space-y-3 text-black/70">
        <h2 className="text-xl font-semibold text-black">FAQ</h2>
        <p><strong>Will it rename everything?</strong> Only if you ask. Out of the box, Creedok renames just the activities that still have Strava&rsquo;s default name (&ldquo;Morning Run&rdquo;), and anything you&rsquo;ve named is left alone. Tick &ldquo;Creed lyrics on everything&rdquo; and every activity gets a lyric, with its old name moved to the top of the description. Either way, renamed activities get a short &ldquo;Named by Creedok&rdquo; line at the end of the description, and anything you wrote there stays.</p>
        <p><strong>Another app already names my runs. Can I still get lyrics?</strong> Yes, that&rsquo;s what the box is for. Tick it before you connect. Changed your mind? Connect again with it unticked.</p>
        <p><strong>What do you store?</strong> Your Strava athlete ID and access tokens, so Creedok can rename new activities, and whether you ticked the box above. Nothing else.</p>
        <p><strong>How do I leave?</strong> Revoke Creedok in <a href="https://www.strava.com/settings/apps" className="underline">Strava under Settings → My Apps</a>. Creedok deletes your tokens as soon as Strava tells it you left.</p>
      </section>
    </div>
  );
}
