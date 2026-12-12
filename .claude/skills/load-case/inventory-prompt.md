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
   example `2025-06-09T10:15:00+10:00`, and say how much of the date is known in
   `date_precision`: `exact` (to the minute), `day`, `month`, `range` (give the earliest in
   `occurred_at` and the latest in `occurred_by`) or `unknown`. For `day` or `month` write only
   the date (`2025-06-09`, `2025-06`). Never fill in a time to make a value complete. Say where the
   date comes from in `date_basis`.
6. **Don't settle conflicts.** If two documents disagree (a date, a reference, a name), record
   both in `discrepancies` with where each comes from. Don't pick one.
7. **Don't force things to fit.** If something has no proper place in the format, put it in
   `doesnt_fit` with a short reason and what you think it needs. That list is one of the most
   useful things you can give me.
8. **No commentary inside the YAML.** There are no free notes fields. A source gets a one-line
   `summary` (300 characters at most). Keep analysis and arguments in `findings`, and anything
   else in `doesnt_fit` or `unknowns`.
9. **Use the app's words.** Fields marked "term" take a short name from a list the app keeps.
   Use a name from the list given beside the field when one fits. If none fits, write a new
   short name: the loader asks me before adding it to the list.
10. **Pseudonymous cases.** If I use a pseudonym in this case, write only the pseudonym, never
    the real name or anything that identifies the person, anywhere in the inventory. I type the
    protected words into the app myself.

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
  body, person or authority the overview missed, add it under `new_shared` in that batch. A
  source or deadline that belongs to several matters is written out once, in the batch of the
  first, with all its matters in `matters`.
- **Last batch `99-loose-ends`**: `background` (documents not tied to any proceeding),
  `discrepancies`, `doesnt_fit` and `unknowns` across the whole case, and a self-check: for each
  document in the project, which source key it became, or why it was left out.

## Keys

Give every record a short `key` that stays the same in every batch: `b-` for bodies, `p-` for
people, `a-` for authorities, `m-` for matters, `s-` for sources, `d-` for deadlines, `f-` for
findings, `o-` for observations. Link records by key, never by repeating details. Every `basis`
takes the full form shown under `bodies`, with `via` where it applies; elsewhere it is written
short. I am always `p-me`.

## What counts as a source

- Each email is its own source, even when several sit in one thread PDF: give each its own key,
  the same `original.filename`, and its `pages`. An attachment or a document inside a release
  gets `part_of` the email or release it came in.
- A note is a source only if it was made at the time, by a known person, and still exists (for
  example a file note of a call). Recollections written later go in `findings` or `unknowns`.
- A call or meeting is a source with `channel: phone` or `in-person`; a recording or note of it,
  if one exists, is its `original`.

## Format

Leave out any field that doesn't apply rather than writing an empty one, except where a missing
value matters: then write `null` and explain it in `unknowns`.

