import type { MCPPluginConfig } from '@payloadcms/plugin-mcp';

import { z } from 'zod';

/** Loads one file's text. Loaded on first use, so tools that read the config without a bundler,
 * such as `payload migrate`, never load the files (Node cannot import `.md?raw` or `.py?raw`). */
type Load = () => Promise<{ default: string }>;

/**
 * The skills the connector serves, by the MCP skills extension
 * (https://modelcontextprotocol.io/extensions/skills/overview). Each is a folder in
 * `.claude/skills/`, built into the app, so a merge updates the skill for every assistant that
 * uses the connector.
 */
const skills = {
  'load-case': {
    'SKILL.md': async () => import('../../.claude/skills/load-case/SKILL.md?raw'),
    'checks.md': async () => import('../../.claude/skills/load-case/checks.md?raw'),
    'check_inventory.py': async () =>
      import('../../.claude/skills/load-case/check_inventory.py?raw'),
    'inventory-prompt.md': async () =>
      import('../../.claude/skills/load-case/inventory-prompt.md?raw'),
  },
} as const satisfies Record<string, { 'SKILL.md': Load } & Record<string, Load>>;

const textOf = async (load: Load) => (await load()).default;

export const skillsExtension = 'io.modelcontextprotocol/skills';

const mimeTypes = { md: 'text/markdown', py: 'text/x-python' } as const satisfies Record<
  string,
  string
>;

/** How long a client may reuse a listing. The content is the same for everyone. */
const cache = { cacheScope: 'public', resultType: 'complete', ttlMs: 300_000 } as const;

const uriOf = (skill: string, path: string) => `skill://${skill}/${path}`;

const mimeTypeOf = (path: string) =>
  Object.entries(mimeTypes).find(([extension]) => path.endsWith(`.${extension}`))?.[1] ??
  'text/plain';

/**
 * The frontmatter of a SKILL.md, as an object. Skills here keep it to one `key: value` per line,
 * which this reads; a test checks that every skill's frontmatter reads back whole.
 */
export const frontmatterOf = (text: string) => {
  const block = /^---\n(?<body>[\s\S]*?)\n---\n/u.exec(text)?.groups?.['body'] ?? '';
  return Object.fromEntries(
    block
      .split('\n')
      .filter((line) => line.trim() !== '')
      .map((line) => {
        const colon = line.indexOf(':');
        return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
      }),
  );
};

const sha256 = async (text: string) => {
  const bytes = new TextEncoder().encode(text);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return {
    digest: `sha256:${Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')}`,
    size: bytes.byteLength,
  };
};

/** One skill as `skills/list` and `skills/get` describe it: its frontmatter and every file. */
const entryOf = async (name: string, files: { 'SKILL.md': Load } & Record<string, Load>) => ({
  frontmatter: frontmatterOf(await textOf(files['SKILL.md'])),
  resources: await Promise.all(
    Object.entries(files).map(async ([path, load]) => ({
      uri: uriOf(name, path),
      ...(await sha256(await textOf(load))),
    })),
  ),
  uri: uriOf(name, 'SKILL.md'),
});

const listEntries = async () =>
  Promise.all(Object.entries(skills).map(async ([name, files]) => entryOf(name, files)));

/** Built once per Worker, on first use: the files only change with a deploy. */
let entries: ReturnType<typeof listEntries> | undefined;

/** The server the plugin builds for each request (its MCP SDK is not a direct dependency). */
type Server = Parameters<NonNullable<NonNullable<MCPPluginConfig['mcp']>['setupServer']>>[0];

/** A JSON-RPC error the SDK passes on with its code: here, invalid params. */
const invalidParams = (message: string) => Object.assign(new Error(message), { code: -32_602 });

const listRequest = z.object({
  method: z.literal('skills/list'),
  params: z.object({ cursor: z.string().optional() }).passthrough().optional(),
});
const getRequest = z.object({
  method: z.literal('skills/get'),
  params: z.object({ uri: z.string() }).passthrough(),
});

/** Add the skills extension to a connector server: its two methods and each file as a resource. */
export const serveSkills = (server: Server) => {
  server.server.registerCapabilities({ extensions: { [skillsExtension]: {} } });
  for (const [name, files] of Object.entries(skills)) {
    for (const [path, load] of Object.entries(files)) {
      const uri = uriOf(name, path);
      const mimeType = mimeTypeOf(path);
      server.registerResource(
        `${name}/${path}`,
        uri,
        { description: `A file of the ${name} skill.`, mimeType },
        async () => ({ contents: [{ mimeType, text: await textOf(load), uri }] }),
      );
    }
  }
  server.server.setRequestHandler(listRequest, async () => {
    entries ??= listEntries();
    return { ...cache, skills: await entries };
  });
  server.server.setRequestHandler(getRequest, async ({ params }) => {
    entries ??= listEntries();
    const skill = (await entries).find((entry) => entry.uri === params.uri);
    if (!skill) throw invalidParams(`No skill at ${params.uri}.`);
    return { ...cache, skill };
  });
};
