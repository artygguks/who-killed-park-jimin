"""Pack the supplied, edited reference excerpts into the game.
These clips are not recordings of the fictional dialogue; never assign them to story audio.src.
"""
from pathlib import Path
import base64
import json
import shutil
import subprocess
import math
from array import array
from functools import lru_cache


ROOT = Path(__file__).resolve().parent
SPEAKERS = ("taehyung", "jungkook", "hoseok", "jimin", "seokjin", "yoongi", "namjoon", "other")

RATE = 24000

def ffmpeg(args, data):
    return subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", *args],
                          input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True).stdout

def silence(seconds):
    return array("h", [0]) * max(0, round(seconds * RATE))

def fit_phrase(pcm, seconds, whole=False):
    target = max(0, round(seconds * RATE))
    if not target or not pcm:
        return array("h")
    # Keep voices natural: only modest speed adjustment; never stretch short speech into noise.
    speed = min(1.12, max(0.90, len(pcm) / target))
    if abs(speed - 1) > 0.025:
        raw = ffmpeg(["-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "pipe:0",
                      "-af", f"atempo={speed:.5f}", "-f", "s16le", "pipe:1"], pcm.tobytes())
        phrase = array("h"); phrase.frombytes(raw)
    else:
        phrase = array("h", pcm)
    if whole and len(phrase) > target:
        return array("h")
    phrase = phrase[:target]
    fade = min(round(RATE * .018), len(phrase) // 2)
    for i in range(fade):
        phrase[i] = round(phrase[i] * i / fade)
        phrase[-i-1] = round(phrase[-i-1] * i / fade)
    return phrase

@lru_cache(maxsize=1)
def continuous_tracks(payload):
    """Render a single real MP3 per fictional recording, respecting every subtitle cue.
    The voice excerpts are reference material, not the actual fictional dialogue."""
    if not shutil.which("ffmpeg"):
        if __import__("os").environ.get("GITHUB_ACTIONS") == "true":
            raise RuntimeError("ffmpeg is required for continuous reference tracks")
        print("ffmpeg unavailable: using existing per-cue reference playback")
        return {}
    pack = json.loads(payload)
    verified = pack.get("reviewed") is True
    banks = {}
    for clip in pack["clips"]:
        raw = ffmpeg(["-i", "pipe:0", "-ac", "1", "-ar", str(RATE), "-f", "s16le", "pipe:1"],
                     base64.b64decode(clip["data"]))
        pcm = array("h"); pcm.frombytes(raw)
        if pcm:
            banks.setdefault(clip["speaker"], []).append(pcm)
    story = json.loads((ROOT / "test/story.plain.json").read_text(encoding="utf-8"))
    tracks = {}
    for aid, rec in story["audio"].items():
        lines = rec.get("lines") or []
        if not lines:
            continue
        duration = rec.get("dur") or math.ceil(lines[-1]["s"] + 5)
        total = max(1, round(duration * RATE))
        track = array("h", [0]) * total
        counts = {}
        for i, line in enumerate(lines):
            start = max(0, round(line["s"] * RATE))
            end = min(total, round((lines[i+1]["s"] if i+1 < len(lines) else duration) * RATE))
            if end <= start or line.get("who") == "sfx" or not line.get("x", "").strip(" .…"):
                continue
            speaker = line.get("who") if verified or line.get("who") in banks else "other"
            bank = banks.get(speaker, [])
            if not bank:
                if verified:
                    raise RuntimeError(f"No approved speaker {speaker} in {aid} at {line['s']}")
                continue
            pos = start
            # One or more whole phrases within the subtitle slot; no overlapping speakers.
            while end - pos >= round(.65 * RATE):
                remaining = (end-pos)/RATE
                n = counts.get(speaker, 0)
                ranked = sorted(enumerate(bank), key=lambda it: (
                    abs(len(it[1])/RATE-remaining) + 4*max(0, len(it[1])/RATE-remaining*1.12),
                    (it[0]-n) % len(bank)))
                if verified:
                    # No truncation: only whole approved phrases that fit after modest tempo adjustment.
                    ranked = [(j, p) for j, p in ranked if len(p)/RATE <= remaining*1.10]
                phrase = array("h")
                for index, pcm in ranked:
                    phrase = fit_phrase(pcm, remaining, whole=verified)
                    if phrase: break
                if not phrase:
                    if verified and pos == start:
                        raise RuntimeError(f"No whole approved phrase fits {speaker}: {aid} at {line['s']}")
                    break
                track[pos:pos+len(phrase)] = phrase
                pos += len(phrase) + round(.16*RATE)
                counts[speaker] = index+1
                if end-pos < round(1.35*RATE):
                    break
        if not any(track):
            raise RuntimeError("Empty reference recording: " + aid)
        mp3 = ffmpeg(["-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "pipe:0",
                      "-c:a", "libmp3lame", "-b:a", "40k", "-f", "mp3", "pipe:1"], track.tobytes())
        tracks[aid] = base64.b64encode(mp3).decode("ascii")
    print(f"Rendered {len(tracks)} continuous reference recordings")
    return tracks

def reference_script():
    clips = []
    approved = ROOT / "verified-reference-audio"
    verified = approved.exists()
    if verified:
        manifest = json.loads((approved / "review-manifest.json").read_text(encoding="utf-8"))
        if manifest.get("reviewed") is not True: raise RuntimeError("Audio review incomplete")
        review = {row["id"]+".mp3":row for row in manifest["clips"]}
        story = json.loads((ROOT / "test/story.plain.json").read_text(encoding="utf-8"))
        speakers = sorted({line["who"] for rec in story["audio"].values() for line in rec.get("lines", []) if line.get("who") != "sfx" and line.get("x","").strip(" .…")})
    else:
        speakers = SPEAKERS
    for speaker in speakers:
        bank = json.loads(((approved if verified else ROOT / "reference-audio") / (speaker + ".json")).read_text(encoding="utf-8"))
        assert bank["format"] == "wkpj-reference-pack-v1"
        assert bank["clips"]
        for clip in bank["clips"]:
            assert clip["speaker"] == speaker
            assert clip["name"].endswith(".mp3")
            assert 0 < clip["duration"] < 15
            if verified:
                row = review[clip["name"]]
                if row["speaker"] != speaker or not all(row.get(k) is True for k in ("approved", "listened", "speaker_verified", "korean_only_verified", "no_noise_or_pops_verified")):
                    raise RuntimeError("Unapproved or mismatched clip "+clip["name"])
            raw = base64.b64decode(clip["data"], validate=True)
            assert raw.startswith(b"ID3") or (len(raw) >= 2 and raw[0] == 255 and raw[1] & 224 == 224)
            assert 0 < len(raw) < 200000
            clips.append({k: clip[k] for k in ("speaker", "name", "data")})
    assert len({c["name"] for c in clips}) == len(clips)
    if not verified: assert len(clips) == 47
    payload = json.dumps({"format":"wkpj-reference-pack-v1","clips":clips,"reviewed":verified},ensure_ascii=True,separators=(",",":")).replace("<","\\u003c")
    tracks = json.dumps(continuous_tracks(payload), separators=(",", ":"))
    return '<script id="wkpj-bundled-reference-pack">window.NS_BUNDLED_REFERENCE_PACK=' + payload + ';window.NS_CONTINUOUS_REFERENCE_TRACKS=' + tracks + ';</script>\n'
