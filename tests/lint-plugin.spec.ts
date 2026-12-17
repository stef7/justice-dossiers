import { RuleTester } from 'oxlint/plugins-dev';
import { expect, it } from 'vitest';

import plugin from '../lint/plugin';

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

// Without a global describe, the tester runs every case at once and throws at the first that fails.
it('flags return types TypeScript could infer, and bare disable comments', () => {
  expect(() => {
    tester.run('no-explicit-return-type', plugin.rules['no-explicit-return-type'], {
      valid: [
        'const twice = (n: number) => n * 2',
        'function twice(n: number) { return n * 2 }',
        // A type predicate or assertion is never inferred from a body.
        'const isText = (value: unknown): value is string => typeof value === "string"',
        'function assertText(value: unknown): asserts value is string {}',
        // Signatures without a body have nothing to infer from.
        'function pick(x: string): string\nfunction pick(x: number): number\nfunction pick(x: unknown) { return x }',
        'abstract class Shape { abstract area(): number }',
        'interface Shape { area(): number }',
        'type Area = () => number',
        '// oxlint-disable-next-line local/no-explicit-return-type -- recursion\nconst x = 1',
      ],
      invalid: [
        {
          code: 'const twice = (n: number): number => n * 2',
          errors: [{ messageId: 'annotated' }],
        },
        {
          code: 'function twice(n: number): number { return n * 2 }',
          errors: [{ messageId: 'annotated' }],
        },
        {
          code: 'const f = async function (): Promise<void> {}',
          errors: [{ messageId: 'annotated' }],
        },
        { code: 'class C { size(): number { return 1 } }', errors: [{ messageId: 'annotated' }] },
        {
          code: '// oxlint-disable-next-line local/no-explicit-return-type\nconst x = 1',
          errors: [{ messageId: 'noReason' }],
        },
      ],
    });
  }).not.toThrow();
});
