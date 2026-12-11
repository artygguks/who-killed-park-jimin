"""Audit reference audio without touching the live game or story.
Speech recognition is a screening aid, not proof of speaker identity or language purity.
"""
import base64, json, re, subprocess, tempfile
from pathlib import Path
from faster_whisper import WhisperModel

root=Path(__file__).resolve().parents[1]
out=root/"audio-audit"
out.mkdir(exist_ok=True)
model=WhisperModel("small",device="cpu",compute_type="int8",cpu_threads=4)
report=[]
for path in sorted((root/"reference-audio").glob("*.json")):
    bank=json.loads(path.read_text())
    candidates=[]
    for clip in bank["clips"]:
        with tempfile.TemporaryDirectory() as tmp:
            src=Path(tmp)/"source.mp3"
            src.write_bytes(base64.b64decode(clip["data"]))
            seg,info=model.transcribe(str(src),beam_size=5,condition_on_previous_text=False,temperature=0,word_timestamps=True)
            seg=list(seg)
            transcript=" ".join(s.text.strip() for s in seg)
            conf=min((s.avg_logprob for s in seg),default=-99)
            korean=len(re.findall(r"[가-힣]",transcript))
            latin=re.findall(r"[A-Za-z]+",transcript)
            accepted=info.language=="ko" and info.language_probability>=.80 and korean>=3 and not latin and conf>=-1.0 and all(s.no_speech_prob<.65 for s in seg)
            # A second Korean transcription helps flag mixed-language audio.
            forced,_=model.transcribe(str(src),language="ko",beam_size=5,condition_on_previous_text=False,temperature=0)
            forced_text=" ".join(s.text.strip() for s in forced)
            if re.search(r"[A-Za-z]",forced_text): accepted=False
            row={"speaker":clip["speaker"],"name":clip["name"],"language":info.language,
                 "language_probability":round(info.language_probability,3),"text":transcript,
                 "forced_korean":forced_text,"logprob":round(conf,3),"candidate":accepted}
            report.append(row)
            print(json.dumps(row,ensure_ascii=False),flush=True)
            if not accepted: continue
            dst=out/clip["name"]
            filters="highpass=f=75,lowpass=f=7800"
            if clip["speaker"]=="namjoon":
                filters+=",afftdn=nr=9:nf=-36:tn=1"
            filters+=",acompressor=threshold=-20dB:ratio=2:attack=15:release=150,alimiter=limit=0.85"
            subprocess.run(["ffmpeg","-v","error","-y","-i",str(src),"-af",filters,"-ac","1","-ar","24000","-b:a","64k",str(dst)],check=True)
            candidates.append({**clip,"data":base64.b64encode(dst.read_bytes()).decode()})
    (out/path.name).write_text(json.dumps({**bank,"clips":candidates},ensure_ascii=False),encoding="utf-8")
(out/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
print("Candidate counts:",{name:sum(r["candidate"] for r in report if r["speaker"]==name) for name in sorted({r["speaker"] for r in report})},flush=True)
