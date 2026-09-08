"""Generate the tutorial narration and time the scenes to it.

Why a script and not a one-off: the wording lives here next to the scene it
belongs to, so changing a line means re-running one command instead of
re-recording anything. Nothing about this is a screen capture -- the video and
now the voice are both built from source.

    cd video
    python narrate.py          # writes public/narration/*.mp3 and timing.json
    npm run render:howto

The voice is Microsoft's neural text-to-speech, reached through the free
`edge-tts` package (pip install edge-tts). It needs internet but no API key and
no account. The Windows built-in voices -- David and Zira -- are the robotic
2010-era ones and sound it.

IMPORTANT: the scene lengths in src/HowTo.jsx are DERIVED from timing.json.
Audio decides how long a scene lasts, never the other way round -- a line that
gets cut off mid-sentence is the classic way narrated slides go wrong.

Re-running is free: a line whose wording has not changed is skipped. The
service returns a slightly different encoding every call, so without this every
run rewrites all eight files and `git status` shows eight changes that are not
changes. Pass --force to synthesise everything anyway.
"""

import asyncio
import hashlib
import json
import pathlib
import sys

import edge_tts
from mutagen.mp3 import MP3

VOICE = "en-US-AndrewNeural"   # warm, confident, unhurried; reads as a person, not an ad
RATE = "-4%"                    # a touch slower than default -- this is instructional
OUT = pathlib.Path(__file__).parent / "public" / "narration"

# One entry per scene, in the order HowTo.jsx plays them. The `id` must match
# the key used there.
#
# Written to be HEARD, not read: short sentences, no clauses stacked up, and
# nothing the picture is already saying. "acra-sandy.vercel.app" is spelled out
# phonetically because a synthesiser reads the dots as full stops otherwise.
LINES = [
    ("01-cold-open",
     "For about one man in twelve, red and green are not different colours. "
     "They arrive as the same shade. ACRA rebuilds the colours so the difference survives."),

    ("02-drop",
     "Start with Single Image. Drag a chart, a map or a slide onto the box. "
     "On a phone, you can just take the photo."),

    ("03-settings",
     "Now say which kind of colour blindness to correct for. "
     "Deuteranomaly is the mild, common form. Deuteranopia is the full version, with no green at all. "
     "Not sure? Leave it around zero point eight. Then press Analyze Image."),

    ("04-result",
     "You get four panels. The original. What a colour blind viewer sees. "
     "ACRA's version. And ACRA's version seen the same way. "
     "Underneath are the numbers: how far apart the colours moved, "
     "how many clashes were resolved, and how natural the result still looks."),

    ("05-bulk",
     "Got a pile of them? Bulk takes up to fifty images in one go, "
     "with a single setting for the whole batch. "
     "Each one downloads as it finishes, so you are not waiting on the slowest."),

    ("06-storage",
     "Everything you upload is deleted automatically after twenty four hours. "
     "Nothing is kept for training and nothing is shared. "
     "Want them gone sooner? Delete one from its own page, "
     "or clear the lot from Account settings, under your email in the corner."),

    ("07-which",
     "So: Single when the image matters and you want to tune it. "
     "Bulk when you just need the pile cleared."),

    ("08-outro",
     "That is the whole thing. Try it at acra dash sandy dot vercel dot app."),
]


# Measuring the speech: the obvious route is edge-tts's own word-boundary
# events, which carry timestamps. In 7.2.8 they simply never fire and SubMaker
# returns an empty string -- the first run reported 0.00s for every line while
# writing perfectly good audio. Reading the finished MP3 is both simpler and
# immune to that API moving again.


def fingerprint(text: str) -> str:
    """What was said, and how. Voice and rate are in here too -- changing the
    voice has to re-synthesise every line, not just the reworded ones."""
    return hashlib.sha256(f"{VOICE}|{RATE}|{text}".encode("utf-8")).hexdigest()[:16]


async def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    force = "--force" in sys.argv

    stamps_path = OUT / ".fingerprints.json"
    try:
        stamps = json.loads(stamps_path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        stamps = {}

    timing = {}

    for name, text in LINES:
        mp3 = OUT / f"{name}.mp3"
        want = fingerprint(text)

        if not force and mp3.exists() and stamps.get(name) == want:
            seconds = MP3(mp3).info.length
            timing[name] = round(seconds, 3)
            print(f"{name:<14} {seconds:6.2f}s   unchanged, kept")
            continue

        communicate = edge_tts.Communicate(text, VOICE, rate=RATE)
        with open(mp3, "wb") as f:
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    f.write(chunk["data"])

        stamps[name] = want
        seconds = MP3(mp3).info.length
        timing[name] = round(seconds, 3)
        print(f"{name:<14} {seconds:6.2f}s   {mp3.stat().st_size // 1024:>4} KB  regenerated")

    stamps_path.write_text(json.dumps(stamps, indent=2) + "\n", encoding="utf-8")

    (OUT.parent.parent / "src" / "timing.json").write_text(
        json.dumps(timing, indent=2) + "\n", encoding="utf-8"
    )
    print(f"\ntotal speech: {sum(timing.values()):.1f}s")
    print("wrote src/timing.json")


if __name__ == "__main__":
    asyncio.run(main())
