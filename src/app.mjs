const operations = new Map([
  ['add', (a, b) => a + b],
  ['subtract', (a, b) => a - b],
  ['multiply', (a, b) => a * b],
  ['divide', (a, b) => a / b],
]);

export function calculate(operation, a, b) {
  if (!operations.has(operation)) throw new RangeError('Unknown operation');
  if (![a, b].every(Number.isSafeInteger)) throw new RangeError('Use safe integers');
  if (operation === 'divide' && b === 0) throw new RangeError('Cannot divide by zero');
  const result = operations.get(operation)(a, b);
  if (Math.abs(result) > Number.MAX_SAFE_INTEGER) throw new RangeError('Result out of range');
  return result;
}

function readInteger(value) {
  return value !== null && /^-?\d+$/.test(value) ? Number(value) : NaN;
}

export function handleRequest(request, response) {
  const { pathname, searchParams } = new URL(request.url, 'http://localhost');
  const operation = pathname.slice(1);
  function send(status, body) {
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end(JSON.stringify(body));
  }
  if (request.method !== 'GET') return send(405, { error: 'Use GET' });
  if (pathname === '/health') {
    return send(200, {
      status: 'ok',
      environment: process.env.APP_ENV ?? 'local',
      configured: Boolean(process.env.APP_SECRET),
    });
  }
  if (!operations.has(operation)) return send(404, { error: 'Unknown endpoint' });
  try {
    const a = readInteger(searchParams.get('a'));
    const b = readInteger(searchParams.get('b'));
    return send(200, { result: calculate(operation, a, b) });
  } catch (error) {
    if (error instanceof RangeError) return send(400, { error: error.message });
    return send(500, { error: 'Internal server error' });
  }
}
