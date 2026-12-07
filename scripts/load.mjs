import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { performance } from 'node:perf_hooks';

const [base = 'http://127.0.0.1:8080', scenario = 'baseline', report] = process.argv.slice(2);
const profiles = {
  baseline: [[8, 30]],
  stress: [[16, 10], [32, 10], [64, 10], [128, 10], [256, 10], [512, 10], [768, 10], [1024, 10]],
  spike: [[8, 10], [256, 10], [8, 10]],
  soak: [[16, 180]],
  ci: [[8, 30]],
};
if (!Object.hasOwn(profiles, scenario)) throw new Error(`Unknown scenario: ${scenario}`);
const endpoints = [
  ['/add?a=13&b=5', 18],
  ['/multiply?a=9&b=8', 72],
];
const goals = { p95Ms: 500, errorPct: 1 };

async function measure(users, seconds) {
  const latencies = [];
  let errors = 0;
  const start = performance.now();
  const finish = start + seconds * 1000;
  await Promise.all(Array.from({ length: users }, async (_, worker) => {
    let iteration = worker;
    while (performance.now() < finish) {
      const [path, expected] = endpoints[iteration++ % endpoints.length];
      const requestStart = performance.now();
      try {
        const response = await fetch(base + path, { signal: AbortSignal.timeout(2000) });
        const body = await response.json();
        if (!response.ok || body.result !== expected) errors++;
      } catch {
        errors++;
      } finally {
        latencies.push(performance.now() - requestStart);
      }
    }
  }));
  const elapsed = (performance.now() - start) / 1000;
  latencies.sort((a, b) => a - b);
  const requests = latencies.length;
  return {
    users, seconds, requests, errors,
    meanMs: latencies.reduce((total, value) => total + value, 0) / requests,
    p95Ms: latencies[Math.ceil(0.95 * requests) - 1],
    requestsPerSecond: requests / elapsed,
    errorPct: 100 * errors / requests,
  };
}

const results = [];
for (const [users, seconds] of profiles[scenario]) {
  const result = await measure(users, seconds);
  results.push(result);
  console.log(JSON.stringify(result));
}
if (report) {
  await mkdir(dirname(report), { recursive: true });
  await writeFile(report, JSON.stringify({ scenario, goals, results }, null, 2) + '\n');
}
if (scenario === 'ci' && results.some(({ p95Ms, errorPct }) =>
  p95Ms >= goals.p95Ms || errorPct >= goals.errorPct)) {
  console.error('Performance goals were missed');
  process.exitCode = 1;
}
