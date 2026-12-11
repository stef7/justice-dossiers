# Checks for loading a case

Read this with the current schema in `src/collections/`. Where the two disagree, the schema wins
and this file needs updating.

## What is hard to undo

| Write                                                                       | Why it is hard to undo                                                                                                   | Check before writing                                                                                                 |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| A record's `case`                                                           | Moving a record to another case leaves its links pointing across cases, and can show it to people who see only that case | The case is the one the owner named, on every record in the batch                                                    |
| A matter `reference`                                                        | Unique across every case, trash included. A wrong one blocks the right one                                               | Copied exactly from the body's own document, or follows the agreed convention for self-made references               |
| A body `name` or authority `citation`                                       | Shared by every case and unique. Every later case links to it, so a rename or merge touches them all                     | Search first, trash included. Use the full official name, or the citation exactly as it should be cited              |
| A file, or a source `sha256`                                                | One stored file per hash, trash included, and one source per hash                                                        | The hash is worked out from the file itself. A document that holds several emails can be the file of only one source |
| Relationships (`body`, `parent`, `matter`, `setBy`, `metBy`, `counterpart`) | Readers and views follow them. A wrong link quietly puts records in the wrong timeline                                   | Each link resolves to the intended record, in the same case                                                          |
| Any text field                                                              | Every version is kept forever. Correcting it keeps the old text in history                                               | The text is meant to be in the app, and is the exact text of the original                                            |
| Dates                                                                       | Timelines and deadline views sort by them, and a date without its offset shifts by hours                                 | Offset kept. A time that isn't known follows the agreed convention, never a made-up time                             |

## Gaps already known

Each needs a decision from the owner before the items it affects are loaded. Re-check each one
against the current schema: some may be fixed by the time you read this.

| Gap                                              | Shows up as                                                                                              | Options to put to the owner                                                                  |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| No reference for matters the body never numbered | A complaint or enquiry with no number, where `reference` is required and unique                          | A convention for self-made references, such as a prefix that can't clash with any body's own |
| No document kind on sources                      | A decision, a submission, a draft or a web capture, which `channel` alone doesn't describe               | Add a Source kind field, or record it in the title                                           |
| No time for some sources                         | A letter dated but not timed, where `occurredAt` is a date and time                                      | A convention, such as midday local time plus a note, or make the time optional               |
| Counterparts must be bodies                      | A named person, such as an expert or an officer                                                          | Add a People type, or keep names in the text                                                 |
| No home for documents outside a proceeding       | Background reading, reports, articles                                                                    | A "Background" matter per case, or let a source stand without a matter                       |
| No home for findings or arguments                | Conclusions that rest on several sources                                                                 | A Findings type that points to its sources, or keep them in drafts                           |
| No home for observations                         | A web page seen to change, with a capture                                                                | Record each as a source with its URL and capture, or a separate type                         |
| One file, several communications                 | An email thread saved as one document                                                                    | One source per email with only the first holding the file, or one source per document        |
| No record of where a fact came in                | A `via` entry: a fact typed, a file uploaded or a development reported in a chat, with its link and date | A provenance field on sources (chat link, date, what happened), or a note in the text        |

## Conventions to agree before the first batch

- How a self-made matter reference is written.
- How a date without a time is stored.
- What a source's `title` says (for example: what it is, who from or to, the date).
- Which time zone `occurredAt` is entered in, and that the offset is always kept.
- How a source that is one email inside a thread document is titled and linked.
