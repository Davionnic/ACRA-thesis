# ACRA tutorial video

A 41-second first-time-user walkthrough, rendered by [Remotion](https://remotion.dev).
Remotion draws each frame with React and hands them to ffmpeg, so the video is
built from code instead of a screen recording — when a colour token or a piece
of wording changes, you re-render rather than re-record.

## Run it

```bash
cd video
npm install          # once
npm start            # Remotion Studio, live preview at http://localhost:3000
npm run render       # writes out/acra-tutorial.mp4 (1920x1080, H.264, ~3.5 MB)
```

`npm start` opens a studio with a timeline scrubber. Edits to `src/scenes.jsx`
show up instantly — that is where you edit the wording.

## What is where

| File | What it holds |
|---|---|
| `src/theme.js` | The colour tokens, copied from the app's `index.css`. Change them here too if they change there. |
| `src/ui.jsx` | `Rise` (the fade-and-lift), the three-dot brand mark, the card shell. |
| `src/scenes.jsx` | The six scenes. Text lives here. |
| `src/Tutorial.jsx` | Scene order and durations, in seconds. |

## Changing the length

`SCENES` in `src/Tutorial.jsx` lists each scene with a duration in seconds.
`TOTAL_FRAMES` is computed from that list, so the composition length always
matches — do not hardcode a total anywhere, or the video will cut off
mid-sentence the first time a scene grows.

Delays inside a scene (`<Rise delay={22}>`) are in **frames**, at 30fps. So
`delay={30}` means "start one second in".

## Trap

`out/` is gitignored. The .mp4 is a build artifact — re-render it rather than
committing 3.5 MB, and note that the Hugging Face Space repo shares this
history and rejects binaries of that size outright.
