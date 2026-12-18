import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Payload } from 'payload';

import { REST_GET, REST_POST, REST_PUT } from '@payloadcms/next/routes';
import { coerceArgs } from '../node_modules/@payloadcms/plugin-mcp/dist/utils/coerceArgs.js';
import { convertCollectionSchemaToZod } from '../node_modules/@payloadcms/plugin-mcp/dist/utils/schemaConversion/convertCollectionSchemaToZod.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { maxAttachBytes } from '@/connector/attachFile';
import { frontmatterOf, skillsExtension } from '@/connector/skills';
import config from '@/payload.config';

import app from '../package.json';

import { testPayload } from './helpers/payload';

let payload: Payload;
const key = 'test-connector-key-0000000000000000';
const post = REST_POST(config);

/** What the connector answers: a tool list, or what a tool returned. */
type McpBody = {
  result?: {
    content?: { text?: string }[];
    isError?: boolean;
    tools?: {
      annotations?: object;
      inputSchema?: { properties?: Record<string, { description?: string }> };
      name: string;
    }[];
  };
};

/** Call the connector the way an assistant does: one JSON-RPC request over HTTP. */
const call = async (method: string, params: object, apiKey: string | null = key) => {
  const response = await post(
    new Request('http://localhost/api/mcp', {
      body: JSON.stringify({ id: 1, jsonrpc: '2.0', method, params }),
      headers: {
        Accept: 'application/json, text/event-stream',
        'Content-Type': 'application/json',
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      method: 'POST',
    }),
    { params: Promise.resolve({ slug: ['mcp'] }) },
  );
  const text = await response.text();
  const json = text.match(/^data: (.*)$/mu)?.[1] ?? text;
  return { body: json ? (JSON.parse(json) as McpBody) : null, status: response.status };
};

const hashOf = (content: string) => createHash('sha256').update(content).digest('hex');
const tool = async (name: string, args: object) => call('tools/call', { arguments: args, name });
const text = (result: Awaited<ReturnType<typeof call>>) =>
  result.body?.result?.content?.[0]?.text ?? JSON.stringify(result.body);
/** A tool's answer, read as the JSON it holds. */
const answer = (result: Awaited<ReturnType<typeof call>>) => {
  const parsed: unknown = JSON.parse(text(result));
  return parsed;
};
const tools = async () => (await call('tools/list', {})).body?.result?.tools ?? [];
type History = { total: number; versions: { version: { shortName?: string } }[] };
type Stored = { id: number; sha256: string };
type Link = { alreadyStored?: { id: number }; curl: string; ifRefused: string; uploadUrl?: string };

describe('connector', () => {
  beforeAll(async () => {
    payload = await testPayload();
    const user = await payload.create({
      collection: 'users',
      data: { allCases: true, email: 'connector@example.com', password: 'a-long-test-password' },
    });
    const all = { create: true, find: true, update: true };
    await payload.create({
      collection: 'payload-mcp-api-keys',
      data: {
        apiKey: key,
        authorities: all,
        bodies: all,
        cases: all,
        deadlines: all,
        enableAPIKey: true,
        matters: all,
        media: { find: true, update: true },
        sources: all,
        user: user.id,
      },
    });
  });

  it('refuses a request with no key', async () => {
    const result = await call('tools/list', {}, null);
    expect(result.status).toBe(401);
  });

  it('offers find, create and update for records, and never delete', async () => {
    const names = (await tools()).map((t) => t.name);
    expect(names).toStrictEqual(
      expect.arrayContaining(['findBodies', 'createBodies', 'updateBodies']),
    );
    expect(names).toContain('findHistory');
    expect(names).toStrictEqual(
      expect.arrayContaining([
        'viewMissingLinks',
        'viewMissingOriginals',
        'viewTimeline',
        'viewUpcoming',
      ]),
    );
    expect(names.filter((name) => /delete/iu.test(name))).toStrictEqual([]);
  });

  it('marks finding tools read-only and creating or updating tools as writes', async () => {
    const hints = Object.fromEntries((await tools()).map((t) => [t.name, t.annotations]));
    for (const name of ['findBodies', 'findHistory', 'viewUpcoming', 'viewTimeline']) {
      expect(hints[name]).toMatchObject({ destructiveHint: false, readOnlyHint: true });
    }
    for (const name of ['createBodies', 'updateBodies']) {
      expect(hints[name]).toMatchObject({ destructiveHint: false, readOnlyHint: false });
    }
  });

  it('creates a valid record', async () => {
    const result = await tool('createBodies', { kind: 'agency', name: 'Connector Test Agency' });
    expect(text(result)).toMatch(/Connector Test Agency/u);
    const found = await payload.find({
      collection: 'bodies',
      where: { name: { equals: 'Connector Test Agency' } },
    });
    expect(found.totalDocs).toBe(1);
  });

  it('lets create and update carry fields their schema does not list', async () => {
    // On Workers the field schema falls back to empty (building it needs new Function), so a
    // schema that dropped unlisted fields would drop every field. Payload checks them instead.
    const schemas = Object.fromEntries((await tools()).map((t) => [t.name, t.inputSchema]));
    for (const name of ['createSources', 'updateSources']) {
      expect(schemas[name]).toMatchObject({ additionalProperties: true });
    }
  });

  it('reads ids, lists and ticks sent as text, as a client with no schema sends them', () => {
    // On Workers the tools list no fields, so a client sends each field it has no type for as
    // text, such as "12" for a relationship. Those are read back before Payload checks them.
    const data = coerceArgs(payload, 'matters', {
      body: '12',
      otherReferences: '["A-1"]',
      reference: '00123',
      title: '[not a list]',
    });
    expect(data).toStrictEqual({
      body: 12,
      otherReferences: ['A-1'],
      reference: '00123',
      title: '[not a list]',
    });
  });

  it('refuses an invalid record, exactly as the admin screen would', async () => {
    const result = await tool('createBodies', { kind: 'club', name: 'Connector Test Club' });
    expect(text(result)).toMatch(/kind|invalid|error/iu);
    const found = await payload.find({
      collection: 'bodies',
      where: { name: { equals: 'Connector Test Club' } },
    });
    expect(found.totalDocs).toBe(0);
  });

  it('creates a source with citations, and finds the sources that cite an authority', async () => {
    const created = text(
      await tool('createAuthorities', {
        citation: 'Connector v Test [2000] XYZ 2',
        kind: 'decision',
      }),
    );
    expect(created).toMatch(/Connector v Test/u);
    const [authority] = (
      await payload.find({
        collection: 'authorities',
        where: { citation: { equals: 'Connector v Test [2000] XYZ 2' } },
      })
    ).docs;
    if (!authority) throw new Error('the connector did not create the authority');
    const body = await payload.create({
      collection: 'bodies',
      data: { kind: 'agency', name: 'Connector Citations Agency' },
    });
    const caseId = (
      await payload.create({ collection: 'cases', data: { name: 'Connector cites' } })
    ).id;
    const matter = await payload.create({
      collection: 'matters',
      data: { body: body.id, case: caseId, kind: 'review', reference: 'CON-CITE', title: 'X' },
    });
    await tool('createSources', {
      case: caseId,
      channel: 'email',
      citations: [{ authority: authority.id, pinpoint: 'para 17' }],
      direction: 'received',
      matter: [matter.id],
      occurredAt: '2020-01-02T03:04:00.000Z',
      title: 'Connector citing source',
    });
    const found = text(
      await tool('findSources', {
        where: JSON.stringify({ 'citations.authority': { equals: authority.id } }),
      }),
    );
    expect(found).toMatch(/Connector citing source/u);
    expect(found).toMatch(/para 17/u);
  });

  it('returns the history of a record', async () => {
    const body = await payload.create({
      collection: 'bodies',
      data: { kind: 'regulator', name: 'Connector History Regulator' },
    });
    await payload.update({ collection: 'bodies', data: { shortName: 'CHR' }, id: body.id });
    const result = await tool('findHistory', { id: body.id, type: 'bodies' });
    const history = answer(result) as History;
    expect(history.total).toBe(2);
    expect(history.versions[0]?.version.shortName).toBe('CHR');
  });

  it('refuses a record type that is not offered', async () => {
    const result = await tool('findHistory', { id: 1, type: 'users' });
    expect(text(result)).toMatch(/invalid|error/iu);
  });

  it('keeps a key to the cases of the user it belongs to', async () => {
    const body = await payload.create({
      collection: 'bodies',
      data: { kind: 'agency', name: 'Connector Cases Agency' },
    });
    const mine = await payload.create({ collection: 'cases', data: { name: 'Connector mine' } });
    const other = await payload.create({ collection: 'cases', data: { name: 'Connector other' } });
    const hidden = await payload.create({
      collection: 'matters',
      data: {
        body: body.id,
        case: other.id,
        kind: 'request',
        reference: 'CON-OTHER',
        title: 'Not for this key',
      },
    });
    const user = await payload.create({
      collection: 'users',
      data: {
        cases: [{ case: mine.id }],
        email: 'connector-limited@example.com',
        password: 'a-long-test-password',
      },
    });
    const limitedKey = 'test-connector-limited-key-00000000';
    await payload.create({
      collection: 'payload-mcp-api-keys',
      data: { apiKey: limitedKey, enableAPIKey: true, matters: { find: true }, user: user.id },
    });
    const asLimited = async (name: string, args: object) =>
      call('tools/call', { arguments: args, name }, limitedKey);

    expect(text(await asLimited('findMatters', {}))).not.toMatch(/CON-OTHER|Not for this key/u);
    const history = answer(
      await asLimited('findHistory', { id: hidden.id, type: 'matters' }),
    ) as History;
    expect(history).toStrictEqual({ total: 0, versions: [] });
  });

  it('does not accept a connector key on the ordinary API', async () => {
    const response = await REST_GET(config)(
      new Request('http://localhost/api/bodies', {
        headers: { Authorization: `payload-mcp-api-keys API-Key ${key}` },
      }),
      { params: Promise.resolve({ slug: ['bodies'] }) },
    );
    expect(response.status).toBe(403);
  });
  describe('overview screens', () => {
    let caseId: number;
    let matterId: number;
    let deadlineId: number;
    let sourceId: number;

    beforeAll(async () => {
      const body = await payload.create({
        collection: 'bodies',
        data: { kind: 'agency', name: 'Connector Views Agency' },
      });
      caseId = (await payload.create({ collection: 'cases', data: { name: 'Connector views' } }))
        .id;
      matterId = (
        await payload.create({
          collection: 'matters',
          data: { body: body.id, case: caseId, kind: 'request', reference: 'CON-VIEW', title: 'X' },
        })
      ).id;
      const source = await payload.create({
        collection: 'sources',
        data: {
          case: caseId,
          channel: 'email',
          direction: 'received',
          matter: [matterId],
          occurredAt: '2020-01-02T03:04:00.000Z',
          text: 'Refused under s 47F.',
          title: 'Connector views letter',
        },
      });
      const deadline = await payload.create({
        collection: 'deadlines',
        data: {
          case: caseId,
          dueOn: '2020-01-30T00:00:00.000Z',
          matter: [matterId],
          owedBy: { relationTo: 'bodies', value: body.id },
          setBy: source.id,
          setOn: '2020-01-02T00:00:00.000Z',
          summary: 'Connector views decision due',
        },
      });
      deadlineId = deadline.id;
      sourceId = source.id;
    });

    // The test files share one database: other screens' tests expect no stray outstanding deadline.
    afterAll(async () => {
      await payload.update({ collection: 'deadlines', data: { metBy: sourceId }, id: deadlineId });
    });

    type Board = {
      rows: { columns: { count: number; deadlines: { summary: string }[] }[]; heading: string }[];
    };

    it('shows the Upcoming board, with an overdue deadline waiting on them', async () => {
      const board = answer(await tool('viewUpcoming', { case: caseId })) as Board;
      const [you, them] = board.rows;
      expect(you?.heading).toBe('Waiting on you');
      expect(you?.columns.map((c) => c.count)).toStrictEqual([0, 0, 0]);
      expect(them?.heading).toBe('Waiting on them');
      expect(them?.columns[0]?.deadlines.map((d) => d.summary)).toStrictEqual([
        'Connector views decision due',
      ]);
    });

    it('shows the sources missing an original, and how many are stored', async () => {
      const missing = answer(await tool('viewMissingOriginals', { case: caseId })) as {
        missing: { title: string }[];
        stored: number;
        total: number;
      };
      expect(missing.missing.map((s) => s.title)).toStrictEqual(['Connector views letter']);
      expect([missing.stored, missing.total]).toStrictEqual([0, 1]);
    });

    it('shows the mentions that are not linked, with what would fix them', async () => {
      const links = answer(await tool('viewMissingLinks', { case: caseId })) as {
        mentions: { fix: string; words: string }[];
      };
      expect(links.mentions).toStrictEqual([
        expect.objectContaining({ fix: expect.stringMatching(/Cite the Act/u), words: 's 47F' }),
      ]);
    });

    it('shows a case timeline in date order', async () => {
      const timeline = answer(await tool('viewTimeline', { case: caseId, matter: matterId })) as {
        entries: { kind: string; matter?: { name: string } }[];
      };
      expect(timeline.entries.map((e) => e.kind)).toStrictEqual(['source', 'deadline']);
      expect(timeline.entries[0]?.matter?.name).toBe('CON-VIEW · X');
    });

    it('says so when a case is not one the key can see', async () => {
      const result = await tool('viewUpcoming', { case: 999_999 });
      expect(result.body?.result?.isError).toBe(true);
      expect(text(result)).toMatch(/No case 999999/u);
    });
  });

  describe('files', () => {
    let caseId: number;
    const attach = async (content: string, extra: object = {}) =>
      tool('attachFile', {
        alt: content,
        cases: [caseId],
        contentBase64: Buffer.from(content).toString('base64'),
        filename: `${content}.txt`,
        mimeType: 'text/plain',
        ...extra,
      });

    beforeAll(async () => {
      caseId = (await payload.create({ collection: 'cases', data: { name: 'Connector files' } }))
        .id;
    });

    it('finds and updates files, attaches small ones, and never creates or deletes them otherwise', async () => {
      const names = (await tools()).map((t) => t.name);
      expect(names).toStrictEqual(
        expect.arrayContaining(['findMedia', 'updateMedia', 'attachFile']),
      );
      expect(names).not.toContain('createMedia');
      expect(names).not.toContain('deleteMedia');
    });

    it('stores a small file and reports its hash', async () => {
      const result = answer(
        await attach('connector-file', { sha256: hashOf('connector-file') }),
      ) as Stored;
      expect(result.sha256).toBe(hashOf('connector-file'));
      const media = await payload.findByID({ collection: 'media', id: result.id });
      expect(media.alt).toBe('connector-file');
    });

    it('stores a text file sent as text, exactly as written', async () => {
      const content = 'From: someone@example.com\r\nSubject: Café ✓\r\n\r\nBody\r\n';
      const result = answer(
        await tool('attachFile', {
          alt: 'Text email',
          cases: [caseId],
          contentText: content,
          filename: 'connector-text.eml',
          mimeType: 'message/rfc822',
          sha256: hashOf(content),
        }),
      ) as Stored;
      expect(result.sha256).toBe(hashOf(content));
    });

    it('refuses both or neither of contentBase64 and contentText', async () => {
      const both = await attach('connector-both', { contentText: 'connector-both' });
      expect(text(both)).toMatch(/exactly one/iu);
      const neither = await attach('connector-neither', { contentBase64: undefined });
      expect(text(neither)).toMatch(/exactly one/iu);
    });

    it('says so when the file is already stored', async () => {
      await attach('connector-twice');
      const result = await attach('connector-twice');
      expect(result.body?.result?.isError).toBe(true);
      expect(text(result)).toMatch(/already uploaded/iu);
    });

    it('refuses a copy that does not match its hash, bad base64, or a file too large', async () => {
      const wrong = await attach('connector-wrong', { sha256: 'c'.repeat(64) });
      expect(text(wrong)).toMatch(/does not match/iu);
      const garbled = await attach('connector-garbled', { contentBase64: 'not base64!' });
      expect(text(garbled)).toMatch(/not valid base64/iu);
      const large = await attach('connector-large', {
        contentBase64: Buffer.alloc(maxAttachBytes + 1).toString('base64'),
      });
      expect(text(large)).toMatch(/at most/iu);
      const found = await payload.find({
        collection: 'media',
        where: {
          alt: { like: 'connector-' },
          filename: { in: ['connector-wrong.txt', 'connector-garbled.txt', 'connector-large.txt'] },
        },
      });
      expect(found.totalDocs).toBe(0);
    });
    it("refuses a file for a case the key's owner cannot see", async () => {
      const mine = await payload.create({ collection: 'cases', data: { name: 'Files mine' } });
      const user = await payload.create({
        collection: 'users',
        data: {
          cases: [{ case: mine.id }],
          email: 'connector-files-limited@example.com',
          password: 'a-long-test-password',
        },
      });
      const limitedKey = 'test-connector-files-key-0000000000';
      await payload.create({
        collection: 'payload-mcp-api-keys',
        data: { apiKey: limitedKey, enableAPIKey: true, user: user.id },
      });
      const result = await call(
        'tools/call',
        {
          arguments: {
            alt: 'Not my case',
            cases: [caseId],
            contentBase64: Buffer.from('connector-not-mine').toString('base64'),
            filename: 'connector-not-mine.txt',
            mimeType: 'text/plain',
          },
          name: 'attachFile',
        },
        limitedKey,
      );
      expect(result.body?.result?.isError).toBe(true);
      expect(text(result)).toMatch(/case/u);
      await expect(
        payload.count({ collection: 'media', where: { alt: { equals: 'Not my case' } } }),
      ).resolves.toStrictEqual({ totalDocs: 0 });
    });
  });

  describe('upload links', () => {
    let caseId: number;
    const ask = async (content: string, extra: object = {}) =>
      tool('requestUpload', {
        alt: content,
        cases: [caseId],
        filename: `${content}.txt`,
        mimeType: 'text/plain',
        sha256: hashOf(content),
        size: Buffer.byteLength(content),
        ...extra,
      });

    beforeAll(async () => {
      caseId = (await payload.create({ collection: 'cases', data: { name: 'Connector uploads' } }))
        .id;
    });

    it('hands out a link that stores the file when it is sent', async () => {
      const link = answer(await ask('connector-link')) as Link;
      expect(link.curl).toContain(link.uploadUrl);
      expect(link.ifRefused).toMatch(/Access/u);
      const path = new URL(link.uploadUrl ?? '').pathname;
      const response = await REST_PUT(config)(
        new Request(`http://localhost${path}`, { body: 'connector-link', method: 'PUT' }),
        { params: Promise.resolve({ slug: path.replace('/api/', '').split('/') }) },
      );
      expect(response.status).toBe(201);
      const stored = await response.json<{ id: number; sha256: string }>();
      expect(stored.sha256).toBe(hashOf('connector-link'));

      const again = answer(await ask('connector-link')) as Link;
      expect(again.alreadyStored?.id).toBe(stored.id);
      expect(again.uploadUrl).toBeUndefined();
    });

    it("refuses up front a file too large or a case not the key owner's", async () => {
      expect(text(await ask('connector-huge', { size: 51 * 1024 * 1024 }))).toMatch(/bytes/u);

      const mine = await payload.create({ collection: 'cases', data: { name: 'Uploads mine' } });
      const user = await payload.create({
        collection: 'users',
        data: {
          cases: [{ case: mine.id }],
          email: 'connector-uploads-limited@example.com',
          password: 'a-long-test-password',
        },
      });
      const limitedKey = 'test-connector-uploads-key-00000000';
      await payload.create({
        collection: 'payload-mcp-api-keys',
        data: { apiKey: limitedKey, enableAPIKey: true, user: user.id },
      });
      const result = await call(
        'tools/call',
        {
          arguments: {
            alt: 'Not my case',
            cases: [caseId],
            filename: 'connector-not-mine-link.txt',
            mimeType: 'text/plain',
            sha256: hashOf('connector-not-mine-link'),
            size: 23,
          },
          name: 'requestUpload',
        },
        limitedKey,
      );
      expect(result.body?.result?.isError).toBe(true);
      expect(text(result)).toMatch(new RegExp(`case ${caseId}`, 'u'));
    });
  });

  describe('descriptions', () => {
    it('tells an assistant how the records fit together, and names the app', async () => {
      const body = (
        await call('initialize', {
          capabilities: {},
          clientInfo: { name: 'test', version: '1' },
          protocolVersion: '2025-11-25',
        })
      ).body as { result?: { instructions?: string; serverInfo?: { name: string } } } | null;
      expect(body?.result?.instructions).toMatch(/find it first/u);
      expect(body?.result?.instructions).toMatch(/find takes an id/u);
      expect(body?.result?.serverInfo?.name).toBe(app.name);
    });

    it('says what each kind of record is, instead of the stock wording', async () => {
      const listed = await tools();
      const description = (name: string) =>
        (listed.find((entry) => entry.name === name) as { description?: string } | undefined)
          ?.description;
      expect(description('createSources')).toMatch(/^A source: /u);
      expect(description('findMatters')).toMatch(/^A matter: /u);
      expect(description('updateMedia')).toMatch(/^A stored file/u);
      const stock = listed.filter((entry) =>
        /in a collection/u.test((entry as { description?: string }).description ?? ''),
      );
      expect(stock).toStrictEqual([]);
    });
    it('lists the fields without running generated code, which Workers forbid', () => {
      vi.stubGlobal('Function', () => {
        throw new Error('Code generation from strings disallowed for this context');
      });
      try {
        const converted = convertCollectionSchemaToZod({
          properties: { title: { description: 'What it is.', type: 'string' } },
          required: ['title'],
          title: 'no-eval-check',
          type: 'object',
        });
        expect(converted.safeParse({ title: 'A letter' }).success).toBe(true);
        expect(converted.safeParse({}).success).toBe(false);
        expect(converted.safeParse({ title: 3 }).success).toBe(false);
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it('gives assistants each field and what goes in it', async () => {
      const createSources = (await tools()).find((entry) => entry.name === 'createSources');
      expect(createSources?.inputSchema?.properties?.['title']?.description).toMatch(
        /subject line/u,
      );
    });

    it('leaves out options this app has no use for, such as locales and drafts', async () => {
      const offered = (await tools()).flatMap((entry) =>
        Object.keys(entry.inputSchema?.properties ?? {}),
      );
      expect(offered).not.toContain('locale');
      expect(offered).not.toContain('fallbackLocale');
      expect(offered).not.toContain('draft');
    });
  });

  describe('skills', () => {
    const folder = '.claude/skills/load-case';
    const onDisk = (file: string) => readFileSync(join(folder, file), 'utf8');
    type Entry = {
      frontmatter: Record<string, string>;
      resources: { digest: string; size: number; uri: string }[];
      uri: string;
    };
    type SkillsBody = {
      error?: { code: number };
      result?: {
        capabilities?: { extensions?: Record<string, object>; resources?: object };
        contents?: { mimeType: string; text: string; uri: string }[];
        skill?: Entry;
        skills?: Entry[];
      };
    };
    const ask = async (method: string, params: object) =>
      (await call(method, params)).body as SkillsBody | null;

    it('says it serves skills', async () => {
      const body = await ask('initialize', {
        capabilities: {},
        clientInfo: { name: 'test', version: '1' },
        protocolVersion: '2025-11-25',
      });
      expect(body?.result?.capabilities?.extensions).toHaveProperty([skillsExtension]);
      expect(body?.result?.capabilities?.resources).toBeDefined();
    });

    it('lists every file of load-case, with the digest and size of what it serves', async () => {
      const skill = (await ask('skills/list', {}))?.result?.skills?.find(
        (entry) => entry.uri === 'skill://load-case/SKILL.md',
      );
      const files = readdirSync(folder).toSorted();
      expect(skill?.resources.map(({ uri }) => uri).toSorted()).toStrictEqual(
        files.map((file) => `skill://load-case/${file}`),
      );
      for (const file of files) {
        const bytes = readFileSync(join(folder, file));
        expect(skill?.resources).toContainEqual({
          digest: `sha256:${createHash('sha256').update(bytes).digest('hex')}`,
          size: bytes.byteLength,
          uri: `skill://load-case/${file}`,
        });
      }
    });

    it('reads the frontmatter whole: one key per line, name matching the folder', async () => {
      const skill = (await ask('skills/get', { uri: 'skill://load-case/SKILL.md' }))?.result?.skill;
      const block = /^---\n(?<body>[\s\S]*?)\n---\n/u.exec(onDisk('SKILL.md'))?.groups?.['body'];
      expect(skill?.frontmatter['name']).toBe('load-case');
      expect(Object.keys(skill?.frontmatter ?? {})).toHaveLength(block?.split('\n').length ?? 0);
      expect(frontmatterOf(onDisk('SKILL.md'))).toStrictEqual(skill?.frontmatter);
    });

    it('serves each file as it is in the repository', async () => {
      const body = await ask('resources/read', { uri: 'skill://load-case/checks.md' });
      expect(body?.result?.contents).toStrictEqual([
        {
          mimeType: 'text/markdown',
          text: onDisk('checks.md'),
          uri: 'skill://load-case/checks.md',
        },
      ]);
    });

    it('refuses a skill it does not serve', async () => {
      const body = await ask('skills/get', { uri: 'skill://no-such-skill/SKILL.md' });
      expect(body?.error?.code).toBe(-32_602);
    });
  });
});
