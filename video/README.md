# ACRA videos

Two of them, both rendered by [Remotion](https://remotion.dev).
Remotion draws each frame with React and hands them to ffmpeg, so the video is
built from code instead of a screen recording — when a colour token or a piece
of wording changes, you re-render rather than re-record.

## Run it

```bash
cd video
npm install          # once
npm start            # Remotion Studio, live preview at http://localhost:3000
npm run render       # the overview -> out/acra-tutorial.mp4
npm run render:howto # the hands-on one -> out/acra-howto.mp4
```

| Composition | Length | What it is |
|---|---|---|
| `Tutorial` | 41 s | What ACRA is, four steps, sign-up to privacy. |
| `HowTo` | 22 s | How to actually use Single and Bulk, with a cursor driving the UI. Opens by showing red and green collapsing into the same colour. |

`npm start` opens a studio with a timeline scrubber. Edits to `src/scenes.jsx`
show up instantly — that is where you edit the wording.

## What is where

| File | What it holds |
|---|---|
| `src/theme.js` | The colour tokens, copied from the app's `index.css`. Change them here too if they change there. |
| `src/ui.jsx` | `Rise` (the fade-and-lift), the three-dot brand mark, the card shell. |
| `src/scenes.jsx` | The overview's scenes. Text lives here. |
| `src/Tutorial.jsx` | Overview scene order and durations, in seconds. |
| `src/motion.jsx` | `In`, `Pop`, the fake `Cursor`, the progress `Bar`. Shared motion parts. |
| `src/howToScenes.jsx` | The how-to scenes. |
| `src/HowTo.jsx` | How-to scene order, durations in frames, and the 12-frame cross-fade between scenes. |

## The cursor

`Cursor` in `src/motion.jsx` takes a list of `{x, y, at}` points in **pixels and
frames** and eases between them, plus a list of frames to flash a click ring on.
The coordinates are raw canvas pixels on a 1920x1080 frame, so the only sane way
to place them is to render one still and read the position off it:

```bash
npx remotion still src/index.jsx HowTo out/check.png --frame=250
```

Guessing put the first click 180px below the Analyze button.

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
