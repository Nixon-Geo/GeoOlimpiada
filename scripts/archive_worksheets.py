#!/usr/bin/env python3
"""Download and index official II-stage worksheets. Only reviewed entries may be packaged."""
import argparse
import hashlib
import json
import re
import subprocess
from collections import Counter
from pathlib import Path
from urllib.parse import quote, unquote, urljoin, urlsplit, urlunsplit
from urllib.request import urlopen

import fitz
from lxml import html

INDEX = "https://www.olimpiadageograficzna.edu.pl/zadania/zawody-ii-stopnia/"
HOST = urlsplit(INDEX).hostname
QUESTION = re.compile(r"^\s*Zadanie(?:\s+nr\.?)?\s+(\d{1,2})(?=\s|[.:)]|$)", re.I)
PROPOSAL = re.compile(r"\b(ranking|prezydent|premier|członkostwo|wydobycie|produkcja|ludność)", re.I)
MAP = dict(I=1, V=5, X=10, L=50, C=100)

def roman(value):
    return sum(-MAP[c] if i+1 < len(value) and MAP[c] < MAP[value[i+1]] else MAP[c]
               for i,c in enumerate(value))

def save(path, data):
    temporary = path.with_suffix(path.suffix+".tmp")
    temporary.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")
    temporary.replace(path)

def official(url):
    p = urlsplit(urljoin(INDEX,url))
    if p.hostname != HOST or not p.path.lower().endswith(".pdf"):
        return None
    return urlunsplit(("https",HOST,quote(unquote(p.path),safe="/"),"",""))

def archive_rows(document):
    roots = html.fromstring(document).xpath('//table[.//strong[normalize-space()="Edycja olimpiady"]]')
    if len(roots) != 1:
        raise ValueError("Nie rozpoznano tabeli organizatora.")
    for row in roots[0].xpath('.//tr'):
        cells = row.xpath('./td')
        label = cells[0].text_content().strip() if cells else ''
        if not re.fullmatch('[IVXLC]+',label) or len(cells) != 7:
            continue
        def links(cell):
            return list(dict.fromkeys(url for a in cell.xpath('.//a/@href') if (url := official(a))))
        for i in range(3):
            source, key = links(cells[i+1]), links(cells[i+4])
            def belongs(url):
                name = unquote(urlsplit(url).path.rsplit('/',1)[1])
                prefix = re.match(r'^([IVXLC]{2,})_',name)
                return not prefix or prefix[1] == label
            source, key = [u for u in source if belongs(u)], [u for u in key if belongs(u)]
            edition = roman(label)
            yield dict(edition=edition, roman=label, school_year=f'{1973+edition}/{1974+edition}',
                       session=i+1, source=source, key=key)

def download(url, target):
    if target.exists():
        return hashlib.sha256(target.read_bytes()).hexdigest()
    with urlopen(url,timeout=22) as response:
        if urlsplit(response.url).hostname != HOST:
            raise ValueError("Przekierowanie poza host organizatora.")
        data = response.read(65*1024*1024+1)
    if not data.startswith(b'%PDF-') or len(data)>65*1024*1024:
        raise ValueError("Plik nie jest poprawnym PDF lub przekracza limit.")
    with fitz.open(stream=data,filetype='pdf') as pdf:
        if not pdf.page_count or pdf.needs_pass:
            raise ValueError("Pusty lub chroniony PDF.")
    temporary = target.with_suffix('.partial')
    temporary.write_bytes(data)
    temporary.replace(target)
    return hashlib.sha256(data).hexdigest()

def extract(pdf_path, folder, crop_images):
    folder.mkdir(exist_ok=True)
    layout = folder/'pages.txt'
    if not layout.exists():
        raw = subprocess.check_output(['pdftotext','-layout',str(pdf_path),'-'])
        layout.write_bytes(raw)
    pages = layout.read_text().split('\f')
    tasks, current = {}, None
    for page, text in enumerate(pages,1):
        for line in text.splitlines():
            match = QUESTION.match(line)
            if match:
                current = int(match[1])
            if current is None:
                continue
            entry = tasks.setdefault(current,dict(pages=[],lines=[]))
            if page not in entry['pages']:
                entry['pages'].append(page)
            entry['lines'].append(line)
    images = []
    if crop_images:
        with fitz.open(pdf_path) as pdf:
            for page in pdf:
                for i, block in enumerate(page.get_text('dict')['blocks']):
                    if block['type'] != 1:
                        continue
                    bounds = fitz.Rect(block['bbox'])
                    if min(bounds.width,bounds.height)<28:
                        continue
                    name = f'p{page.number+1:02d}-{i:02d}.png'
                    if not (folder/name).exists():
                        page.get_pixmap(matrix=fitz.Matrix(2,2),clip=bounds,alpha=False).save(folder/name)
                    images.append(dict(path=name,page=page.number+1,bbox_pt=list(bounds)))
    save(folder/'index.json',dict(tasks=tasks,images=images,ocr_needed=not any(page.strip() for page in pages)))
    return tasks

