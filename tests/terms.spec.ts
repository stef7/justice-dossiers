import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { termSeeds } from '@/collections/termSeeds';

import type { Term } from '@/payload-types';

import { testPayload } from './helpers/payload';

let payload: Payload;
let caseId: number;
let matterId: number;

const term = async (list: Term['list'], name: string) =>
  (
    await payload.create({
      collection: 'terms',
      data: { list, name },
    })
  ).id;

const source = async (extra: Record<string, unknown>) =>
  payload.create({
    collection: 'sources',
    data: {
      title: 'Example',
      matter: [matterId],
      case: caseId,
      occurredAt: '2020-01-02T03:04:00.000Z',
      direction: 'received',
      channel: 'email',
      ...extra,
    },
  });

describe('terms', () => {
  beforeAll(async () => {
    payload = await testPayload();
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Terms Test Agency', kind: 'agency' },
    });
    caseId = (await payload.create({ collection: 'cases', data: { name: 'Terms test case' } })).id;
    matterId = (
      await payload.create({
        collection: 'matters',
        data: {
          reference: 'TRM-0001',
          title: 'Example',
          kind: 'request',
          body: body.id,
          case: caseId,
        },
      })
    ).id;
  });

  it('refuses the same name twice in one list', async () => {
    await term('fidelity', 'Test verbatim');
    await expect(term('fidelity', 'Test verbatim')).rejects.toThrow(/Name/u);
  });

  it('allows the same name in two lists', async () => {
    await term('source-kind', 'Test shared name');
    await expect(term('provenance-method', 'Test shared name')).resolves.toBeTruthy();
  });

  it('takes a term from the right list', async () => {
    const kind = await term('source-kind', 'Test email');
    const fidelity = await term('fidelity', 'Test original');
    const method = await term('provenance-method', 'Test received mail');
    const created = await source({
      kind,
      fidelity,
      provenanceMethod: method,
      provenanceLink: 'https://example.com/page',
      summary: 'Asks for a decision by Friday.',
    });
    expect(created.summary).toBe('Asks for a decision by Friday.');
  });

  it('refuses a term from another list', async () => {
    const fidelity = await term('fidelity', 'Test summary only');
    await expect(source({ kind: fidelity })).rejects.toThrow(/Kind/u);
  });

  it('refuses a summary over 300 characters', async () => {
    await expect(source({ summary: 'x'.repeat(301) })).rejects.toThrow(/Summary/u);
  });

  it('refuses a provenance link that is not a web address', async () => {
    await expect(source({ provenanceLink: 'my inbox' })).rejects.toThrow(/Provenance Link/u);
  });

  it('starts every list with distinct names', () => {
    for (const names of Object.values(termSeeds)) {
      expect(new Set(names).size).toBe(names.length);
    }
  });
});
