# Office Basketball — Paper Toss Reader

A retro System 7.5-styled speed-reading & office basketball game. Read each page before the countdown hits zero, crumple it into a paper ball, and toss it into the trash basket using your arrow keys (`←` `→` aim, `↑` `↓` power/arc, `Space`/`Enter` shoot).

## Features
- **Speed-Reading Timer**: Adjustable reading pace (`Relaxed`, `Fast`, `Speed`) with automatic paper-ball crumpling when time expires.
- **2.5D Office Tossing Physics**: Compensate for the oscillating desk fan's wind, bank shots off the whiteboard backboard, and sink 2PT & Downtown 3PT buckets.
- **Basketball Scoreboard & Office Basketball Rules**: Swishes and streaks trigger the retro terminal jumbotron (`scoreboard.exe`); misses reset your streak and require the **Walk of Shame** (`office-rules.alert`).
- **Custom Reading Pages**: Edit `pages.js` directly or click **Pages…** in the top menu bar to paste your own pages (separated by `---`).
- **Light & Dark Themes**: Matches the [retro-pc](https://lilmnstr-xak3p.github.io/retro-pc/) desktop OS design.

## Run Locally
```bash
python3 -m http.server 8765
```
Then open `http://localhost:8765`.
