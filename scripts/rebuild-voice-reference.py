"""Extract candidate Korean phrases from original, locally held MP3s.

Install: python -m pip install faster-whisper
Requires ffmpeg. Never uploads original audio. Run scan, review candidate files,
then approve each clip in review.json before export. Automatic ASR is screening,
not proof of speaker identity, language purity, or acoustic quality.
"""
import argparse, base64, json, math, re, subprocess
from pathlib import Path
from collections import defaultdict

MEMBERS = {
    "namjoon": ("namjoon", "all day"),
    "yoongi": ("suga",),
    "seokjin": ("jin talks", "jin weverse"),
    "jimin": ("jimin talks",),
    "hoseok": ("j-hope", "jhope"),
    "jungkook": ("jung kook", "jungkook"),
    "taehyung": ("bts’ v", "bts' v", "taehyung"),
    "supporting": ("natural korean conversation",),
}
SUPPORT = {"mayor","sehyun","kang","seoyoung","mira","yuna","jaehyun","mingyu"}
NOTICE = "Edited real reference speech for a fictional production; subtitles are fictional dialogue, not translations."

def speaker_for(path):
    name=path.name.lower()
    if re.search(r"\brm\b",name): return "namjoon"
    # match longer member names before Jin or Jimin.
    for speaker, patterns in MEMBERS.items():
        if any(p in name for p in patterns): return speaker
    return None

def ffmpeg(args):
    return subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-nostdin",*args],check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)

def korean(text):
    return len(re.findall(r"[가-힣]", text)) >= 3 and not re.search(r"[A-Za-z]", text)

def extract(src, start, end, dest, speaker):
    d=end-start
    filters=["highpass=f=70"]
    if speaker=="namjoon":
        filters.extend(["afftdn=nr=7:nf=-38:tn=1","lowpass=f=7500"])
    filters.extend(["loudnorm=I=-20:LRA=11:TP=-2","afade=t=in:st=0:d=0.025",f"afade=t=out:st={max(0,d-.035):.3f}:d=0.035"])
    ffmpeg(["-y","-ss",f"{start:.3f}","-i",str(src),"-t",f"{d:.3f}","-vn","-af",",".join(filters),"-ac","1","-ar","24000","-b:a","64k",str(dest)])
    return ",".join(filters)

def scan(source, output, model_name):
    from faster_whisper import WhisperModel
    output.mkdir(parents=True,exist_ok=True)
    (output/"clips").mkdir(exist_ok=True)
    report=[]
    model=WhisperModel(model_name,device="cpu",compute_type="int8")
    for src in sorted(source.glob("*.mp3")):
        speaker=speaker_for(src)
        if not speaker: continue
        print("Scanning",speaker,src.name,flush=True)
        segs,_=model.transcribe(str(src),beam_size=5,task="transcribe",vad_filter=True,condition_on_previous_text=False,word_timestamps=True,temperature=0)
        # Preserve ASR boundaries, never split words to hit a target duration.
        for seg in segs:
            t=seg.text.strip()
            start=float(seg.start); end=float(seg.end)
            if seg.words:
                start=max(start,float(seg.words[0].start)-.035)
                end=min(end,float(seg.words[-1].end)+.045)
            d=end-start
            if not 1.1<=d<=14.5 or not korean(t) or seg.avg_logprob < -0.75 or seg.no_speech_prob>.40: continue
            key=f"{speaker}-{len(report)+1:04d}"
            dest=output/"clips"/(key+".mp3")
            processing=extract(src,start,end,dest,speaker)
            checked,info=model.transcribe(str(dest),beam_size=5,task="transcribe",condition_on_previous_text=False,temperature=0)
            checked=list(checked)
            check_text=" ".join(x.text.strip() for x in checked)
            if info.language!="ko" or info.language_probability<.90 or not korean(check_text) or any(x.avg_logprob<-.85 for x in checked):
                dest.unlink(missing_ok=True)
                continue
            report.append({"id":key,"source":src.name,"start":round(start,3),"end":round(end,3),"duration":round(d,3),"suggested_speaker":speaker,"speaker":speaker if speaker!="supporting" else "", "language":info.language,"language_probability":round(info.language_probability,4),"transcript":check_text,"processing":processing,"file":str(dest.relative_to(output)),"approved":False,"listened":False,"speaker_verified":False,"korean_only_verified":False,"no_noise_or_pops_verified":False,"notes":""})
            (output/"review.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    print("Candidates:",len(report),flush=True)
    if not report: raise SystemExit("No usable candidates; review source audio before trying again.")

def export(output, repo):
    report=json.loads((output/"review.json").read_text(encoding="utf-8"))
    banks=defaultdict(list)
    for row in report:
        if not row.get("approved"): continue
        if not all(row.get(k) is True for k in ("listened","speaker_verified","korean_only_verified","no_noise_or_pops_verified")):
            raise ValueError("Incomplete human review for "+row["id"])
        speaker=row["speaker"]
        original=row["suggested_speaker"]
        if (original=="supporting" and speaker not in SUPPORT) or (original!="supporting" and speaker!=original):
            raise ValueError("Speaker assignment mismatch "+row["id"])
        path=output/row["file"]
        banks[speaker].append({"speaker":speaker,"name":path.name,"duration":row["duration"],"data":base64.b64encode(path.read_bytes()).decode("ascii")})
    story=json.loads((repo/"content/audio.json").read_text(encoding="utf-8"))
    required={line["who"] for rec in story.values() for line in rec.get("lines",[]) if line.get("who")!="sfx" and line.get("x","").strip(" .…")}
    if required-banks.keys():
        raise ValueError("No approved clips for: "+", ".join(sorted(required-banks.keys())))
    # Keep the new pack separate so a failed scan cannot silently replace the live bank.
    dest=repo/"verified-reference-audio"
    dest.mkdir(exist_ok=True)
    for speaker in sorted(required):
        (dest/(speaker+".json")).write_text(json.dumps({"format":"wkpj-reference-pack-v1","notice":NOTICE,"clips":banks[speaker]},separators=(",",":")),encoding="utf-8")
    (dest/"review-manifest.json").write_text(json.dumps({"required":sorted(required),"reviewed":True,"clips":[r for r in report if r.get("approved")]},ensure_ascii=False,indent=2),encoding="utf-8")
    print("Exported approved clips for",len(required),"distinct speakers.")

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("command",choices=["scan","export"])
    p.add_argument("--source",type=Path,default=Path("original-audio"))
    p.add_argument("--output",type=Path,default=Path("audio-review"))
    p.add_argument("--repo",type=Path,default=Path("."))
    p.add_argument("--model",default="small")
    a=p.parse_args()
    if a.command=="scan": scan(a.source,a.output,a.model)
    else: export(a.output,a.repo)
