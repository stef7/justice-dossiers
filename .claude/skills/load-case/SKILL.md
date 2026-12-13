---
name: load-case
description: Check a case inventory against the app's record types, then load it into the app one matter at a time, with a dry run, the owner's OK, a read-back check and a log for every batch. Use when asked to load, import or migrate case data, or to check whether the app can hold a case.
---

# Load a case

Real case data is about to go into a database that keeps every version forever and refuses
duplicates. A wrong write is cheap to make and slow to undo. So this skill never writes until the
owner has seen exactly what will be written, and it checks every write afterwards.

Three stages, each ending with the owner:

1. **Fit check**: does the app have a proper place for everything in the case?
2. **Load**: one matter per batch: plan, OK, write, read back, log.
3. **Close**: counts, loose ends, what is still to do.

## Where things live

- **The inventory** is produced in the claude.ai project that holds the case, with
  [inventory-prompt.md](inventory-prompt.md). It arrives as `.yaml` batch files.
- **Every file with case content** (the inventory, the gap report, the plans, the load log) stays
  out of the repository. In a project thread, keep them in the project's shared files under
  `case-loading/<case short name>/`. Elsewhere use `case-loading/` at the repository root, which
  git ignores. Never commit, quote in a pull request, or paste into an issue any of it.
- **The app** is reached through the Dossiers connector: `find*`, `create*`, `update*`,
  `findHistory`, `requestUpload` and `attachFile`. It has no delete tool, by design.
- **The record types** are defined in `src/collections/*.ts`, and which of them belong to a case
  in the multi-tenant plugin settings in `src/payload.config.ts`. Read them at the start of every
  run. Do not rely on a summary, this one included: the schema changes.

## Stage 1. Fit check (no writes)

1. **Read the current schema.** For each collection note: required fields, unique fields, select
   options, relationships and what they point to, validation rules, hooks that fill values in
   (such as `sha256`), and whether it belongs to one case, several cases, or is shared.
2. **Check the inventory itself.** Run `python3 -I .claude/skills/load-case/check_inventory.py <folder>`
   first: it finds broken links, duplicate keys and values the app would refuse, reading the
   select options and starting terms from the current schema. It also reads inventories made
   with version 1 of the prompt, and lists the old fields it maps. Then check by hand what it
   can't: that each `date_precision` matches what the document shows, that each `from` is the
   real sender, and that no record in a pseudonymous case names or identifies the person behind
   the pseudonym.
3. **Check against the app.** For every record that has a unique value, look it up with the
   connector's `find`, passing `trash: true`: a record in the trash still holds its unique value.
   Look up a matter with no reference by its title, body and case.
   Mark each as new, already there (same values), or already there with different values.
4. **Sort every inventory item into one of four groups:**
   - **Fits**: maps field for field onto a record type.
   - **Fits with a convention**: fits only if a rule is agreed first, such as how to write a
     home for sources not tied to any proceeding.
   - **Doesn't fit**: no proper place. Name the record type or field it would need.
   - **Loses information**: fits, but something is dropped, such as a finding, an observation
     or a free note.
     Everything in the inventory's `doesnt_fit`, `findings`, `observations` and `background`
     sections must appear in this report, as must every value that would need a select option
     the app doesn't have, and every new term the load would add.
5. **Write the gap report** to `case-loading/<case>/gap-report.md`: the four groups with counts,
   then the schema decisions needed, each with options and a recommendation, then the
   conventions to agree, then the inventory's `discrepancies` and `unknowns`.
6. **Stop.** Give the owner the report. Schema changes are designed with the owner before any
   code is written, in their own pull request. Conventions the owner agrees go in the report under
   "Agreed", with the date. Nothing is loaded until every item in the batch about to be loaded
   either fits or has an agreed convention.

[checks.md](checks.md) lists the gaps already known, the conventions that need deciding, and
what makes each kind of write hard to undo. Read it before writing the report.

## Stage 2. Load, one matter per batch

Before the first batch: the schema pull requests the plan relies on are merged and deployed
(on Workers the connector's create and update tools list no fields: take field names and shapes
from `src/collections`, pass them at the top level, and read each record back).

