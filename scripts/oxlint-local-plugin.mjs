const ban = (selectors, message) => ({
  create: (context) =>
    Object.fromEntries(selectors.map((selector) => [selector, (node) => context.report({ node, message })])),
});

const HTML_PROPERTY = '/^(innerHTML|outerHTML)$/';

// Oxlint has no `no-restricted-syntax`; each banned syntax is its own rule here.
// Syntax matching cannot see runtime keys (`el[key] = html`); that needs a Trusted Types CSP.
export default {
  meta: { name: 'local' },
  rules: {
    'no-as-never': ban(
      ['TSAsExpression > TSNeverKeyword'],
      "Do not use 'as never'. Narrow the type instead — see CLAUDE.md i18n guidance."
    ),
    'no-dangerously-set-inner-html': ban(
      [
        'JSXAttribute[name.name="dangerouslySetInnerHTML"]',
        // Object literals can be spread into JSX. ObjectExpression keeps destructuring legal.
        'ObjectExpression > Property[computed=false][key.name="dangerouslySetInnerHTML"]',
        'ObjectExpression > Property[key.value="dangerouslySetInnerHTML"]',
      ],
      'Do not use dangerouslySetInnerHTML — it is an XSS sink. Render text via JSX (auto-escaped). See docs/security-review-2026-06-01.md (M2).'
    ),
    'no-html-sink': ban(
      [
        `AssignmentExpression[left.computed=false][left.property.name=${HTML_PROPERTY}]`,
        `AssignmentExpression[left.property.value=${HTML_PROPERTY}]`,
        `AssignmentExpression > MemberExpression.left > TemplateLiteral.property[expressions.length=0] > TemplateElement[value.cooked=${HTML_PROPERTY}]`,
        `CallExpression[callee.object.name="Object"][callee.property.name="assign"] > ObjectExpression > Property[computed=false][key.name=${HTML_PROPERTY}]`,
        `CallExpression[callee.object.name="Object"][callee.property.name="assign"] > ObjectExpression > Property[key.value=${HTML_PROPERTY}]`,
        'CallExpression[callee.computed=false][callee.property.name="insertAdjacentHTML"]',
        'CallExpression[callee.property.value="insertAdjacentHTML"]',
        'CallExpression[callee.object.name="document"][callee.property.name=/^(write|writeln)$/]',
      ],
      'Do not write raw HTML to the DOM — it is an XSS sink. Use textContent or JSX. See docs/security-review-2026-06-01.md (M2).'
    ),
  },
};
