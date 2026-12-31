import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const root = fileURLToPath(new URL('../', import.meta.url));
const templates = {
  'saas-invoice': 'invoiceNumber',
  'markdown-report': 'title',
  'tailwind-receipt': 'receiptNumber',
};

for (const [id, field] of Object.entries(templates)) {
  test(id, async () => {
    const path = `templates/${id}.jsx`;
    const props = JSON.parse(await readFile(`${root}examples/${id}.props.json`, 'utf8'));
    assert.ok(props[field]);

    // Leave imports external so the metafile lists them without loading them.
    const { metafile, outputFiles } = await build({
      absWorkingDir: root,
      entryPoints: [path],
      bundle: true,
      external: ['*'],
      format: 'cjs',
      metafile: true,
      write: false,
    });
    for (const dependency of metafile.inputs[path].imports) {
      assert.equal(dependency.path, 'react');
    }

    const module = { exports: {} };
    const load = new Function('module', 'require', 'React', outputFiles[0].text);
    load(
      module,
      (name) => {
        assert.equal(name, 'react');
        return React;
      },
      React,
    );

    const Component = module.exports.default;
    assert.equal(typeof Component, 'function');
    const render = (data) => renderToStaticMarkup(React.createElement(Component, data));
    assert.ok(render(props).includes(props[field]));
    assert.match(render({}), /<[a-z]/);
  });
}
