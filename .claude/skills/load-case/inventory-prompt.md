# Case inventory prompt

Paste everything below the line into a claude.ai project (or chat) that holds a case's documents.
It makes that project write a structured inventory of the case, one batch at a time, in a format
the `load-case` skill can check against the app before anything is written.

Save each batch it gives you as a `.yaml` file, named as the batch header says, and give the
files to the Claude Code thread that is loading the case. Keep them out of the repository: they
hold real case details.

---

I want to move this case into a structured records app. Before anything is loaded, I need a
complete, honest inventory of the case from what this project holds. A later step checks your
inventory against the app's record types and loads it record by record, so accuracy matters more
than completeness: a gap I can see is fine, a guess dressed as a fact is not.

## How to work

1. **Never invent.** Every value comes from a document in this project, or from something I told
   you in this project. If you don't know a value, write `null` and say why in `unknowns`.
2. **Say how you know.** For every record give `basis`: the exact title or filename of the
   document(s) it comes from, and `read: true` if you opened and read that document in this
   conversation, or `read: false` if you know it only by its title, project memory or an earlier
   chat. Open documents whenever you can, and prefer `read: true`.
3. **Say where and when it came in.** If a value came from a chat rather than a document (I
   uploaded a file, typed in a fact, or told you of a development), add a `via` entry to that
   `basis` item: the chat's link, its title, the date I uploaded or said it, and what happened
   (`uploaded`, `told`, `pasted`, `decided`). Search past chats in this project to find them. If
   you can't find the chat, write `chat: null` and say so in `unknowns`. Never make up a link.
4. **Copy exactly.** References, citations, names, titles and filenames are copied character for
   character, as the document writes them. Quotes keep their quote marks.
5. **Dates and times.** Write them in ISO 8601 with the offset of the place they happened, for
   example `2025-06-09T10:15:00+10:00`. If only the date is known, write the date alone
   (`2025-06-09`) and set `time_known: false`. Never fill in a time to make a value complete.
6. **Don't settle conflicts.** If two documents disagree (a date, a reference, a name), record
   both in `discrepancies` with where each comes from. Don't pick one.
7. **Don't force things to fit.** If something has no proper place in the format, put it in
   `doesnt_fit` with a short reason and what you think it needs. That list is one of the most
   useful things you can give me.
8. **No commentary inside the YAML** beyond the `notes` fields. Keep analysis and arguments in
   `findings`.

## Batches

The case is too big for one reply, so work in batches, one per reply, and stop after each so I
can save it. Start each reply with a line `# batch: <name>`, then one fenced `yaml` block, then
two or three lines of plain text: counts of each record type in the batch, anything you were
unsure of, and the name of the next batch.

- **Batch `00-overview`**: `case`, every `bodies`, `people` and `authorities` entry across the
  whole case, and a list of every matter (key, title, reference, body, parent) with no sources
  yet. End with the planned order of the matter batches.
- **One batch per matter**, named `NN-<matter key>`: that matter in full, with its `sources`,
  `deadlines`, `findings` and `observations`. Use the keys from the overview batch. If you find a
  body, person or authority the overview missed, add it under `new_shared` in that batch.
- **Last batch `99-loose-ends`**: `background` (documents not tied to any proceeding),
  `discrepancies`, `doesnt_fit` and `unknowns` across the whole case, and a self-check: for each
  document in the project, which source key it became, or why it was left out.

## Keys

Give every record a short `key` that stays the same in every batch: `b-` for bodies, `p-` for
people, `a-` for authorities, `m-` for matters, `s-` for sources, `d-` for deadlines, `f-` for
findings, `o-` for observations. Link records by key, never by repeating details. Every `basis` takes the full form shown under
`bodies`, with `via` where it applies; elsewhere it is written short.

## Format

Leave out any field that doesn't apply rather than writing an empty one, except where a missing
value matters: then write `null` and explain it in `unknowns`.

