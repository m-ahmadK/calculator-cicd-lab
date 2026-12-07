import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

for (const folder of ['src', 'tests', 'scripts']) {
  for (const file of readdirSync(folder).filter((name) => name.endsWith('.mjs'))) {
    const path = `${folder}/${file}`;
    const source = readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
    if (!source.endsWith('\n') || /[ \t]+$/m.test(source) || /^\t/m.test(source)) {
      console.error(`${path} has invalid whitespace`);
      process.exitCode = 1;
    }
    if (spawnSync(process.execPath, ['--check', path], { stdio: 'inherit' }).status !== 0) {
      process.exitCode = 1;
    }
  }
}
