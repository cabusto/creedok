// One entry per song: paste each song's lyrics between its own backticks exactly as written.
// Each non-blank line becomes one activity name, used in order; blank lines (stanza breaks) are skipped.
// When an athlete reaches the end of a song, they move to a different one at random.
// Add new songs to the end only: athletes are saved as a position in this list. Nothing gets renamed while it's empty.
export const SONGS = [`Please come now, I think I'm falling, I'm holding on to all I think is safe
It seems I found the road to nowhere and I'm trying to escape
I yelled back when I heard thunder, but I'm down to one last breath
And with it, let me say, let me say

Hold me now
I'm six feet from the edge and I'm thinking
"Maybe six feet ain't so far down"

I'm looking down, now that it's over, reflecting on all of my mistakes
I thought I found the road to somewhere, somewhere in His grace
I cried out "Heaven save me", but I'm down to one last breath
And with it, let me say, let me say

Hold me now
I'm six feet from the edge and I'm thinking
"Maybe six feet ain't so far down"
Hold me now
I'm six feet from the edge and I'm thinking
"Maybe six feet ain't so far down"
I'm so far down

Sad eyes follow me
But I still believe there's something left for me
So please, come stay with me
'Cause I still believe there's something left for you and me
For you and me, for you and me

Hold me now
I'm six feet from the edge and I'm thinking

Hold me now
I'm six feet from the edge and I'm thinking
"Maybe six feet ain't so far down"
Hold me now
I'm six feet from the edge and I'm thinking
"Maybe six feet ain't so far down"
I'm so far down

Please come now, I think I'm falling
I'm holding on to all I think is safe
`,
  // `Next song's lyrics here`,
].map((s) => s.split("\n").map((l) => l.trim()).filter(Boolean)).filter((s) => s.length);

// Every lyric from every song, so a line from an athlete's previous song still counts as ours.
export const NAMES = SONGS.flat();