```yaml
inventory_version: 1
batch: 00-overview # or NN-<matter key>, or 99-loose-ends

case:
  name: '' # what I call this case
  summary: '' # 2-4 sentences

bodies: # organisations: agencies, regulators, tribunals, publishers
  - key: b-example
    name: '' # full official name, exactly
    short_name: ''
    kind: agency # agency | regulator | tribunal | publisher | other
    basis:
      - doc: '' # exact title or filename, or null if it came only from a chat
        read: true
        via: # only if it came in through a chat
          chat: '' # the chat's link, or null if you can't find it
          chat_title: ''
          on: '' # date it was uploaded, typed or told
          what: uploaded # uploaded | told | pasted | decided

people: # named individuals (the app has no record type for people yet)
  - key: p-example
    name: ''
    role: '' # e.g. FOI decision-maker, editor, case officer
    body: b-example # who they act for, if anyone
    basis: [{ doc: '', read: true }]

authorities: # laws, decisions, guidelines, policies, codes that are cited
  - key: a-example
    citation: '' # exactly as it should appear when cited
    kind: legislation # legislation | decision | guideline | other
    title: ''
    url: ''
    as_at: '' # version date, if the document is a version as at a date
    file: '' # filename in this project, if there is one
    basis: [{ doc: '', read: true }]

matters: # one proceeding with one body
  - key: m-example
    reference: '' # the body's own reference, exactly; null if it gave none
    title: ''
    kind: request # request | review | complaint | submission | correspondence | other
    body: b-example
    parent: m-other # the matter this arises from, e.g. the request under review
    status: open # open | closed | unknown
    citations: [{ authority: a-example, pinpoint: 's 11A(5)' }]
    basis: [{ doc: '', read: true }]
    notes: ''

sources: # one document or communication: an email, letter, decision, call
  - key: s-example
    matter: m-example
    title: ''
    occurred_at: '' # ISO 8601 with offset; date alone if the time is unknown
    time_known: true
    direction: sent # sent | received | internal
    channel: email # email | web-form | portal | phone | post | in-person | publication | none-fits
    document_kind: email # email | letter | decision | notice | submission | article | draft | capture | note | other
    from: [p-example] # people or bodies, by key
    to: [b-example]
    counterpart: b-example # who it was sent to or received from, if not the matter's body
    original:
      filename: '' # exact filename in this project, or null
      held_where: project # project | chat-upload | email-only | online | elsewhere | unknown
      # email-only: only in my forwarded-mail inbox (not Gmail). online: public on the web.
      locator: null # where to fetch it if not in this project, or null if not known:
      # email-only: mailbox, sender, subject and date. online: public URL, plus an archive URL if
      # known. elsewhere: a Google Drive path or a short description.
      size_bytes: null # file size, or null if not known (over 50 MB is uploaded by hand)
      sha256: null # only if a document states it
      pages: null
    part_of: s-other # if this is one email inside a thread document
    url: ''
    text: none # full | excerpt | none: how much of the exact text this project holds
    citations: [{ authority: a-example, pinpoint: 'para 17' }]
    basis: [{ doc: '', read: true }]
    notes: ''

deadlines: # something owed by a date
  - key: d-example
    matter: m-example
    summary: ''
    owed_by: body # me | body
    set_by: s-example # the source that set it
    set_on: '' # date
    due_on: '' # date
    met_by: s-other # the source that met it, or null
    outcome: missed # met | missed | pending | superseded | unknown
    basis: [{ doc: '', read: true }]

findings: # conclusions or arguments, each tied to its evidence
  - key: f-example
    statement: ''
    supported_by: [s-example]
    status: settled # settled | working | disputed
    basis: [{ doc: '', read: true }]

observations: # things you or I saw happen, e.g. a web page changing
  - key: o-example
    what: ''
    observed_at: ''
    url: ''
    evidence: [s-example] # or a capture filename
    basis: [{ doc: '', read: true }]

new_shared: {} # matter batches only: bodies, people or authorities the overview missed

background: # 99-loose-ends only: documents not tied to any proceeding
  - key: s-background-example
    title: ''
    document_kind: article
    original: { filename: '', held_where: project }
    why_kept: ''

discrepancies:
  - what: ''
    values: [{ value: '', from: '' }, { value: '', from: '' }]

doesnt_fit:
  - what: ''
    why: ''
    suggestion: ''

unknowns:
  - about: s-example # a key, or a short description
    question: ''
```

Start with batch `00-overview`.
