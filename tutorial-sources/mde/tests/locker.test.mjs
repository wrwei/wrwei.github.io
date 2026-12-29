import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {buildLocker} from '../tools/locker.mjs';
import {ensureRunner} from '../tools/runner.mjs';

const source = fileURLToPath(new URL('../', import.meta.url));

test('the locker download reproduces every pair of reports and the edited cases', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mde-locker-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  for (const file of ['locker', 'runner/src', 'runner/pom.xml']) {
    fs.cpSync(path.join(source, file), path.join(root, file), {recursive: true});
  }
  const jar = ensureRunner(path.join(source, 'runner'));
  const dest = path.join(root, 'site');
  assert.equal(buildLocker({root, dest, jar}), 32);
  const cwd = path.join(root, 'unpacked');
  fs.mkdirSync(cwd);
  execFileSync('jar', ['xf', path.join(dest, 'downloads/locker.zip')], {cwd});
  const read = file => fs.readFileSync(path.join(cwd, file), 'utf8');
  const run = files => execFileSync('java', ['-jar', jar, ...files], {cwd});
  const jobs = fs.readdirSync(path.join(cwd, 'jobs')).map(f => 'jobs/' + f);
  assert.equal(jobs.length, 64);
  run(jobs);
  for (const job of jobs) {
    const key = path.basename(job, '.properties');
    const output = `out/${key}/output.txt`;
    assert.equal(read(`out/${key}/status.txt`).trim(), 'ok');
    assert.equal(read(output), fs.readFileSync(path.join(root, 'out/locker/run', output), 'utf8'));
  }

  // Exercise 2. The final row has an earlier time than the original direction.
  const file = 'models/2001-repeat.flexmi';
  function check(model, outcome, evl) {
    fs.writeFileSync(path.join(cwd, file), model);
    run(['jobs/2001-repeat-eol.properties', 'jobs/2001-repeat-evl.properties']);
    assert.equal(read('out/2001-repeat-eol/output.txt').trim(), outcome);
    assert.match(read('out/2001-repeat-evl/output.txt'), evl);
  }
  const edited = read(file).replace('</batch>', '<display attempt="96" kind="REFER" delayMs="1900"/>\n</batch>');
  check(edited, 'attempts=100 timely=95\nPASS', /All constraints are satisfied/);

  // Exercise 3. Shift all the IDs, then introduce a display with a positive but absent key.
  const shifted = edited.replace(/(number|attempt)="(\d+)"/g, (_, field, n) => `${field}="${Number(n) + 100}"`);
  const policy = read('checks.eol')
    .replace('self.attempt >= 1 and self.attempt <= 100', 'self.attempt >= 1')
    .replace('i >= 1 and i <= 100', 'i >= 1')
    .replace('d | d.wellFormed()', 'd | ids.includes(d.attempt) and d.wellFormed()');
  fs.writeFileSync(path.join(cwd, 'checks.eol'), policy);
  check(shifted, 'attempts=100 timely=95\nPASS', /All constraints are satisfied/);
  check(shifted.replace('attempt="101"', 'attempt="1"'), 'INCONCLUSIVE', /Error \[Usable\]/);
});