Order inside the first batch: the case, then shared records it needs (bodies, authorities, new
terms the owner OK'd), then the case's people (`p-me` first), then the matter's parent if it has
one, then the matter, its files, its sources (a source before any source that sits inside it),
its deadlines. Later batches add only what they need. Load the parent matter of a review before
the review. A source or deadline in several matters is loaded with the first of them and linked
to the others as they load.

For each batch:

1. **Plan.** Write `case-loading/<case>/plan-NN-<matter key>.md`: one row per write, in order,
   with the action (create, update, link existing), the collection, the inventory key, and every
   value to be written. Mark the values that are hard to undo (see [checks.md](checks.md)) so the
   owner reads those first. For an update, show the current value beside the new one.
2. **Show the owner the plan and wait for an OK.** An OK covers that batch only. If anything in
   it changes after the OK, show the change and ask again.
3. **Write**, in plan order:
   - Look up before every create (by its unique value, with `trash: true`; a matter with no
     reference by title, body and case). If it is already
     there, link to it instead of creating it, and note that in the log.
   - Always set `case` on records that belong to a case, to the case the owner named. Never let
     it default.
   - Terms: use an existing term by name. Create a term only if the plan lists it as new and the
     owner OK'd it.
   - Files: upload with `requestUpload` (or `attachFile` for a small file), then link the stored
     file to its source. Check the stored `sha256` matches the file you hold.
   - Stop at the first refusal. Don't retry with changed values. Report the error, the write it
     came from, and what has already been written.
4. **Read back** every record written, with `find` by id at a depth that shows its links, and
   compare it field by field with the plan. Then check:
   - Counts: sources and deadlines in this matter equal the plan's counts.
   - No duplicates: each unique value matches exactly one record, trash included.
   - Every relationship points to a record in the same case (or a shared record).
   - Deadlines: each `setBy` and `metBy` is a source in one of the deadline's matters, and the
     dates match. Each `owedBy` is the intended body or person.
   - Sources inside another: each `partOf` is the intended source, and `pages` match.
   - Files: each source with a file has the file's `sha256`.
5. **Log.** Append to `case-loading/<case>/load-log.md`: date and time, batch, each write with its
   inventory key, the app's id for the record, and the result of each read-back check. Add the
   app ids to a key map, `case-loading/<case>/ids.json`, so later batches link by id.
6. **Report** to the owner in a few lines: what was written, what the checks found, anything held
   back, and the next batch.

## Lessons from the first load (13 Dec 2026)

- **Fields.** The connector's create and update tools list no fields on Workers. Send the fields
  at the top level of the call, named as in `src/collections`, and read every record back: the
  read-back is the only proof a field was stored.
- **Shared records.** Bodies, authorities and terms are shared across cases. Before creating any,
  list them all (`trash: true`) and match variants by hand: the same body or Act is often worded
  differently in two inventories. Reuse the existing record and log the match.
- **People** belong to one case. The owner's own person is a new record in each case.
- **Owed by.** An inventory's "owed by the body" means the matter's body. When the deadline's text
  names another agency, it is owed by that agency: fix `owedBy` from the text, and log it.
- **Direction.** `sent` and `received` are only for messages from or to the owner. A message
  between other parties, such as one inside an FOI release, is `between others`.
- **Channel.** Use the most specific channel the source shows, such as a request platform's own
  channel, rather than plain email.
- **One matter per reference.** A matter reference is unique across all cases. When two
  inventories hold the same matter, the owner says which case keeps it; the other leaves it out.
- **Limits.** A title over its limit is skipped, not cut, unless the owner OKs a shorter one.
  Shortening one matter title can save every source that links to it, so ask early.
- **Tooling.** A small planner that turns the inventory into an ordered list of writes, with
  `@key` references resolved from `ids.json` as records are created, made a long load safe to
  resume. Keep it beside the case files, not in the repository.

## Fixing a mistake

- **Correct a record with `update`.** History keeps the old value, so the change is visible and
  can be reversed. Never create a second record to replace a wrong one.
- **A record that should not exist** goes to the trash, which only the owner can do, in the admin
  screen. Say which record and why. A trashed record still holds its unique values, so a correct
  record with the same reference or hash can't be created until the owner restores or deletes the
  wrong one for good.
- **Text that should never have been written**, such as something private pasted into the wrong
  record, stays in that record's version history after an update. Tell the owner straight away:
  only deleting the record for good can remove it (inferred from how Payload stores versions; check
  before relying on it).

## Rules

- Never write before the owner's OK on that batch's plan.
- Never guess a value the inventory leaves `null`. Ask, or leave the field empty if it is optional.
- Never settle a discrepancy yourself. The owner picks, and the log records the choice.
- Never change the schema from this skill. Propose it, and wait for the owner to agree a design.
- Never put case content in the repository, a commit, a pull request or an issue.
