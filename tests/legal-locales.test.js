import test from 'node:test';
import assert from 'node:assert/strict';
import { legalContent } from '../public/legal/legal-content.js';

test('English and Hindi legal draft pages have matching page and section keys', () => {
  assert.deepEqual(Object.keys(legalContent.en.pages).sort(), Object.keys(legalContent.hi.pages).sort());
  assert.deepEqual(Object.keys(legalContent.en.nav).sort(), Object.keys(legalContent.hi.nav).sort());
  assert.ok(legalContent.en.footer && legalContent.hi.footer);
  assert.ok(legalContent.en.review && legalContent.hi.review);
  for (const page of Object.keys(legalContent.en.pages)) {
    assert.equal(legalContent.en.pages[page].sections.length, legalContent.hi.pages[page].sections.length, `${page} section count`);
    for (let index = 0; index < legalContent.en.pages[page].sections.length; index += 1) {
      assert.ok(legalContent.en.pages[page].sections[index].every(Boolean), `${page} English section ${index}`);
      assert.ok(legalContent.hi.pages[page].sections[index].every(Boolean), `${page} Hindi section ${index}`);
    }
  }
});
