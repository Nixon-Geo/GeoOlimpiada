"""Find unambiguous colour-marked alternatives in the cached official keys."""
import argparse
import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path

import fitz
from archive_worksheets import QUESTION
from archive_release import question_text

GROUP = re.compile(r'\(([^()]+/[^()]+)\)')
PALETTE = {0x00b050, 0x008000, 0x009900, 0x339933, 0x00b04f}

def normalized(text):
    return ' '.join(unicodedata.normalize('NFKC',text).split())

def key_regions(path):
    tasks = defaultdict(list)
    number = None
    with fitz.open(path) as doc:
        for page in doc:
            for block in page.get_text('dict',sort=True)['blocks']:
                for line in block.get('lines',[]):
                    spans = line['spans']
                    text = ''.join(span['text'] for span in spans)
                    header = QUESTION.match(text)
                    if header:
                        number = int(header[1])
                    if number is not None:
                        tasks[number].extend((span['text'],span['color'],page.number+1) for span in spans)
                        tasks[number].append((' ',0,page.number+1))
    return tasks

def marks(spans):
    text = ''.join(span[0] for span in spans)
    colors = [value for part,color,page in spans for value in [(color,page)] * len(part)]
    choices = defaultdict(list)
    for group in GROUP.finditer(text):
        pieces = re.split('/',group[1])
        marker, offset = [],group.start(1)
        for option in pieces:
            ink = [(color,page) for char,(color,page) in zip(option,colors[offset:]) if char.isalnum()]
            marker.append(ink)
            offset += len(option)+1
        selected = [i for i,ink in enumerate(marker) if ink and all(color in PALETTE for color,_ in ink)]
        if len(selected)!=1 or any(color in PALETTE for i,ink in enumerate(marker) if i!=selected[0] for color,_ in ink):
            continue
        options = tuple(map(normalized,pieces))
        if len(options) not in range(3,7) or len(set(options)) != len(options):
            continue
        choices[options].append((selected[0],sorted({page for ink in marker for _,page in ink})))
    return {options:hits[0] for options,hits in choices.items() if len(hits)==1}

def proposed(root):
    registry = json.loads((root/'registry.json').read_text())
    for name,row in registry.items():
        if 'directory' not in row:
            continue
        folder = root/row['directory']
        if not (folder/'source/index.json').exists():
            continue
        regions = key_regions(folder/'key.pdf')
        for n,candidate in json.loads((folder/'source/index.json').read_text())['tasks'].items():
            text = question_text(candidate)
            answers = marks(regions[int(n)])
            groups = list(GROUP.finditer(text))
            if not groups:
                continue
            hits = [answers.get(tuple(map(normalized,g[1].split('/')))) for g in groups]
            if any(hits):
                yield name,n,candidate['pages'],hits,text

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=Path('archive-work'))
    args = parser.parse_args()
    for name,n,pages,hits,text in proposed(args.root):
        status = 'FULL' if all(hits) else 'PART'
        print(f'{name} {n} {status} {sum(bool(hit) for hit in hits)}/{len(hits)} {pages} {normalized(text)[:460]}')
