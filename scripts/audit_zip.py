"""Reconcile uploaded official keys with cached papers and published response IDs."""
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path
from archive_worksheets import save

registry = json.loads(Path('scripts/archive-reviews/registry.json').read_text())
lookup = {r['hashes']['key'][0]: k for k,r in registry.items() if r.get('hashes')}
audit = {}
with zipfile.ZipFile(sys.argv[1]) as archive:
    for name in archive.namelist():
        if not name.lower().endswith('.pdf'):
            continue
        digest = hashlib.sha256(archive.read(name)).hexdigest()
        code = lookup[digest]
        if code in audit:
            audit[code]['copies'].append(name)
            continue
        row = registry[code]
        folder = Path('archive-work') / row['directory']
        for role in ['source','key']:
            if hashlib.sha256((folder/(role+'.pdf')).read_bytes()).hexdigest()!=row['hashes'][role][0]:
                raise ValueError(code)
        indexes = [json.loads((folder/r/'index.json').read_text())['tasks'] for r in ['source','key']]
        path = Path('public') / f"materialy-{row['roman'].lower()}-p{row['session']}" / 'questions.json'
        items = json.loads(path.read_text())['items'] if path.exists() else []
        tasks = {}
        for n in sorted(set.union(*(set(i) for i in indexes)),key=int):
            labels = []
            for index in indexes:
                for line in index.get(n,{}).get('lines',[]):
                    match = re.match(r'^\s*([A-Z])\.\s+',line)
                    if match and match[1] not in labels:
                        labels.append(match[1])
            current = [q['subpart_id'] for q in items if q['question_number']==int(n)]
            reason = 'Sprawdzić układ pól i klucz' if current else 'Do opracowania pola i powiązania z kluczem'
            tasks[n] = dict(pages=[i.get(n,{}).get('pages',[]) for i in indexes],fields=current,
                            state='Wymagające weryfikacji',reason=reason,
                            markers=dict.fromkeys(labels or ['całość'],'Wymagające weryfikacji'))
        manifest = Path('scripts/archive-reviews') / f"{row['roman']}-P{row['session']}.json"
        if manifest.exists():
            for task in json.loads(manifest.read_text())['tasks']:
                if task.get('audit'):
                    record = tasks[str(task['number'])]
                    record.pop('reason')
                    record.update(state=task['audit'], markers=dict.fromkeys(record['fields'],task['audit']),
                                  pages=[task['pages'],task['pages']])
        audit[code] = dict(copies=[name],sha256=digest,tasks=tasks)
        save(Path('scripts/archive-reviews/inventory.json'),dict(sorted(audit.items())))
print(len(audit),sum(len(w['tasks']) for w in audit.values()))
