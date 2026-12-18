import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;
let caseId: number;
let matterId: number;
let actId: number;
let otherActId: number;

const authority = async (citation: string) =>
  (
    await payload.create({
      collection: 'authorities',
      data: { citation, kind: 'legislation', shortName: 'Test Act' },
    })
  ).id;

const provision = async (of: number, section: string) =>
  payload.create({
    collection: 'provisions',
    data: {
      authority: of,
      reminder: 'Sets a time limit',
      section,
      subsections: [{ pinpoint: '(1)', reminder: 'Within 30 days' }],
    },
  });

const source = async (citation: { authority: number; provision?: number }) =>
  payload.create({
    collection: 'sources',
    data: {
      case: caseId,
      channel: 'email',
      citations: [citation],
      direction: 'received',
      matter: [matterId],
      occurredAt: '2020-01-02T03:04:00.000Z',
      title: 'Provisions example',
    },
  });

describe('provisions', () => {
  beforeAll(async () => {
    payload = await testPayload();
    const body = await payload.create({
      collection: 'bodies',
      data: { kind: 'agency', name: 'Provisions Test Agency' },
    });
    caseId = (await payload.create({ collection: 'cases', data: { name: 'Provisions case' } })).id;
    matterId = (
      await payload.create({
        collection: 'matters',
        data: { body: body.id, case: caseId, kind: 'request', reference: 'PRV-0001', title: 'X' },
      })
    ).id;
    actId = await authority('Provisions Test Act 2000');
    otherActId = await authority('Other Provisions Test Act 2001');
  });

  it('records a section of an authority with its subsections', async () => {
    const created = await provision(actId, '17');
    expect(created).toMatchObject({
      reminder: 'Sets a time limit',
      section: '17',
      subsections: [{ pinpoint: '(1)', reminder: 'Within 30 days' }],
    });
  });

  it('refuses the same section twice for one authority', async () => {
    await provision(actId, '18');
    await expect(provision(actId, '18')).rejects.toThrow(/Section/u);
  });

  it('allows the same section for another authority', async () => {
    await expect(provision(otherActId, '18')).resolves.toBeTruthy();
  });

  it('lists recorded sections on the authority', async () => {
    const found = await payload.findByID({ collection: 'authorities', id: actId, depth: 0 });
    expect(found.shortName).toBe('Test Act');
    expect(found.provisions?.docs?.length).toBeGreaterThanOrEqual(2);
  });

  it('lets a citation name a section of the cited authority', async () => {
    const section = await provision(actId, '19');
    const created = await source({ authority: actId, provision: section.id });
    expect(created.citations?.[0]?.provision).toMatchObject({ id: section.id });
    const cited = await payload.findByID({ collection: 'provisions', id: section.id, depth: 0 });
    expect(cited.citedBySources?.docs).toContain(created.id);
  });

  it('refuses a section of a different authority', async () => {
    const section = await provision(otherActId, '20');
    await expect(source({ authority: actId, provision: section.id })).rejects.toThrow(/Provision/u);
  });
});
