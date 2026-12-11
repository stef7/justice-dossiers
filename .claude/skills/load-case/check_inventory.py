"""Check a case inventory (the YAML batches from inventory-prompt.md) before anything is loaded.

Usage: python3 -I check_inventory.py <folder of .yaml batches> [<repo root>]

Prints a Markdown report: broken links and duplicate keys, then every value the app would
refuse or that has no place in it. The app's select options are read from src/collections/*.ts
in the repo root (default: two folders above this file's folder), so the report follows the
current schema. It reads the inventory only and writes nothing.
"""

import collections
import datetime
import glob
import os
import re
import sys

import yaml

SECTIONS = {
    'bodies': 'b',
    'people': 'p',
    'authorities': 'a',
    'matters': 'm',
    'sources': 's',
    'deadlines': 'd',
    'findings': 'f',
    'observations': 'o',
    'background': 's',
}

# Inventory field -> (collection file, field name in the app)
SELECTS = {
    ('matters', 'kind'): ('Matters', 'kind'),
    ('bodies', 'kind'): ('Bodies', 'kind'),
    ('authorities', 'kind'): ('Authorities', 'kind'),
    ('sources', 'direction'): ('Sources', 'direction'),
    ('sources', 'channel'): ('Sources', 'channel'),
    ('deadlines', 'owed_by'): ('Deadlines', 'owedBy'),
}

# Values the app requires: (section, field)
REQUIRED = [
    ('matters', 'reference'),
    ('matters', 'title'),
    ('matters', 'body'),
    ('bodies', 'name'),
    ('authorities', 'citation'),
    ('sources', 'title'),
    ('sources', 'matter'),
    ('sources', 'occurred_at'),
    ('sources', 'direction'),
    ('sources', 'channel'),
    ('deadlines', 'summary'),
    ('deadlines', 'matter'),
    ('deadlines', 'set_by'),
    ('deadlines', 'set_on'),
    ('deadlines', 'due_on'),
]

# Values the app keeps unique across every case, trash included
UNIQUE = [('matters', 'reference'), ('bodies', 'name'), ('authorities', 'citation')]


def app_selects(repo):
    found = {}
    for (section, field), (collection, app_field) in SELECTS.items():
        path = os.path.join(repo, 'src', 'collections', collection + '.ts')
        try:
            text = open(path, encoding='utf-8').read()
        except OSError:
            continue
        match = re.search(
            r"name: '" + app_field + r"',\s*type: 'select',.*?options: \[(.*?)\]", text, re.S
        )
        if match:
            found[(section, field)] = re.findall(r"'([^']+)'", match.group(1))
    return found


def load(folder):
    records = collections.defaultdict(list)  # section -> [(batch, record)]
    for path in sorted(glob.glob(os.path.join(folder, '*.yaml'))):
        doc = yaml.safe_load(open(path, encoding='utf-8')) or {}
        batch = doc.get('batch') or os.path.basename(path)
        for section in SECTIONS:
            for record in doc.get(section) or []:
                records[section].append((batch, record))
        for section, items in (doc.get('new_shared') or {}).items():
            for record in items or []:
                records[section].append((batch, record))
    return merge_overview_matters(records)


def merge_overview_matters(records):
    """The overview lists each matter briefly and its own batch gives it in full.

    Keep the full record, and note where the two disagree on the listed fields.
    """
    full = {
        record.get('key'): record
        for batch, record in records['matters']
        if not str(batch).startswith('00')
    }
    kept, disagree = [], []
    for batch, record in records['matters']:
        key = record.get('key')
        if str(batch).startswith('00') and key in full:
            for field in ('title', 'reference', 'body', 'parent'):
                if record.get(field) != full[key].get(field):
                    disagree.append(f'{key}.{field}: overview {record.get(field)!r}, batch {full[key].get(field)!r}')
            continue
        kept.append((batch, record))
    records['matters'] = kept
    records['_disagree'] = disagree
    return records


def as_list(value):
    if value is None:
        return []
    return value if isinstance(value, list) else [value]


def parse_when(value):
    """Return (kind, problem): kind is datetime, date, partial or None."""
    if value in (None, ''):
        return None, 'missing'
    text = str(value)
    if re.fullmatch(r'\d{4}-\d{2}-\d{2}', text):
        return 'date', None
    if re.fullmatch(r'\d{4}(-\d{2})?', text):
        return 'partial', None
    try:
        parsed = datetime.datetime.fromisoformat(text.replace('Z', '+00:00'))
    except ValueError:
        return None, 'unreadable'
    return ('datetime', None) if parsed.tzinfo else ('datetime', 'no offset')


