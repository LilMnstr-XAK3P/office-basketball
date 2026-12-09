/**
 * PAGES — Reading content deck for Paper Toss Reader.
 *
 * Replace or extend this array with your own pages whenever you're ready!
 * Each page supports:
 *   - id: unique string or number
 *   - title: headline shown at the top of the sheet
 *   - tag: short category label (e.g. "MEMO", "ARTICLE", "BRIEF")
 *   - readSeconds: optional custom timer in seconds (if omitted, calculated from word count & selected reading pace)
 *   - content: paragraph text (separate paragraphs with blank lines "\n\n")
 */
export const DEFAULT_PAGES = [
  {
    id: 1,
    tag: "OFFICE MEMO",
    title: "Q4 Coffee Machine Protocol",
    readSeconds: 10,
    content: `Effective Monday morning, whoever finishes the last cup of dark roast must brew a fresh pot before leaving the break room. Leaving half an inch of burnt coffee on the warmer does not count as "leaving some for the next person."

Remember: speed matters, both in reading memos and in keeping the caffeine supply moving. Finish this sheet before the clock hits zero, crumple it up, and sink it from your desk.`
  },
  {
    id: 2,
    tag: "SPEED BRIEF",
    title: "Why Your Brain Skips Little Words",
    readSeconds: 12,
    content: `Skilled fast readers don't fixate on every single letter. Instead, the eye jumps in quick movements called saccades, capturing chunks of three to five words at a time while peripheral vision previews what comes next.

Subvocalization—silently pronouncing every word in your head—caps most readers around 250 words per minute. Pushing a tight countdown timer nudges your eyes to glide past filler words and lock straight onto meaning.`
  },
  {
    id: 3,
    tag: "DESK NOTE",
    title: "The Unofficial Rules of Office Basketball",
    readSeconds: 11,
    content: `Rule One: You must shoot from behind the desk line. Leaning halfway across the cubicle invalidates the three-pointer.

Rule Two: Watch the desk fan. A steady cross-breeze turns a sure swish into an embarrassing airball.

Rule Three: If you miss, you own the Walk of Shame. No crumpled paper stays on the carpet—walk over, pick it up, drop it in for zero points, and reset your streak.`
  },
  {
    id: 4,
    tag: "TECH FLASH",
    title: "The Five-Minute Micro-Sprint",
    readSeconds: 12,
    content: `Long checklists create inertia, while short timed bursts create momentum. When a clock is visibly ticking down, distractions fade and your brain shifts into high-focus triage mode.

Try treating dense reading like a sprint: scan the heading, catch the verbs and numbers, grasp the core takeaway, and immediately move on before perfectionism slows you down.`
  },
  {
    id: 5,
    tag: "FUN FACT",
    title: "How Paper Crumples Into Ridges",
    readSeconds: 13,
    content: `When you crush a flat sheet of paper into a ball, it resists compression far more than you'd expect. Almost all the energy concentrates along sharp creases and tiny pointed peaks called developable cones.

In fact, a hand-crumpled paper ball is still more than seventy-five percent empty air—which is exactly why a light crosswind from a cheap office fan can send a championship shot sailing wide of the rim.`
  }
];
