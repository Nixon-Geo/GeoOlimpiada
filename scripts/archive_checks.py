"""Read crossed checkboxes from vectors in the archived key, with exact option alignment."""
import json
import re
from collections import defaultdict
from pathlib import Path
import fitz
from archive_worksheets import QUESTION
from archive_release import question_text
from archive_marks import normalized

SQUARES = '\uf063□☐'
GROUP = re.compile(r'(?m)^\s*([A-Z]|\d+)[.)]\s*|^\s*[•●]\s*')
OPTION = re.compile('['+SQUARES+']')
FOOT = re.compile(r'^\s*[-–]\d+r?/\d+[-–]\s*$')

def crosses(page):
    boxes = defaultdict(set)
    for drawing in page.get_drawings():
        for item in drawing['items']:
            if item[0] != 'l':
                continue
            a,b = item[1:]
            dx,dy = b.x-a.x,b.y-a.y
            if 5 <= abs(dx) <= 16 and 5 <= abs(dy) <= 16:
                center = (round((a.x+b.x)/2,1),round((a.y+b.y)/2,1))
                boxes[center].add(dx*dy>0)
    return [point for point, slopes in boxes.items() if len(slopes)==2]

def key_boxes(path):
    tasks = defaultdict(list)
    number = None
    with fitz.open(path) as doc:
        for page in doc:
            marks = crosses(page)
            for block in page.get_text('rawdict',sort=True)['blocks']:
                for line in block.get('lines',[]):
                    chars = [char for span in line['spans'] for char in span['chars']]
                    text = ''.join(c['c'] for c in chars)
                    header = QUESTION.match(text)
                    if header:
                        number = int(header[1])
                    if number is None or FOOT.match(text):
                        continue
                    for char in chars:
                        if char['c'] in SQUARES:
                            rect = fitz.Rect(char['bbox']) + (-0.8,-0.8,0.8,0.8)
                            tasks[number].append(('☒' if any(fitz.Point(point) in rect for point in marks) else '□',page.number+1))
                        else:
                            tasks[number].append((char['c'],page.number+1))
                    tasks[number].append(('\n',page.number+1))
    return tasks

def options(text):
    starts = list(GROUP.finditer(text))
    if not starts:
        return []
    result = []
    for i,hit in enumerate(starts):
        end = starts[i+1].start() if i+1<len(starts) else len(text)
        block = text[hit.end():end]
        prompt,*choices = re.split('[□☒'+SQUARES+']',block)
        if not choices:
            continue
        result.append((hit[1] or str(i+1),normalized(prompt),tuple(map(normalized,choices)),hit.start(),end,block))
    return result

def proposed(root):
    registry = json.loads((root/'registry.json').read_text())
    for name,row in registry.items():
        if 'directory' not in row:
            continue
        folder = root/row['directory']
        if not (folder/'source/index.json').exists():
            continue
        keyed = key_boxes(folder/'key.pdf')
        for n,candidate in json.loads((folder/'source/index.json').read_text())['tasks'].items():
            text = question_text(candidate)
            if not OPTION.search(text):
                continue
            chars = keyed[int(n)]
            key_text = ''.join(c for c,_ in chars)
            lookup = defaultdict(list)
            for label,prompt,choices,start,end,block in options(key_text):
                marks = [i for i,v in enumerate(re.findall('[□☒]',block)) if v=='☒']
                if len(marks)==1:
                    lookup[label,prompt,choices].append((marks[0],chars[start][1]))
            matches = [(p,lookup[p[:3]][0]) for p in options(text) if len(lookup[p[:3]])==1]
            if matches:
                yield name,n,matches,text

if __name__ == '__main__':
    for name,n,matches,text in proposed(Path('archive-work')):
        print(name,n,','.join(str(p[0]) for p,_ in matches),normalized(text)[:180])