def existing():
    packages = set()
    for path in Path('public').glob('*/questions.json'):
        data = json.loads(path.read_text())
        if data['items']:
            q = data['items'][0]
            packages.add((data['edition_id'],q['stage'],q['session']))
    return packages

def run(root, edition, refresh):
    root.mkdir(exist_ok=True,parents=True)
    page = root/'index.html'
    if refresh or not page.exists():
        with urlopen(INDEX,timeout=24) as response:
            page.write_bytes(response.read(2*1024*1024))
    registry = root/'registry.json'
    rows = json.loads(registry.read_text()) if registry.exists() else {}
    used = existing()
    identities = {tuple(r['identity']): key for key,r in rows.items() if r.get('identity') and r.get('state') != 'duplikat'}
    for row in sorted(archive_rows(page.read_bytes()),key=lambda row:(-row['edition'],row['session'])):
        n, s = row['edition'], row['session']
        if edition is not None and n != edition:
            continue
        name = f"OG_{n:03d}/P{s}"
        old = rows.get(name,{})
        if (f'OG_{n:03d}',2,s) in used:
            row = {**old,**row,'state':'w bazie'}
        elif not row['source'] or not row['key']:
            row['state'] = 'brak oficjalnej pary'
        elif old.get('state') in ('wyodrębniono','duplikat','zakwalifikowano') and all(old.get(f)==row[f] for f in ('source','key')):
            continue
        else:
            folder = root/f"{row['school_year'].replace('/','-')}-{row['roman']}"/f'P{s}'
            folder.mkdir(parents=True,exist_ok=True)
            row['directory'] = str(folder.relative_to(root))
            try:
                hashes = {}
                for role in ('source','key'):
                    hashes[role] = []
                    for i,url in enumerate(row[role]):
                        suffix = '' if i == 0 else '-'+str(i+1)
                        path = folder/(role+suffix+'.pdf')
                        if path.exists() and i < len(old.get(role,[])) and url != old[role][i]:
                            path.rename(path.with_suffix('.previous.pdf'))
                        hashes[role].append(download(url,path))
                row['hashes'] = hashes
                row['identity'] = [hashes['source'][0],hashes['key'][0]]
                twin = identities.get(tuple(row['identity']))
                if twin and twin != name:
                    row.update(state='duplikat',duplicate_of=twin)
                else:
                    source = extract(folder/'source.pdf',folder/'source',True)
                    key = extract(folder/'key.pdf',folder/'key',False)
                    review = {}
                    for number, item in source.items():
                        key_item = key.get(number)
                        review[number] = dict(state='wymagające weryfikacji' if key_item else 'brak dopasowania klucza',
                                              source_pages=item['pages'],key_pages=key_item['pages'] if key_item else [],
                                              check_currency=bool(PROPOSAL.search(" ".join(item['lines']))))
                    save(folder/'candidates.json',review)
                    row.update(state='wyodrębniono',tasks=len(source),matched=len(source.keys() & key.keys()))
                    identities[tuple(row['identity'])] = name
            except (OSError,ValueError,RuntimeError,subprocess.CalledProcessError) as error:
                row.update(state='błąd',error=str(error))
        rows[name] = row
        save(registry,rows)
        print(name,row['state'],row.get('tasks',''),flush=True)
    print(dict(Counter(row['state'] for row in rows.values())))

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=Path('archive-work'))
    parser.add_argument('--edition',type=int)
    parser.add_argument('--refresh',action='store_true')
    args = parser.parse_args()
    run(args.root,args.edition,args.refresh)
