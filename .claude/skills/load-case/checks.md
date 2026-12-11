# Checks for loading a case

Read this with the current schema in `src/collections/`. Where the two disagree, the schema wins
and this file needs updating.

## What is hard to undo

| Write                                                                                                                     | Why it is hard to undo                                                                                                   | Check before writing                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| A record's `case`                                                                                                         | Moving a record to another case leaves its links pointing across cases, and can show it to people who see only that case | The case is the one the owner named, on every record in the batch                                                              |
| A matter `reference`                                                                                                      | Unique across every case, trash included. A wrong one blocks the right one                                               | Copied exactly from the body's own document. Left empty if the body gave none: the app then shows "Matter #" and its id        |
| A body `name` or authority `citation`                                                                                     | Shared by every case and unique. Every later case links to it, so a rename or merge touches them all                     | Search first, trash included. Use the full official name, or the citation exactly as it should be cited                        |
| A new term                                                                                                                | Terms are shared by every case and unique within their list. A loose term invites near-duplicates                        | Reuse an existing term wherever one fits. A new term needs the owner's OK, listed in the plan                                  |
| A file                                                                                                                    | One stored file per hash, trash included. Several sources can share it                                                   | The hash is worked out from the file itself. Link the existing file rather than uploading again                                |
| Relationships (`body`, `parent`, `matter`, `from`, `onBehalfOf`, `to`, `cc`, `bcc`, `partOf`, `owedBy`, `setBy`, `metBy`) | Readers and views follow them. A wrong link quietly puts records in the wrong timeline                                   | Each link resolves to the intended record, in the same case. People belong to one case                                         |
| `audience: core`                                                                                                          | Hides the record from everyone outside the case's core group, and only the owner or core can set it                      | Set only where the inventory or the owner says so                                                                              |
| Any text field                                                                                                            | Every version is kept forever. Correcting it keeps the old text in history                                               | The text is meant to be in the app, and is the exact text of the original                                                      |
| Anything in a pseudonymous case                                                                                           | The app refuses protected words, but only those the owner has typed in. Anything else stays in history                   | Nothing names or identifies the person behind the pseudonym. Ask the owner to enter the protected words before the first batch |
| Dates                                                                                                                     | Timelines and deadline views sort by them, and a date without its offset shifts by hours                                 | Offset kept. `datePrecision` says how much is known; day and month dates are stored at midday Melbourne time                   |

## Gaps the schema now covers

People (case-scoped), several matters per source or deadline, date precision and ranges, source
kind, fidelity and provenance as term lists, a source inside another (`partOf`, `pages`), several
sources per file, matter status and outcome, audience and the core group, and pseudonymous cases.
An inventory made with version 1 of the prompt maps onto these fields; the checker lists what it
maps under "Old fields".

## Gaps still open

| Gap                               | Shows up as                                                                      | What to do for now                                                                                           |
| --------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| No home for findings or arguments | Conclusions that rest on several sources                                         | Leave out of the load; keep in the inventory                                                                 |
| No home for observations          | A web page seen to change, with a capture                                        | Load the capture as a source (kind `capture`, its URL); keep the observation in the inventory                |
| Only part of where a fact came in | A `via` entry: a fact typed, a file uploaded or a development reported in a chat | `provenanceMethod` (e.g. `told in chat`) and `provenanceLink` (the chat link); the date goes to the load log |
| Free notes                        | A v1 inventory's `notes`                                                         | The load log, never the app                                                                                  |

## Working defaults

Use these unless the owner says otherwise, and show in each load plan where they are used, so
the owner can change them in context.

- A "Background" matter per case for sources not tied to any proceeding (the app needs a matter).
- A `p-me` person in each case, for what the owner sent and for deadlines the owner owes.
- What a source's `title` says (for example: what it is, who from or to, the date).
- How each email in a thread document is titled, and its `pages`.
