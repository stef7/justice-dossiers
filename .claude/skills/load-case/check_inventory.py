"""Check a case inventory (the YAML batches from inventory-prompt.md) before anything is loaded.

Usage: python3 -I check_inventory.py <folder of .yaml batches> [<repo root>]

Prints a Markdown report: broken links and duplicate keys, then every value the app would
refuse or that has no place in it, then the new terms the load would add. The app's select
options and starting terms are read from src/ in the repo root (default: three folders above
this file's folder), so the report follows the current schema. It reads the inventory only and
writes nothing.

Inventories made with version 1 of the prompt still check: their old fields are read the way
the loader maps them and listed under "Old fields", so you can see what a re-run would change.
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
SOURCES = ('sources', 'background')
PARTIES = {'bodies', 'people'}

# Inventory field -> (file under src/, field name in the app)
SELECTS = {
    ('matters', 'kind'): ('collections/Matters', 'kind'),
    ('matters', 'status'): ('collections/Matters', 'status'),
    ('bodies', 'kind'): ('collections/Bodies', 'kind'),
    ('authorities', 'kind'): ('collections/Authorities', 'kind'),
    ('sources', 'direction'): ('collections/Sources', 'direction'),
    ('sources', 'channel'): ('collections/Sources', 'channel'),
    ('sources', 'date_precision'): ('collections/Sources', 'datePrecision'),
}
for _section in ('people', 'matters', 'sources', 'deadlines'):
    SELECTS[(_section, 'audience')] = ('access/audience', 'audience')

# Inventory field -> the app's term list it fills
TERMS = {
    ('sources', 'kind'): 'source-kind',
    ('sources', 'fidelity'): 'fidelity',
    ('sources', 'provenance_method'): 'provenance-method',
    ('sources', 'date_basis'): 'date-basis',
    ('matters', 'outcome'): 'matter-outcome',
}

# Values the app always requires: (section, field)
REQUIRED = [
    ('matters', 'title'),
    ('matters', 'kind'),
    ('matters', 'body'),
    ('bodies', 'name'),
    ('bodies', 'kind'),
    ('people', 'name'),
    ('authorities', 'citation'),
    ('authorities', 'kind'),
    ('sources', 'title'),
    ('sources', 'direction'),
    ('deadlines', 'summary'),
    ('deadlines', 'owed_by'),
    ('deadlines', 'due_on'),
]

# Values the app keeps unique across every case, trash included
UNIQUE = [('matters', 'reference'), ('bodies', 'name'), ('authorities', 'citation')]

# Text limits: (section, field) -> most characters
LIMITS = {
    ('authorities', 'citation'): 120,
    ('authorities', 'title'): 150,
    ('bodies', 'name'): 120,
    ('bodies', 'short_name'): 40,
    ('deadlines', 'summary'): 150,
    ('matters', 'reference'): 40,
    ('matters', 'title'): 120,
    ('matters', 'other_references'): 60,
    ('people', 'name'): 60,
    ('people', 'aliases'): 60,
    ('people', 'role'): 120,
    ('sources', 'title'): 150,
    ('sources', 'summary'): 300,
    ('sources', 'pages'): 30,
    ('background', 'title'): 150,
}

# Version 1 fields: field -> what the loader does with it now
OLD_FIELDS = {
    ('sources', 'matter'): 'read as `matters`',
    ('background', 'matter'): 'read as `matters`',
    ('deadlines', 'matter'): 'read as `matters`',
    ('sources', 'document_kind'): 'read as the `kind` term',
    ('background', 'document_kind'): 'read as the `kind` term',
    ('sources', 'time_known'): 'read as `date_precision` (false means day)',
    ('sources', 'counterpart'): 'no field: use `to` or `from`',
    ('sources', 'notes'): 'no field: goes to the load log',
    ('matters', 'notes'): 'no field: goes to the load log',
}


def read_src(repo, name):
    try:
        return open(os.path.join(repo, 'src', name + '.ts'), encoding='utf-8').read()
    except OSError:
        return None


def app_selects(repo):
    found = {}
    for key, (name, app_field) in SELECTS.items():
        text = read_src(repo, name)
        if not text:
            continue
        match = re.search(
            r"name: '" + app_field + r"',\s*type: 'select',.*?options: \[(.*?)\]", text, re.S
        )
        if match:
            options = re.sub(r"label: '[^']*',?", '', match.group(1))
            found[key] = re.findall(r"'([^']+)'", options)
    return found


def app_terms(repo):
    """The terms each list starts with, from termSeeds.ts."""
    text = read_src(repo, 'collections/termSeeds') or ''
    return {
        name: re.findall(r"'([^']+)'", body)
        for name, body in re.findall(r"'?([a-z-]+)'?: \[(.*?)\]", text, re.S)
    }


def load(folder):
    records = collections.defaultdict(list)  # section -> [(batch, record)]
    cases = []
    for path in sorted(glob.glob(os.path.join(folder, '*.yaml'))):
        doc = yaml.safe_load(open(path, encoding='utf-8')) or {}
        batch = doc.get('batch') or os.path.basename(path)
        if doc.get('case'):
            cases.append((batch, doc['case']))
        for section in SECTIONS:
            for record in doc.get(section) or []:
                records[section].append((batch, record))
        for section, items in (doc.get('new_shared') or {}).items():
            for record in items or []:
                records[section].append((batch, record))
    return merge_overview_matters(records), cases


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
                    disagree.append(
                        f'{key}.{field}: overview {record.get(field)!r}, batch {full[key].get(field)!r}'
                    )
            continue
        kept.append((batch, record))
    records['matters'] = kept
    records['_disagree'] = disagree
    return records


def as_list(value):
    if value is None:
        return []
    return value if isinstance(value, list) else [value]


def matters_of(record):
    return as_list(record.get('matters')) or as_list(record.get('matter'))


def empty(value):
    return value in (None, '', [])


def shape(value):
    """Return (kind, problem): kind is datetime, day, month, year or None."""
    if empty(value):
        return None, None
    text = str(value)
    if re.fullmatch(r'\d{4}-\d{2}-\d{2}', text):
        return 'day', None
    if re.fullmatch(r'\d{4}-\d{2}', text):
        return 'month', None
    if re.fullmatch(r'\d{4}', text):
        return 'year', None
    try:
        parsed = datetime.datetime.fromisoformat(text.replace('Z', '+00:00'))
    except ValueError:
        return None, 'unreadable'
    return ('datetime', None) if parsed.tzinfo else ('datetime', 'no offset')


def precision_of(record):
    """The record's date precision, and whether it had to be worked out."""
    given = record.get('date_precision')
    if given:
        return given, False
    if record.get('time_known') is False:
        return 'day', True
    kind, _ = shape(record.get('occurred_at'))
    worked_out = {'datetime': 'exact', 'day': 'day', 'month': 'month', 'year': 'range'}
    return worked_out.get(kind, 'unknown'), True


