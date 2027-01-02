"""One row per player-visible record: phone, app, character, type, continuity status.
Language statuses live in docs/editorial-2027/language-status.tsv (same table and record_id).
Run after `node build.js`: python3 docs/audit-2027/inventory.py"""
import csv, json, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
S = json.loads((root / 'test/story.plain.json').read_text())
NOTES = json.loads((pathlib.Path(__file__).parent / 'continuity-notes.json').read_text())
APP = dict(convs='Messages', posts='Social', rposts='Reddit', mails='Mail', notes='Notes', cal='Calendar', calls='Phone', photos='Photos', docs='Case Files',
           web='Safari', audio='Voice Memos', interviews='Interview room', events='Live thread', requests='Leads', dialogues='Live thread', hints='Hints',
           poi='People', timeline='Timeline', board='Board', deduction='Reconstruction', endings='Endings', characters='People', contacts='Contacts',
           devices='Lock and home screens', profiles='Social', playlists='Spotify', listening='Spotify', reddit='Reddit')
rows = []
for table, app in APP.items():
    for rid, r in S.get(table, {}).items():
        sub = {'glimpse': 'Instagram', 'chirp': 'X'}.get(r.get('app'))
        phone = r.get('device') or ','.join(r.get('devices', []) or [])
        who = r.get('owner') or r.get('char') or r.get('who') or r.get('by') or ','.join(map(str, r.get('members', []) or []))
        note = NOTES.get(table + '/' + rid)
        status = note[0] if note else 'Reviewed: consistent'
        who = who if isinstance(who, str) else ','.join(map(str, who))
        rows.append([str(phone) if phone else 'shared', (sub + ' messages' if table == 'convs' and sub else sub or app), who or '', table, rid, status, note[1] if note else ''])
rows.sort(key=lambda r: [str(x) for x in r])
out = pathlib.Path(__file__).parent / 'continuity-status.tsv'
with out.open('w', newline='') as f:
    w = csv.writer(f, delimiter='\t', lineterminator='\n')
    w.writerow(['phone', 'app', 'character', 'table', 'record_id', 'continuity', 'note'])
    w.writerows(rows)
counts = {}
for r in rows: counts[r[5]] = counts.get(r[5], 0) + 1
print(len(rows), counts)
