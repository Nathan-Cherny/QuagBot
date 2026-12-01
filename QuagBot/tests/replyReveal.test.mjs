import test from 'node:test';
import assert from 'node:assert/strict';
import { createReplyReveal } from '../src/lib/replyReveal.mjs';

test('paces bursts and drains the final reply without splitting a surrogate pair', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const chunks = [];
  const reveal = createReplyReveal({ signal: new AbortController().signal, onText: (text) => chunks.push(text) });
  reveal.push('A😀 busy ');
  reveal.push('network response.');
  assert.deepEqual(chunks, []);
  t.mock.timers.tick(96);
  assert.equal(chunks[0], 'A😀');
  const finished = reveal.finish();
  for (let frame = 0; frame < 5; frame++) t.mock.timers.tick(32);
  await finished;
  assert.equal(chunks.join(''), 'A😀 busy network response.');
  assert.ok(chunks.length > 2);
});

test('cancellation drops pending text and resolves a pending completion', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const controller = new AbortController();
  const reveal = createReplyReveal({ signal: controller.signal, onText: () => assert.fail('Cancelled text was displayed') });
  reveal.push('Pending text');
  const finished = reveal.finish();
  controller.abort();
  t.mock.timers.tick(500);
  await finished;
});
