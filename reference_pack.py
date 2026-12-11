"""Pack the supplied, edited reference excerpts into the game.
These clips are not recordings of the fictional dialogue; never assign them to story audio.src.
"""
from pathlib import Path
import base64
import json

ROOT = Path(__file__).resolve().parent
SPEAKERS = ("taehyung", "jungkook", "hoseok", "jimin", "seokjin", "yoongi", "namjoon", "other")

def reference_script():
    clips = []
    for speaker in SPEAKERS:
        bank = json.loads((ROOT / "reference-audio" / (speaker + ".json")).read_text(encoding="utf-8"))
        assert bank["format"] == "wkpj-reference-pack-v1"
        assert bank["clips"]
        for clip in bank["clips"]:
            assert clip["speaker"] == speaker
            assert clip["name"].endswith(".mp3")
            assert 0 < clip["duration"] < 15
            raw = base64.b64decode(clip["data"], validate=True)
            assert raw.startswith(b"ID3") or (len(raw) >= 2 and raw[0] == 255 and raw[1] & 224 == 224)
            assert 0 < len(raw) < 200000
            clips.append({k: clip[k] for k in ("speaker", "name", "data")})
    assert len(clips) == 47 and len({c["name"] for c in clips}) == 47
    payload = json.dumps({"format":"wkpj-reference-pack-v1","clips":clips},ensure_ascii=True,separators=(",",":")).replace("<","\\u003c")
    return '<script id="wkpj-bundled-reference-pack">window.NS_BUNDLED_REFERENCE_PACK=' + payload + ';</script>\n'
