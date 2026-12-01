# Hacker-Linguistics Jeopardy

A Jeopardy-style trivia board for the [CyberPolyglots Village](https://cyberpolyglots.org) —
bridging spoken languages and cybersecurity. Six categories, 30 clues, Daily Double, a
scoreboard for up to six players, and support for text, image, audio and **video** clues,
so a whole category can be built around a video (sign language, phonetics, a captured
network trace, whatever fits the round).

This is a themed fork of [endsummercamp/ESC-Jeopardy](https://github.com/endsummercamp/ESC-Jeopardy),
a GPL-2.0 Vue 3 + TypeScript + Vite rebuild of the classic Angular "ESC Jeopardy" board used at
End Summer Camp. All credit for the original engine goes to that project and its contributors;
this fork keeps the GPL-2.0 license (see [LICENSE](LICENSE)) and re-themes the UI copy, demo
content and branding for the CyberPolyglots community. The original Italian in-jokes
("Antani"/"Supercazzola") have been replaced and the interface translated to English.

## Running it

Needs Node.js 24.12+.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:8000. The port is fixed — stop any previous server before starting a
new one. Keeping the same host/port lets you recover saves already in the browser.

## Controls

| Keys | Action |
| --- | --- |
| `1`–`6` | Select the player |
| `7` | Select "nobody answered" |
| `Alt + Y` | Award points and close the clue; with `7`, closes with no winner |
| `Alt + N` | Deduct points from the player |
| `Shift + Q` | Show the solution |
| `Shift + B` | Back to the board |
| `Alt + Z` | Undo the last change to the match |
| `?` | Open or close the commands/match menu |

Click a name to rename it, or a score to select that player. Scoring commands act on the open
clue. Completed cells can be revisited but don't award points twice — use "Undo action" to fix a
mis-click. Daily Double doubles the clue's value, as in the original show.

## Questions and saves

The `?` menu lets you import/export a question set, load the demo, reset the match, or undo an
action. Loading a new set asks for confirmation before it resets scores and the board. Player
names are kept.

The JSON format is unchanged from upstream:

```json
{
  "category1": [
    "Category name",
    {
      "order": "1",
      "points": "100",
      "dailydouble": "no",
      "answer": "The clue shown first.",
      "answer_type": "text",
      "question": "The solution, phrased as a question.",
      "question_type": "text"
    }
  ]
}
```

1 to 12 consecutive categories (`category1`, `category2`, …), each with the same number of
clues (1 to 10). `answer_type`/`question_type` accept `text`, `image`, `audio` or `video`.
Media paths are relative to the site root (e.g. `games/my_round/clip.mp4`) or a full
`http(s)://` URL. Drop media files under `public/games/` and reference them from the JSON —
importing a JSON file does **not** upload attachments. For a whole category of video clues, just
set `answer_type`/`question_type` to `"video"` on every clue in that category and point `answer`
at the clip. The player, scoring and keyboard shortcuts all work the same regardless of media
type.

The bundled [`public/games/round_demo.json`](public/games/round_demo.json) is a starter set —
six linguistics/cybersecurity categories (loanword etymology, ciphers and scripts, the
sociolinguistics of scams, false friends, a CyberPolyglots trivia round, and idioms vs.
exploits) — meant to be replaced with your own event's questions, images, audio and video.

Match and question-set state are saved in `localStorage` under `hacker-linguistics-jeopardy.v1`.
Undo history holds up to 50 changes and lasts until the page reloads or the question set changes.

## Sound

The footer's play button loops a background theme (`public/assets/jeopardy/sounds/8bit_theme.mp3`).
**No real Jeopardy! audio ships in this repo** — that recording is Sony/Jeopardy Productions'
copyrighted material, so neither upstream nor this fork bundles it. Swap in your own think-music,
Daily Double sting, buzzer or "time's up" clips by replacing files under
`public/assets/jeopardy/sounds/` and wiring them up in
[`src/components/MusicPlayer.vue`](src/components/MusicPlayer.vue) / `src/components/ClueView.vue`
for additional cues beyond the single looping theme track.

## Build and deploy

```sh
npm run build
npm run preview
```

The build type-checks and produces a static site in `dist/`. Publish that folder anywhere static,
GitHub Pages included — relative paths and hash-based navigation mean it works from a
subdirectory with no rewrite rules needed. Dependencies are pinned in the lockfile.

## Structure

- `src/game.ts` — types, JSON validation, scoring rules.
- `src/store.ts` — shared state, saves, undo.
- `src/navigation.ts` — hash-based routing.
- `src/components/` — board, players, clue content, music, menu.
- `src/style.css` — the pixel-art CSS Grid/Flexbox layout.
- `public/` — questions, images, fonts and local audio.

License: GPL-2.0, same as upstream — see [LICENSE](LICENSE).
