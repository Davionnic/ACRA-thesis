# ACRA videos

Two of them, both rendered by [Remotion](https://remotion.dev).
Remotion draws each frame with React and hands them to ffmpeg, so the video is
built from code instead of a screen recording - when a colour token or a piece
of wording changes, you re-render rather than re-record.

## Run it

```bash
cd video
npm install          # once
npm start            # Remotion Studio, live preview at http://localhost:3000
python narrate.py    # regenerate the voice-over (only when wording changes)
npm run render       # the overview -> out/acra-tutorial.mp4
npm run render:howto # the hands-on one -> out/acra-howto.mp4
```

| Composition | Length | What it is |
|---|---|---|
| `Tutorial` | 41 s | What ACRA is, four steps, sign-up to privacy. |
| `HowTo` | 93 s | How to actually use Single and Bulk, **narrated**, with a cursor driving the UI. Opens by showing red and green collapsing into the same colour. |

`npm start` opens a studio with a timeline scrubber. Edits to `src/scenes.jsx`
show up instantly - that is where you edit the wording.

## What is where

| File | What it holds |
|---|---|
| `src/theme.js` | The colour tokens, copied from the app's `index.css`. Change them here too if they change there. |
| `src/ui.jsx` | `Rise` (the fade-and-lift), the three-dot brand mark, the card shell. |
| `src/scenes.jsx` | The overview's scenes. Text lives here. |
| `src/Tutorial.jsx` | Overview scene order and durations, in seconds. |
| `src/motion.jsx` | `In`, `Pop`, the fake `Cursor`, the progress `Bar`. Shared motion parts. |
| `src/howToScenes.jsx` | The how-to scenes. |
| `src/HowTo.jsx` | How-to scene order, the 12-frame cross-fade, and the audio wiring. |
| `narrate.py` | The narration script itself. Edit the wording here. |
| `src/timing.json` | Written by `narrate.py`. Do not edit by hand. |
| `public/narration/` | The generated MP3s. Also written, also not edited by hand. |

## The voice

`narrate.py` turns the written lines into speech using **edge-tts** - Microsoft's
neural text-to-speech, free, no API key, no account. It needs internet.

```bash
python -m pip install edge-tts mutagen   # once
cd video && python narrate.py
```

Change a line in `narrate.py`, re-run it, re-render. Nothing is ever recorded,
so there is no microphone, no retakes and no room noise.

**Scene length comes from the audio, not the other way round.** `narrate.py`
measures each finished MP3 and writes `src/timing.json`; `HowTo.jsx` sets each
scene to that length plus a breath. Type a scene length in by hand and the first
time you lengthen a sentence it gets clipped mid-word.

Two traps found the hard way:

- **edge-tts word-boundary events never fire** in 7.2.8 - `SubMaker` hands back
  an empty string, so the first run reported `0.00s` for every line while
  writing perfectly good audio. The duration is read from the finished MP3 with
  `mutagen` instead, which cannot drift when that API moves again.
- **Do not autoplay it in the app.** Browsers only autoplay muted video, and a
  muted narrated walkthrough is worse than asking for one click.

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
matches - do not hardcode a total anywhere, or the video will cut off
mid-sentence the first time a scene grows.

Delays inside a scene (`<Rise delay={22}>`) are in **frames**, at 30fps. So
`delay={30}` means "start one second in".

## Trap

`out/` is gitignored. The .mp4 is a build artifact - re-render it rather than
committing 3.5 MB, and note that the Hugging Face Space repo shares this
history and rejects binaries of that size outright.

## Step clips (silent)

`src/StepClips.jsx` renders five three-second silent loops, one per step of the
"How it works" walkthrough in the app. They are not a video: each plays inside
its own step of the modal, so the reader sets the pace with Next and Back.

One composition, `StepClip`, takes a `step` prop, so the shared furniture
cannot drift between the five. Render all of them:

```bash
cd video
for i in 1 2 3 4 5; do
  node_modules/.bin/remotion render src/index.jsx StepClip \
    ../public/media/steps/step-$i.mp4 --props=./props/step$i.json --concurrency=4
done
```

`--concurrency=4` of 12 threads on purpose: a render pins every core it is
given and this machine is the daily driver. Five clips take about a minute and
land at roughly 160-210 kB each.

**Trap:** the detection boxes in step 3 are positioned with numbers derived
from `<Poster w={250} />` - its 16px padding and 10px gaps. The first attempt
eyeballed them and they floated off the blocks. If Poster's spacing changes,
redo that arithmetic; the comment above `BOXES` shows the working.

Nothing here has an audio track. The narrated pieces are still `Tutorial` and
`HowTo` in the same project.
