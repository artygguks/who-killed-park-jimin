#!/usr/bin/env python3
"""One-shot HD recovery from previously credited Commons originals.
No fictional evidence, CCTV or author-uploaded asset is eligible.
Re-encodes only the full-size source, never the existing thumbnail.
"""
import hashlib, json, pathlib, subprocess, tempfile, urllib.parse
ROOT=pathlib.Path(__file__).resolve().parents[1]
manifest=json.loads((ROOT/'scripts/hd-originals-batch2.json').read_text())
photos=ROOT/'content/photos.json'
original=photos.read_text(encoding='utf-8')
records=json.loads(original)
meta=json.loads((ROOT/'content/meta.json').read_text())['main']
credits={c['asset']:c for c in meta['mediaCredits']}
replacements={}
report=[]
def dimensions(file):
    return tuple(map(int,subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','csv=p=0:s=x',str(file)],text=True).strip().split('x')))
with tempfile.TemporaryDirectory() as tmp:
    for row in manifest:
        id=row['id']; old=row['old']
        if records[id]['src']!=old:
            print('SKIP: author or newer revision has replaced '+id); continue
        credit=credits[row['creditAsset']]
        assert old.startswith('media/roll-') and credit['source'].startswith('https://commons.wikimedia.org/wiki/File:')
        filename=credit['title'].replace(' ','_')
        digest=hashlib.md5(filename.encode('utf-8')).hexdigest()
        row['source']='https://upload.wikimedia.org/wikipedia/commons/'+digest[0]+'/'+digest[:2]+'/'+urllib.parse.quote(filename)
        limit=min(1920,max(row['dimensions']))
        src=pathlib.Path(tmp)/(id+'.jpg'); dest=pathlib.Path(tmp)/(id+'.webp')
        try:
            subprocess.run(['curl','--fail','--silent','--show-error','--location','--retry','2','--retry-delay','2','--max-time','60','--max-filesize','25000000','--user-agent','WKPJ-HD-asset-recovery/1.0 (licensed Commons image reuse; github.com/artygguks/who-killed-park-jimin)','--output',str(src),row['source']],check=True)
            actual=dimensions(src)
            if sorted(actual)!=sorted(row['dimensions']): raise ValueError(f'Original dimensions changed: {actual}')
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(src),'-vf',f'scale={limit}:{limit}:force_original_aspect_ratio=decrease:force_divisible_by=2','-frames:v','1','-c:v','libwebp','-quality','92','-compression_level','6',str(dest)],check=True)
            final=dimensions(dest)
            if max(final)<1080 or min(final)<800 or max(final)>max(actual): raise ValueError(f'Inadequate output: {final}')
            data=dest.read_bytes()
            new='media/roll-hd-'+id[2:].replace('_','-')+'-'+hashlib.sha256(data).hexdigest()[:8]+'.webp'
            (ROOT/new).write_bytes(data)
            replacements[old]=new
            report.append({'id':id,'old':old,'new':new,'originalDimensions':actual,'outputDimensions':final,'originalSha256':hashlib.sha256(src.read_bytes()).hexdigest(),'source':row['source'],'credit':credit})
            print('HD:',id,actual,'->',final,new,flush=True)
        except (ValueError,OSError,subprocess.SubprocessError) as exc:
            print('NOT REPLACED:',id,exc,flush=True)
if not replacements: raise SystemExit('No HD sources verified. No changes made.')
# Every exact shared reference follows the same new image. Never rewrite a
# caption, date, photo ID, request, or user upload. Original files stay available.
for path in sorted((ROOT/'content').glob('*.json')):
    before=path.read_text(encoding='utf-8'); after=before
    for old,new in replacements.items(): after=after.replace(json.dumps(old),json.dumps(new))
    if after!=before:
        json.loads(after)
        path.write_text(after,encoding='utf-8')
out=ROOT/'docs/canon/HD-ORIGINALS-BATCH2.json'
out.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
print(f'Verified {len(report)}/{len(manifest)} previously credited original photographs. Other fictional low-res images are not claimed as HD.')