def check_dates(key, record, fit, old):
    precision, worked_out = precision_of(record)
    if worked_out:
        old['`sources.date_precision` not given: worked out from `occurred_at`'] += 1
    start, end = record.get('occurred_at'), record.get('occurred_by')
    kind, problem = shape(start)
    if problem:
        fit[f'`occurred_at` {problem}'].append(f'{key}: {start}')
        return
    expected = {'exact': 'datetime', 'day': 'day', 'month': 'month'}.get(precision)
    if precision == 'unknown':
        if not empty(start):
            fit['`occurred_at` given but precision is unknown'].append(key)
    elif empty(start):
        fit['`occurred_at` is required unless the date is unknown'].append(key)
    elif kind == 'year':
        fit['`occurred_at` is only a year (give a range)'].append(f'{key}: {start}')
    elif expected and kind != expected:
        fit[f'`occurred_at` does not match precision {precision}'].append(f'{key}: {start}')
    if precision == 'range':
        if empty(end):
            fit['A range needs `occurred_by`'].append(key)
        elif str(end) <= str(start):
            fit['`occurred_by` is not after `occurred_at`'].append(f'{key}: {start} .. {end}')
    elif not empty(end):
        fit['`occurred_by` is only for a range'].append(key)


def main():
    folder = sys.argv[1]
    here = os.path.dirname(os.path.abspath(__file__))
    repo = sys.argv[2] if len(sys.argv) > 2 else os.path.join(here, '..', '..', '..')
    selects = app_selects(repo)
    terms = app_terms(repo)
    records, cases = load(folder)

    keys = {}
    problems = collections.defaultdict(list)
    fit = collections.defaultdict(list)
    new_terms = collections.defaultdict(collections.Counter)
    old = collections.Counter()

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

    def ref(owner, field, value, kinds, legacy=()):
        for item in as_list(value):
            if item is None or item in legacy:
                continue
            if not isinstance(item, str) or item not in keys:
                problems['Links to keys that do not exist'].append(f'{owner}.{field} -> {item}')
            elif kinds and keys[item][1] not in kinds:
                problems['Links to the wrong kind of record'].append(
                    f'{owner}.{field} -> {item} ({keys[item][1]})'
                )

    for key, (batch, section, record) in keys.items():
        if section == 'matters':
            ref(key, 'body', record.get('body'), {'bodies'})
            ref(key, 'parent', record.get('parent'), {'matters'})
        if section in SOURCES:
            ref(key, 'matters', matters_of(record), {'matters'})
            ref(key, 'part_of', record.get('part_of'), set(SOURCES))
            for field in ('from', 'on_behalf_of', 'to', 'cc', 'bcc', 'counterpart'):
                ref(key, field, record.get(field), PARTIES)
        if section == 'deadlines':
            ref(key, 'matters', matters_of(record), {'matters'})
            ref(key, 'owed_by', record.get('owed_by'), PARTIES, legacy=('me', 'body'))
            for field in ('set_by', 'met_by'):
                ref(key, field, record.get(field), set(SOURCES))
        if section == 'people':
            ref(key, 'body', record.get('body'), {'bodies'})
        if section == 'findings':
            ref(key, 'supported_by', record.get('supported_by'), None)
        if section == 'observations':
            ref(key, 'evidence', record.get('evidence'), None)
        for citation in as_list(record.get('citations')):
            if isinstance(citation, dict):
                ref(key, 'citations', citation.get('authority'), {'authorities'})

    for batch, case in cases:
        if case.get('pseudonymous') and empty(case.get('pseudonym')):
            fit['The inventory says pseudonymous but gives no `pseudonym` (the app treats a blank pseudonym as real names)'].append(batch)

    for (section, field), options in selects.items():
        for batch, record in records[section]:
            value = record.get(field)
            if value is not None and value != 'none-fits' and value not in options:
                fit[f'`{section}.{field}` value the app has no option for'].append(
                    f"{record.get('key')}: {value} (app: {', '.join(options)})"
                )
    for section, field in REQUIRED:
        for batch, record in records[section]:
            if empty(record.get(field)):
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
    for (section, field), limit in LIMITS.items():
        for batch, record in records[section]:
            for value in as_list(record.get(field)):
                if isinstance(value, str) and len(value) > limit:
                    fit[f'`{section}.{field}` over {limit} characters'].append(
                        f"{record.get('key')}: {len(value)}"
                    )
    for (section, field), note in OLD_FIELDS.items():
        for batch, record in records[section]:
            if field in record:
                old[f'`{section}.{field}`: {note}'] += 1

    def term(section, field, value):
        if empty(value):
            return
        listed = terms.get(TERMS[(section, field)])
        if listed is not None and value not in listed:
            new_terms[TERMS[(section, field)]][value] += 1

    for batch, record in records['matters']:
        term('matters', 'outcome', record.get('outcome'))
        if record.get('outcome_on') and empty(record.get('outcome')):
            fit['`outcome_on` given without an `outcome`'].append(str(record.get('key')))

    for section in SOURCES:
        for batch, record in records[section]:
            key = str(record.get('key'))
            for field in ('kind', 'fidelity', 'provenance_method', 'date_basis'):
                term('sources', field, record.get(field))
            if empty(record.get('kind')):
                term('sources', 'kind', record.get('document_kind'))
            if not matters_of(record):
                fit['A source with no matter (the app needs one: use a Background matter)'].append(
                    key
                )
            if record.get('direction') in ('sent', 'received') and empty(record.get('channel')):
                fit['`channel` is required for anything sent or received'].append(key)
            if record.get('channel') == 'none-fits':
                fit['`channel` none-fits: leave empty, or pick or ask for a channel'].append(key)
            if len(as_list(record.get('from'))) > 1:
                fit['`from` has several: the app takes one sender'].append(
                    f"{key}: {', '.join(map(str, as_list(record.get('from'))))}"
                )
            if record.get('pages') and empty(record.get('part_of')):
                fit['`pages` given without `part_of`'].append(key)
            link = record.get('provenance_link')
            if link and not re.fullmatch(r'https?://\S+', str(link)):
                fit['`provenance_link` is not a web address'].append(f'{key}: {link}')
            sha = (record.get('original') or {}).get('sha256')
            if sha and not re.fullmatch(r'[0-9a-f]{64}', str(sha)):
                fit['`original.sha256` is not 64 lowercase hex characters'].append(key)
            if section == 'sources' or record.get('occurred_at'):
                check_dates(key, record, fit, old)

    for batch, record in records['deadlines']:
        key = str(record.get('key'))
        owed = record.get('owed_by')
        if owed == 'me':
            fit["`owed_by: me` (link the case's `p-me` person instead)"].append(key)
        elif owed == 'body':
            fit["`owed_by: body` (the loader uses the first matter's body)"].append(key)
        if not matters_of(record):
            fit['A deadline with no matter'].append(key)
        if empty(record.get('set_by')) and not as_list(record.get('citations')):
            fit['A deadline needs `set_by` or a citation of the rule'].append(key)
        if record.get('set_by') and empty(record.get('set_on')):
            fit['`set_on` is required with `set_by`'].append(key)
        set_on, due_on = record.get('set_on'), record.get('due_on')
        if set_on and due_on and str(due_on) < str(set_on):
            problems['Deadlines due before they were set'].append(key)

    tally = collections.defaultdict(collections.Counter)
    files = collections.Counter()
    for section in SOURCES:
        for batch, record in records[section]:
            original = record.get('original') or {}
            tally['held_where'][original.get('held_where')] += 1
            tally['text'][record.get('text')] += 1
            tally['date_precision'][precision_of(record)[0]] += 1
            if original.get('filename'):
                files[original['filename']] += 1
    shared = sum(1 for count in files.values() if count > 1)
    if shared:
        tally['files']['shared by several sources'] += shared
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
        out += ['None.', '']
    for title, items in problems.items():
        out.append(f'### {title} ({len(items)})')
        out += [f'- {item}' for item in items]
        out.append('')
    out.append('## Against the app')
    out.append('')
    if not selects:
        out += ['Could not read the app schema; select options were not checked.', '']
    if not fit:
        out += ['None.', '']
    for title, items in fit.items():
        out.append(f'### {title} ({len(items)})')
        out += [f'- {item}' for item in items]
        out.append('')
    out.append("## New terms (each needs the owner's OK before it is added)")
    out.append('')
    if not terms:
        out.append('Could not read the starting terms; terms were not checked.')
    elif not new_terms:
        out.append('None.')
    for name, counter in new_terms.items():
        out.append(f'- {name}: ' + ', '.join(f'{k} ({v})' for k, v in counter.most_common()))
    out.append('')
    if old:
        out.append('## Old fields (inventory version 1)')
        out.append('')
        out += [f'- {name} ({count})' for name, count in old.items()]
        out.append('')
    out.append('## Tallies')
    out.append('')
    for name, counter in tally.items():
        out.append(f'- {name}: ' + ', '.join(f'{k}: {v}' for k, v in counter.most_common()))
    print('\n'.join(out))


if __name__ == '__main__':
    main()
