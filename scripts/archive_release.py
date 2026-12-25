#!/usr/bin/env python3
"""Convert reviewed tasks into one compatible ZIP. All answers come from the paired key."""
import argparse
import hashlib
import json
import re
import shutil
import subprocess
from pathlib import Path

import fitz
from archive_worksheets import save

SPACE = re.compile(r'\s+')
SQUARE = '\uf063'
BOX = re.compile(r'\([^()]* / [^()]*\)|\.{4,}')

def flat(value):
    return SPACE.sub(' ',value).strip()

def symbols(pdf, page):
    green = []
    with fitz.open(pdf) as doc:
        for block in doc[page-1].get_text('dict')['blocks']:
            for line in block.get('lines',[]):
                for span in line['spans']:
                    color = span['color']
                    if (color >> 16) < 40 and ((color >> 8) & 255) > 100 and flat(span['text']):
                        green.append(flat(span['text']))
    return green

def document(kind, items, **extra):
    return dict(schema_version='1.0.0',dataset_type=kind,items=items,**extra)

def question_text(candidate):
    lines = candidate['lines'][1:]
    return '\n'.join(line for line in lines if not re.fullmatch(r'\s*-\d+r?/\d+-\s*',line)).strip()

def qualified(root, spec, output):
    registry = json.loads((root/'registry.json').read_text())
    row = registry[spec['archive_id']]
    folder = root/row['directory']
    source, key = folder/'source.pdf',folder/'key.pdf'
    for name,pdf in [('source',source),('key',key)]:
        digest = hashlib.sha256(pdf.read_bytes()).hexdigest()
        if digest != spec['sha256'][name]:
            raise ValueError(f'Nie zgadza się suma kontrolna {name}. Wymagany ponowny przegląd.')
    extraction = json.loads((folder/'source/index.json').read_text())
    key_index = json.loads((folder/'key/index.json').read_text())['tasks']
    output.mkdir(parents=True,exist_ok=True)
    (output/'illustrations').mkdir(exist_ok=True)
    edition = spec['archive_id'].split('/')[0]
    parents, items, topics = [],[],[]
    review = dict(version=1,texts={},layouts={},assets={})
    qualified_tasks = set()
    for task in spec['tasks']:
        number = task['number']
        key_task = key_index[str(number)]
        if number in qualified_tasks or task['key_page'] not in key_task['pages']:
            raise ValueError(f'Znacznik zadania lub strona klucza nie pasują do zadania {number}.')
        qualified_tasks.add(number)
        candidate = extraction['tasks'][str(number)]
        page = candidate['pages'][0]
        parent = f"{edition}_II_P{row['session']}_Q{number:02d}"
        topic = f"{edition}.p{row['session']}.q{number}"
        text = question_text(candidate).removesuffix('Prawa autorskie zastrzeżone').rstrip()
        parts, layout, illustrations = [],[],[]
        for picture in task.get('pictures',[]):
            image = next(im for im in extraction['images'] if im['path']==picture['file'] and im['page'] in candidate['pages'])
            name = 'illustrations/'+image['path']
            shutil.copyfile(folder/'source'/picture['file'],output/name)
            illustrations.append(dict(path=name,pdf_page=image['page'],bbox_pt=image['bbox_pt'],description=picture['label']))
            review['assets'][name] = name
        def add(label,prompt,answer,options=None,kind='wybór z czterech'):
            if not answer or options and any(a not in options for a in (answer if isinstance(answer,list) else [answer])):
                raise ValueError(f'Niekompletny klucz zadania {number}, {label}')
            id = f'{parent}_{label}'
            if id in parts:
                raise ValueError('Powtórzony podpunkt '+id)
            parts.append(id)
            data = {'options':options} if options else {'answer_format':'exact_text'}
            items.append(dict(id=id,edition_id=edition,stage=2,session=row['session'],parent_id=parent,
                question_number=number,subpart_id=label,pdf_page=page,prompt=prompt,answer=answer,data=data,
                type=kind,points=None,grading_criteria=None,difficulty=3,topic_ids=[topic],required_skills=[],
                solution_steps=[],geographic_explanation='',verification_status='verified_pdf',
                explanation_provenance='official_key',illustrations=illustrations,source='source.pdf',
                official_source=dict(worksheet=row['source'][0],key=row['key'][0],worksheet_pages=candidate['pages'],key_pages=[task['key_page']])))
            return id
        kind = task['kind']
        if kind == 'reviewed':
            def reviewed_field(entry):
                options = entry.get('options')
                field_type = 'otwarte' if not options else 'wielokrotny wybór' if isinstance(entry['answer'],list) else 'wybór z czterech'
                identifier = add(entry['label'],entry['prompt'],entry['answer'],options,field_type)
                if entry.get('manual'):
                    items[-1]['data'] = {}
                return identifier
            if task.get('legend'):
                review.setdefault('option_texts',{})[parent] = task['legend']
            for block in task['blocks']:
                if 'crop' in block:
                    name = f"illustrations/q{number}-{len(illustrations)+1}.png"
                    with fitz.open(source) as pdf:
                        pdf[block['page']-1].get_pixmap(matrix=fitz.Matrix(3,3),clip=fitz.Rect(block['crop'])).save(output/name)
                    illustrations.append(dict(path=name,pdf_page=block['page'],bbox_pt=block['crop'],description=block['title']))
                    review['assets'][name] = name
                    layout.append(dict(art=name))
                elif 'entries' in block:
                    ids = [reviewed_field(entry) for entry in block['entries']]
                    layout.append(dict(matrix=ids,heading=block['heading'],options=block['options'],maxPerRow=1,maxTotal=len(ids)))
                elif 'label' in block:
                    layout.append(dict(part=reviewed_field(block),kind='field'))
                else:
                    layout.append(block)
            for item in items[-len(parts):]:
                item['official_source'].update(worksheet_pages=task['pages'],key_pages=task['pages'])
        elif kind == 'matched-choices':
            from archive_marks import GROUP, key_regions, marks, normalized
            source_text = text
            # Marks are selected only within the numbered task in the pinned key.
            lookup = marks(key_regions(key)[number])
            if task.get('from'):
                _, marker, tail = text.partition(task['from'])
                if not marker:
                    raise ValueError('Brak początku kwalifikowanego podpunktu.')
                text = marker + tail
            if task.get('before'):
                text, marker, _ = text.partition(task['before'])
                if not marker:
                    raise ValueError('Brak końca kwalifikowanego podpunktu.')
            if re.search(r'\.{4,}|…{2,}|'+SQUARE,text):
                raise ValueError('W treści zostało pole bez obsługi.')
            def substitute(match):
                options = [flat(p) for p in match[1].split('/')]
                selected, pages = lookup[tuple(map(normalized,options))]
                code = task.get('prefix','') + str(len(parts)+1)
                id = add(code,'Uzupełnij lukę '+code,options[selected],options)
                items[-1]['official_source']['key_pages'] = pages
                return '{{'+id+'}}'
            inline = GROUP.sub(substitute,text).strip()
            if len(parts) != task['count']:
                raise ValueError('Liczba wariantów różni się od przeglądu.')
            if task.get('common'):
                common, marker, _ = source_text.partition(task['common'])
                if not marker:
                    raise ValueError('Nie znaleziono wspólnego polecenia.')
                layout.append(dict(text=common.strip()))
            layout.extend(dict(art=img['path']) for img in illustrations)
            layout.append(dict(text=inline))
        elif kind == 'matched-boxes':
            from archive_checks import key_boxes, options as check_options
            keyed = key_boxes(key)[number]
            lookup = {}
            for entry in check_options(''.join(c for c,_ in keyed)):
                crosses = [i for i,c in enumerate(re.findall('[□☒]',entry[-1])) if c=='☒']
                if len(crosses)==1:
                    if entry[:3] in lookup:
                        raise ValueError('Powtórzony blok klucza.')
                    lookup[entry[:3]] = (crosses[0],keyed[entry[3]][1])
            source_groups = check_options(text)
            intro, marker, _ = text.partition(task['intro_before']) if task.get('intro_before') else (text[:source_groups[0][3]],'','')
            if intro.strip():
                layout.append(dict(text=intro.strip()))
            layout.extend(dict(art=img['path']) for img in illustrations)
            visible = [intro.strip()]
            for group in source_groups:
                label,prompt,options,_,_,_ = group
                if label not in task['groups']:
                    continue
                selected,page_key = lookup[group[:3]]
                id = add(label,prompt,options[selected],list(options))
                items[-1]['official_source']['key_pages'] = [page_key]
                visible.append(label+'. '+prompt+'\n'+'\n'.join('□ '+o for o in options))
                layout.append(dict(part=id,kind='options'))
            if len(parts) != len(task['groups']):
                raise ValueError('Nie wszystkie wybrane kwadraty mają zweryfikowany klucz.')
            text = '\n\n'.join(visible)
        elif kind == 'green-cloze':
            original_text = text
            remainder = ''
            if task.get('before'):
                text, marker, remainder = text.partition(task['before'])
                if not marker:
                    raise ValueError('Nie rozpoznano końca zadania '+str(number))
            answers = iter(symbols(key,task['key_page']))
            def field(match):
                answer = next(answers,None)
                code = task.get('prefix','') + str(len(parts)+1)
                options = [flat(v) for v in match[0][1:-1].split('/')] if match[0].startswith('(') else None
                if answer is None:
                    raise ValueError('Za mało oznaczeń klucza w zadaniu '+str(number))
                return '{{'+add(code,'Uzupełnij lukę '+code,answer,options)+'}}'
            edited = BOX.sub(field,text).strip()
            if len(parts) != task['count']:
                raise ValueError('Niezgodna liczba luk w zadaniu '+str(number))
            layout.append(dict(text=edited))
            remaining = list(answers)
            if task.get('diagram'):
                legends = dict(re.findall(r'(?m)^\s*([1-9])\s+[–-]\s+([^\n]+)',remainder))
                slots = []
                declared = task['diagram']['slots']
                if sorted(remaining) != sorted(str(slot[0]) for slot in declared) or len(illustrations) != 1:
                    raise ValueError('Niezgodny klucz diagramu lub brak ilustracji')
                for i,(official,x,y,width) in enumerate(declared,1):
                    id = add('B'+str(i),'Prostokąt '+str(i),str(official),list(legends))
                    items[-1]['data']['option_texts'] = legends
                    slots.append([id,x,y,width])
                layout.append(dict(text=(marker+remainder).strip()))
                layout.append(dict(diagram=illustrations[0]['path'],slots=slots))
                text = original_text
            elif remaining:
                raise ValueError('Nadmiar oznaczeń klucza w zadaniu '+str(number))
        elif kind == 'checkboxes':
            symbol = task.get('separator','•')
            positions = list(re.finditer(r'(?m)^\s*([A-E])\.\s*' if symbol=='.' else r'(?m)^\s*•\s*',text))
            if len(positions) != len(task['chosen']):
                raise ValueError('Niezgodna liczba bloków odpowiedzi w zadaniu '+str(number))
            layout.append(dict(text=flat(text[:positions[0].start()])))
            layout.extend(dict(art=img['path']) for img in illustrations)
            visible = [text[:positions[0].start()].strip()]
            for i,(position,choice) in enumerate(zip(positions,task['chosen'])):
                block = text[position.end():positions[i+1].start() if i+1<len(positions) else len(text)]
                if choice is None:
                    continue
                prompt,*options = map(flat,block.split(SQUARE))
                if len(options) != 4:
                    raise ValueError(f'Nie znaleziono czterech opcji zadania {number}, grupa {i+1}')
                label = position[1] if symbol=='.' else str(i+1)
                id = add(label,prompt,options[choice-1],options)
                visible.append(label+'. '+prompt+'\n'+'\n'.join('□ '+o for o in options))
                layout.append(dict(part=id,kind='options'))
            text = '\n\n'.join(visible)
        elif kind == 'aligned-table':
            label = task['table_marker']
            header,marker,_ = text.partition(label)
            if not marker:
                raise ValueError('Brak oznaczenia tabeli.')
            if header.strip():
                layout.append(dict(text=header.strip()))
            # Every key value must be in the same row as its prompt, in the
            # published order. A line with extra columns or an alias is held.
            raw_rows = [re.split(r' {2,}',ln.strip()) for ln in question_text(key_task).splitlines()]
            columns = task['columns']
            variants = task['variants']
            body = []
            for n,prompt in enumerate(task['rows'],1):
                matches = [row for row in raw_rows if row and row[0]==prompt and len(row)==len(columns)]
                if len(matches) != 1 or prompt not in flat(text):
                    raise ValueError('Brak jednoznacznego wiersza '+prompt)
                cells = [prompt]
                for i,(answer,opts) in enumerate(zip(matches[0][1:],variants),1):
                    id = add(f'{n}_{i}',prompt+' · '+columns[i],answer,opts)
                    cells.append('@'+id)
                body.append(cells)
            layout.append(dict(columns=columns,body=body))
            if task.get('after'):
                _,marker,tail = text.partition(task['after'])
                if not marker:
                    raise ValueError('Brak wykazu wariantów tabeli.')
                layout.append(dict(text=(marker+tail).split('Prawa autorskie zastrzeżone')[0].strip()))
        elif kind == 'table':
            header,marker,_ = text.partition(task['table_marker'])
            if not marker:
                raise ValueError('Brak nagłówka tabeli w zadaniu '+str(number))
            layout.append(dict(text=flat(header)))
            options = task['columns']
            for i,(prompt,indices) in enumerate(task['rows'],1):
                if prompt not in flat(re.sub(r'([a-ząćęłńóśźż])-\n\s*([a-ząćęłńóśźż])', r'\1\2', text)) and prompt not in flat(text):
                    raise ValueError('Nie znaleziono oryginalnego wiersza '+prompt)
                add(str(i),prompt,[options[n-1] for n in indices],options,kind='wielokrotny wybór')
            layout.append(dict(matrix=parts.copy(),heading=task['table_marker'],options=options,maxPerRow=task['max_per_row'],maxTotal=task['max_total']))
        else:
            raise ValueError('Nieobsługiwany format '+kind)
        original = question_text(key_task)
        parents.append(dict(id=parent,edition_id=edition,question_number=number,pdf_pages=task.get('pages',[page]),part_ids=parts,
                            original_source_text_with_key=original,exercise_text=text))
        topics.append(dict(id=topic,department=task['department'],theme=task['department'],topic=task['topic'],
                           skills=[],concepts=[],lesson='',related_topic_ids=[],question_ids=parts))
        review['texts'][parent] = text
        review['layouts'][parent] = layout
    if not items:
        raise ValueError('Brak zadań zakwalifikowanych.')
    save(output/'questions.json',document('questions',items,edition_id=edition,parents=parents,school_year=row['school_year'],archive_selection=True))
    save(output/'topics.json',document('topics',topics))
    save(output/'learning_materials.json',document('learning_materials',[]))
    save(output/'exercise_review.json',review)
    shutil.copyfile(source,output/'source.pdf')
    shutil.copyfile(key,output/'key.pdf')
    report = json.loads((folder/'candidates.json').read_text())
    for task in spec['tasks']:
        if 'pages' in task:
            report[str(task['number'])].update(source_pages=task['pages'],key_pages=task['pages'])
        report[str(task['number'])].update(state='zakwalifikowane',excluded_subparts=task.get('excluded_subparts',{}))
    save(output/'qualification.json',report)
    print(spec['archive_id'],len(parents),'zadań,',len(items),'podpunktów')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('review',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--root',type=Path,default=Path('archive-work'))
    parser.add_argument('--zip',type=Path)
    args = parser.parse_args()
    qualified(args.root,json.loads(args.review.read_text()),args.output)
    if args.zip:
        subprocess.run(['node','scripts/worksheet.mjs','pack',str(args.output),str(args.zip)],check=True)
