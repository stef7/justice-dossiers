// This repository's own lint rules, loaded by Oxlint through `jsPlugins` in .oxlintrc.json.
import type { RuleTester } from 'oxlint/plugins-dev';

// Oxlint exports no plugin types yet, only the tester, so take the rule type from it.
type Rule = Parameters<RuleTester['run']>[1];
type CreateRule = Extract<Rule, { create: unknown }>;
type Context = Parameters<CreateRule['create']>[0];
type Visitor = ReturnType<CreateRule['create']>;
type FunctionNode = Parameters<
  NonNullable<Visitor['ArrowFunctionExpression' | 'FunctionDeclaration' | 'FunctionExpression']>
>[0];

const RULE = 'local/no-explicit-return-type';

// A return type TypeScript can't infer, or that only a signature can carry.
const needsAnnotation = (node: FunctionNode) =>
  node.returnType?.typeAnnotation.type === 'TSTypePredicate' || node.body === null;

const reportAnnotation = (context: Context, node: FunctionNode) => {
  if (node.returnType && !needsAnnotation(node)) {
    context.report({ messageId: 'annotated', node });
  }
};

// A disable comment for this rule must say why after ` -- `, as the message asks.
const reportBareDisables = (context: Context) => {
  for (const comment of context.sourceCode.getAllComments()) {
    const text = comment.value;
    if (/oxlint-disable/u.test(text) && text.includes(RULE) && !text.includes(' -- ')) {
      context.report({ messageId: 'noReason', node: comment });
    }
  }
};

const noExplicitReturnType = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Let TypeScript infer function return types.' },
    messages: {
      annotated:
        'Let TypeScript infer this return type. If it really needs one (recursion, or a public shape that must not drift), disable this rule on the line above with ` -- <why>`.',
      noReason: 'Say why after ` -- `.',
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: (node) => reportAnnotation(context, node),
    FunctionDeclaration: (node) => reportAnnotation(context, node),
    FunctionExpression: (node) => reportAnnotation(context, node),
    Program: () => reportBareDisables(context),
  }),
} as const satisfies Rule;

export default {
  meta: { name: 'local' },
  rules: { 'no-explicit-return-type': noExplicitReturnType },
};