def main():
    folder = sys.argv[1]
    here = os.path.dirname(os.path.abspath(__file__))
    repo = sys.argv[2] if len(sys.argv) > 2 else os.path.join(here, '..', '..', '..')
    selects = app_selects(repo)
    records = load(folder)

    keys = {}
    problems = collections.defaultdict(list)
    disagree = records.pop('_disagree')
    if disagree:
        problems['Overview and matter batch disagree'] = disagree
    for section, items in records.items():
        for batch, record in items:
            key = record.get('key')
            if not key:
                problems['Records with no key'].append(f'{batch}: {section}')
            elif key in keys:
                problems['Duplicate keys'].append(f'{key} ({keys[key][0]} and {batch})')
            else:
                keys[key] = (batch, section, record)

    def ref(batch, owner, field, value, prefixes):
        for item in as_list(value):
            if item is None:
                continue
            if not isinstance(item, str) or item not in keys:
                problems['Links to keys that do not exist'].append(f'{owner}.{field} -> {item}')
            elif prefixes and keys[item][1] not in prefixes:
                problems['Links to the wrong kind of record'].append(
                    f'{owner}.{field} -> {item} ({keys[item][1]})'
                )

    for key, (batch, section, record) in keys.items():
        if section == 'matters':
            ref(batch, key, 'body', record.get('body'), {'bodies'})
            ref(batch, key, 'parent', record.get('parent'), {'matters'})
        if section in ('sources', 'background'):
            ref(batch, key, 'matter', record.get('matter'), {'matters'})
            ref(batch, key, 'part_of', record.get('part_of'), {'sources', 'background'})
            for field in ('from', 'to', 'counterpart'):
                ref(batch, key, field, record.get(field), {'bodies', 'people'})
        if section == 'deadlines':
            ref(batch, key, 'matter', record.get('matter'), {'matters'})
            for field in ('set_by', 'met_by'):
                ref(batch, key, field, record.get(field), {'sources', 'background'})
        if section == 'people':
            ref(batch, key, 'body', record.get('body'), {'bodies'})
        if section == 'findings':
            ref(batch, key, 'supported_by', record.get('supported_by'), None)
        if section == 'observations':
            ref(batch, key, 'evidence', record.get('evidence'), None)
        for citation in as_list(record.get('citations')):
            if isinstance(citation, dict):
                ref(batch, key, 'citations', citation.get('authority'), {'authorities'})

    fit = collections.defaultdict(list)
    for (section, field), options in selects.items():
        for batch, record in records[section]:
            value = record.get(field)
            if value is not None and value not in options:
                fit[f'`{section}.{field}` value the app has no option for'].append(
                    f"{record.get('key')}: {value} (app: {', '.join(options)})"
                )
    for section, field in REQUIRED:
        for batch, record in records[section]:
            if record.get(field) in (None, '', []):
                fit[f'`{section}.{field}` is required by the app but empty'].append(
                    str(record.get('key'))
                )
    for section, field in UNIQUE:
        seen = collections.defaultdict(list)
        for batch, record in records[section]:
            if record.get(field):
                seen[record[field]].append(record.get('key'))
        for value, owners in seen.items():
            if len(owners) > 1:
                fit[f'`{section}.{field}` must be unique but repeats'].append(
                    f"{value}: {', '.join(owners)}"
                )

    files = collections.defaultdict(list)
    for section in ('sources', 'background'):
        for batch, record in records[section]:
            key = record.get('key')
            original = record.get('original') or {}
            if original.get('filename'):
                files[original['filename']].append(key)
            for field in ('from', 'to', 'counterpart'):
                for item in as_list(record.get(field)):
                    if item in keys and keys[item][1] == 'people':
                        fit['A person where the app takes only a body'].append(
                            f'{key}.{field} -> {item}'
                        )
            if section == 'sources':
                kind, problem = parse_when(record.get('occurred_at'))
                if problem and problem != 'missing':
                    fit[f'`occurred_at` {problem}'].append(f"{key}: {record.get('occurred_at')}")
                elif kind == 'date':
                    fit['`occurred_at` has no time (the app stores a date and time)'].append(key)
                elif kind == 'partial':
                    fit['`occurred_at` is only a month or year'].append(
                        f"{key}: {record.get('occurred_at')}"
                    )
            if len(as_list(record.get('matter'))) > 1:
                fit['A source in more than one matter'].append(key)
    for filename, owners in files.items():
        if len(owners) > 1:
            fit['One file behind several sources (the app allows one source per file)'].append(
                f"{filename}: {', '.join(owners)}"
            )
    for batch, record in records['deadlines']:
        set_on, due_on = record.get('set_on'), record.get('due_on')
        if set_on and due_on and str(due_on) < str(set_on):
            problems['Deadlines due before they were set'].append(str(record.get('key')))

    tally = collections.defaultdict(collections.Counter)
    for section in ('sources', 'background'):
        for batch, record in records[section]:
            tally['document_kind'][record.get('document_kind')] += 1
            tally['held_where'][(record.get('original') or {}).get('held_where')] += 1
            tally['text'][record.get('text')] += 1
    for section, items in records.items():
        for batch, record in items:
            for basis in as_list(record.get('basis')):
                if isinstance(basis, dict):
                    tally['basis read'][basis.get('read')] += 1
                    if basis.get('via'):
                        tally['basis via chat'][bool((basis['via'] or {}).get('chat'))] += 1

    out = ['# Inventory check', '']
    out.append('Records: ' + ', '.join(f'{len(v)} {k}' for k, v in sorted(records.items())))
    out.append('')
    out.append('## Broken in the inventory')
    out.append('')
    if not problems:
        out.append('None.')
    for title, items in problems.items():
        out.append(f'### {title} ({len(items)})')
        out += [f'- {item}' for item in items]
        out.append('')
    out.append('')
    out.append('## Against the app')
    out.append('')
    if not selects:
        out.append('Could not read the app schema; select options were not checked.')
    for title, items in fit.items():
        out.append(f'### {title} ({len(items)})')
        out += [f'- {item}' for item in items]
        out.append('')
    out.append('## Tallies')
    out.append('')
    for name, counter in tally.items():
        out.append(f'- {name}: ' + ', '.join(f'{k}: {v}' for k, v in counter.most_common()))
    print('\n'.join(out))


if __name__ == '__main__':
    main()
