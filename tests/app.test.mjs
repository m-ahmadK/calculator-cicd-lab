import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { calculate, handleRequest } from '../src/app.mjs';

const server = createServer(handleRequest);
let base;
before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise((resolve) => server.close(resolve)));

test('core arithmetic handles zero, negatives and fractions', () => {
  assert.equal(calculate('add', 0, -4), -4);
  assert.equal(calculate('multiply', -3, 4), -12);
  assert.equal(calculate('divide', 7, 2), 3.5);
});

test('core arithmetic rejects unrecognized operations and unsafe results', () => {
  assert.throws(() => calculate('unknown', 1, 2), /Unknown operation/);
  assert.throws(() => calculate('add', Number.MAX_SAFE_INTEGER, 1), /range/);
});

for (const [path, status, body] of [
  ['/add?a=5&b=8', 200, { result: 13 }],
  ['/subtract?a=5&b=8', 200, { result: -3 }],
  ['/subtract?a=9007199254740991&b=-1', 400, { error: 'Result out of range' }],
  ['/multiply?a=0&b=5', 200, { result: 0 }],
  ['/divide?a=-5&b=2', 200, { result: -2.5 }],
  ['/divide?a=5&b=0', 400, { error: 'Cannot divide by zero' }],
  ['/add?b=7', 400, { error: 'Use safe integers' }],
  ['/add?a=&b=7', 400, { error: 'Use safe integers' }],
  ['/multiply?a=%23&b=7', 400, { error: 'Use safe integers' }],
  ['/add?a=9007199254740992&b=7', 400, { error: 'Use safe integers' }],
  ['/other', 404, { error: 'Unknown endpoint' }],
]) {
  test(path, async () => {
    const response = await fetch(base + path);
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), body);
  });
}

test('health reports status and never exposes the secret value', async () => {
  process.env.APP_SECRET = 'test-fixture';
  try {
    const response = await fetch(base + '/health');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      status: 'ok',
      environment: process.env.APP_ENV ?? 'local',
      configured: true,
    });
  } finally {
    delete process.env.APP_SECRET;
  }
});

test('unsupported methods return 405', async () => {
  assert.equal((await fetch(base + '/health', { method: 'POST' })).status, 405);
});