```yaml
inventory_version: 2
batch: 00-overview # or NN-<matter key>, or 99-loose-ends

case:
  name: '' # what I call this case
  summary: '' # 2-4 sentences
  pseudonymous: false # true if I act under a pseudonym in this case
  pseudonym: '' # the name I use, only if pseudonymous

bodies: # organisations, and anyone known only by a role ("the FOI officer")
  - key: b-example
    name: '' # full official name, exactly; for a role, the role as written
    short_name: ''
    kind: agency # agency | regulator | tribunal | publisher | charity | related-entity | other
    basis:
      - doc: '' # exact title or filename, or null if it came only from a chat
        read: true
        via: # only if it came in through a chat
          chat: '' # the chat's link, or null if you can't find it
          chat_title: ''
          on: '' # date it was uploaded, typed or told
          what: uploaded # uploaded | told | pasted | decided

people: # named individuals, me included (key p-me)
  - key: p-example
    name: '' # as they sign or are named
    aliases: [] # other spellings, e.g. a transcript misspelling
    role: '' # job title as shown, 120 characters at most
    body: b-example # who they act for, if anyone
    audience: everyone # everyone | core: core if only my core group should see it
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
    other_references: [] # other references the body or others used, 60 characters each
    title: ''
    kind: request # request | review | complaint | submission | correspondence | other
    body: b-example
    parent: m-other # the matter this arises from, e.g. the request under review
    status: open # open | waiting-on-them | waiting-on-me | closed | dropped | unknown
    outcome: '' # term, e.g. released in full | released in part | refused | deemed refusal |
    # finalised | withdrawn | out of time | no jurisdiction | upheld | not upheld | no reply
    outcome_on: '' # date of the outcome
    citations: [{ authority: a-example, pinpoint: 's 11A(5)' }] # include the outcome's section
    audience: everyone # everyone | core
    basis: [{ doc: '', read: true }]

sources: # one document or communication: an email, letter, decision, call
  - key: s-example
    matters: [m-example] # every matter it belongs to; none for background documents
    title: ''
    kind: email # term: email | letter | web-form message | request | decision | notice |
    # schedule | released document | submission | article | web page | capture | transcript |
    # message (SMS or chat) | call | draft | note made at the time
    summary: '' # one line on what it says or asks, 300 characters at most
    date_precision: exact # exact | day | month | range | unknown
    occurred_at: '' # when sent, received or made; for a range, the earliest
    occurred_by: '' # for a range only: the latest
    date_basis: stated in the document # term: stated in the document | file metadata |
    # filename | publication date | inferred | told
    document_date: '' # when the document itself was made, if different (e.g. a released record)
    direction: sent # sent | received | internal | between-others | published
    channel: email # email | web-form | portal | right-to-know | message | phone | post |
    # in-person | publication; needed for sent and received
    from: p-example # one person or body, by key
    on_behalf_of: b-example # whom the sender acted for, if stated
    to: [b-example]
    cc: []
    bcc: []
    part_of: s-other # the email, release or bundle this sits inside
    pages: '' # where it sits in that file, e.g. '12-14'
    original:
      filename: '' # exact filename in this project, or null; several sources can share one
      held_where: project # project | chat-upload | email-only | online | elsewhere | missing | unknown
      # email-only: only in my forwarded-mail inbox (not Gmail). online: public on the web.
      # missing: no copy of the original exists, only what other documents say.
      locator: null # where to fetch it if not in this project, or null if not known:
      # email-only: mailbox, sender, subject and date. online: public URL, plus an archive URL if
      # known. elsewhere: a Google Drive path or a short description.
      size_bytes: null # file size, or null if not known (over 50 MB is uploaded by hand)
      sha256: null # only if a document states it
      pages: null
    fidelity: original file # term: original file | verbatim | verbatim with gaps | page extract |
    # PDF text extract | machine transcript | summary | known only from another document
    provenance_method: received mail # term: my sent mail | received mail | forwarded-mail inbox |
    # text capture | FOI release | Right to Know download | portal download | web page |
    # web archive | screenshot | pasted in chat | told in chat
    provenance_link: '' # where the copy came from: a web address or chat link
    url: ''
    text: none # full | excerpt | none: how much of the exact text this project holds
    citations: [{ authority: a-example, pinpoint: 'para 17' }]
    audience: everyone # everyone | core
    basis: [{ doc: '', read: true }]

deadlines: # something owed by a date
  - key: d-example
    matters: [m-example]
    summary: ''
    owed_by: b-example # who has to act: a body, or a person such as p-me
    set_by: s-example # the source that set it; leave out when a rule sets it
    set_on: '' # date it was set; required with set_by
    derived: false # true if the due date was worked out from a rule, not stated
    due_on: '' # date
    met_by: s-other # the source that met it, or null
    outcome: missed # met | missed | pending | superseded | unknown
    citations: [{ authority: a-example, pinpoint: 's 15(5)' }] # the rule; required without set_by
    audience: everyone # everyone | core
    basis: [{ doc: '', read: true }]

findings: # conclusions or arguments, each tied to its evidence (not loaded yet)
  - key: f-example
    statement: ''
    supported_by: [s-example]
    status: settled # settled | working | disputed
    basis: [{ doc: '', read: true }]

observations: # things you or I saw happen, e.g. a web page changing (not loaded yet)
  - key: o-example
    what: ''
    observed_at: ''
    url: ''
    evidence: [s-example] # or a capture filename
    basis: [{ doc: '', read: true }]

new_shared: {} # matter batches only: bodies, people or authorities the overview missed

background: # 99-loose-ends only: sources not tied to any proceeding, in the sources format
  - key: s-background-example
    title: ''
    kind: article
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
