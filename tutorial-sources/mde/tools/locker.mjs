// Turn event traces into the counts used in the MBSE and SysML v2 lessons.
// Generate the download and the page results from the same Epsilon runs.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {makeMd, newEnv, escapeHtml as esc} from '../../ai/tools/md.mjs';
import {runJobs} from './runner.mjs';
import {writeZip} from './bundle.mjs';
import {highlightBlocks} from './highlight.mjs';
import {head, footer, UI, overviewFile, lessonFile} from './pages.mjs';

const times = ['2000', '1999', '2001', 'missing'];
const variants = {
  base: ['No other change', '其余记录不变'],
  repeat: ['Repeat a direction for 1', '1 号重复显示指引'],
  duplicate: ['Register 99 twice, omit 100', '99 号登记两次，漏掉 100 号'],
  orphan: ['Add a display for 101', '新增 101 号显示记录'],
  blank: ['Omit the delay for 96', '96 号缺少用时'],
  invalid: ['Delay of −1 ms for 96', '96 号用时为 −1 ms'],
  build: ['Use build A', '换成 A 版'],
  gap: ['Mark the log incomplete', '标记日志不完整'],
};

function explain({variant, time}, zh) {
  const diagnostic = {
    duplicate: ['There are 100 rows but only 99 distinct registrations. Reconcile the register before counting.', '登记表虽有 100 行，却只有 99 个不同编号。请先核对登记表。'],
    orphan: ['No one registered as 101. Check the join key and batch for this display.', '登记表中没有 101 号。请核对这条显示记录所用的关联编号和批次。'],
    blank: ['Attempt 96 has a display with no time. A missing timestamp cannot be counted as zero.', '96 号有显示记录却没有用时。不能把缺失的时间当作零。'],
    invalid: ['The display for 96 appears to precede registration. Check clock alignment and pairing.', '96 号的显示时刻早于登记时刻。请检查时钟是否对齐、记录是否配对正确。'],
    build: ['This review concerns B. Even a perfect result for A would leave the question about B open.', '本次评审针对 B 版。即使 A 版全部及时，也无法据此判断 B 版是否达标。'],
    gap: ['We cannot tell whether a silent attempt had no direction or the recorder missed it.', '无法区分没有显示指引与记录设备漏记这两种情况。'],
  }[variant];
  if (diagnostic) return diagnostic[zh ? 1 : 0];
  const summary = {
    '1999': ['Attempt 95 qualifies with one millisecond to spare.', '95 号比时限早 1 毫秒，计为及时。'],
    '2000': ['The limit is inclusive. Attempt 95 supplies the last required success.', '时限包含端点。加上 95 号，及时次数恰好达标。'],
    '2001': ['Attempt 95 misses the deadline by one millisecond. WAIT cannot rescue it.', '95 号超时 1 毫秒，之前出现的 WAIT 不能算作指引。'],
    missing: ['The log is complete. Attempt 95 has only WAIT, so it counts as late.', '日志完整。95 号只有 WAIT，计为超时。'],
  }[time][zh ? 1 : 0];
  return summary + (variant === 'repeat' ? (zh ? '1 号仍只算一次。' : ' Attempt 1 still counts once.') : '');
}

function trace(time, variant) {
  const lines = ['<?nsuri locker?>', `<batch build="${variant === 'build' ? 'A' : 'B'}" completeLog="${variant !== 'gap'}">`];
  for (let id = 1; id <= 100; id++) {
    const number = variant === 'duplicate' && id === 100 ? 99 : id;
    lines.push(`  <registration number="${number}"/>`);
  }
  function display(id, kind, delay) {
    const field = delay == null ? '' : ` delayMs="${delay}"`;
    lines.push(`  <display attempt="${id}" kind="${kind}"${field}/>`);
  }
  for (let id = 1; id <= 94; id++) display(id, id % 2 ? 'READY' : 'REFER', 1500);
  if (variant === 'repeat') display(1, 'READY', 1600);
  display(95, 'WAIT', 300);
  if (time !== 'missing') display(95, 'REFER', time);
  display(96, 'READY', variant === 'blank' ? null : variant === 'invalid' ? -1 : 2200);
  display(97, 'REFER', 3000);
  if (variant === 'orphan') display(101, 'READY', 1200);
  return [...lines, '</batch>', ''].join('\n');
}

// Closed-form oracle for the fixtures. Even a malformed late record must block a verdict.
function expected(time, variant) {
  if (variant !== 'base' && variant !== 'repeat') {
    return ['INCONCLUSIVE', 'Error [Usable]: Check build, log coverage, IDs and display fields.'];
  }
  return ['1999', '2000'].includes(time)
    ? ['attempts=100 timely=95\nPASS', 'All constraints are satisfied.']
    : ['attempts=100 timely=94\nFAIL', 'Error [OnTime]: Only 94 of 100 were timely.'];
}

const programs = ['tally.eol', 'rules.evl'];
function collect(root, jar, work, entries) {
  fs.mkdirSync(path.join(work, 'models'), {recursive: true});
  const jobs = [], samples = [];
  for (const time of times) for (const variant of Object.keys(variants)) {
    const key = time + '-' + variant;
    const file = `models/${key}.flexmi`;
    samples.push({key, time, variant});
    const data = Buffer.from(trace(time, variant));
    fs.writeFileSync(path.join(work, file), data);
    entries.push({name: file, data});
    for (const program of programs) {
      const language = program.split('.')[1];
      const id = key + '-' + language;
      const fields = {language, program, emfatic: 'locker.emf', flexmi: file, out: 'out/' + id};
      entries.push({name: 'jobs/' + id + '.properties',
        data: Buffer.from(Object.entries(fields).map(([k, v]) => k + '=' + v + '\n').join(''))});
      jobs.push({key: id, language, program: path.join(root, 'locker', program),
        emfatic: path.join(root, 'locker/locker.emf'), flexmi: path.join(work, file)});
    }
  }
  const runs = runJobs(jar, jobs, path.join(work, 'run'));
  for (const sample of samples) {
    const {key, time, variant} = sample;
    sample.output = ['eol', 'evl'].map(lang => {
      const result = runs.get(key + '-' + lang);
      assert.equal(result.status, 'ok', key + ' ' + lang + '\n' + result.output);
      return result.output.trimEnd();
    });
    assert.deepEqual(sample.output, expected(time, variant), key + ' EOL / EVL');
  }
  return samples;
}

function experiment(samples, zh) {
  const options = (choices, label) => choices.map(x => `<option value="${x}">${label(x)}</option>`).join('');
  const outputs = samples.map(({key, output, variant, time}, i) =>
    `<div id="result-${key}"${i ? ' hidden' : ''}><p><code>models/${key}.flexmi</code></p>` +
    output.map((s, j) => `<strong>${programs[j]}</strong><div class="output"><pre>${esc(s)}</pre></div>`).join('') + `<p>${esc(explain({variant, time}, zh))}</p></div>`).join('');
  return `<div class="trace-lab" id="trace">
<div class="trace-choices" hidden>
<label>${zh ? '95 号首次显示 REFER' : 'First REFER for 95'}<select id="time">${options(times, x => x === 'missing' ? (zh ? '未显示' : 'Absent') : x + ' ms')}</select></label>
<label>${zh ? '再改一处' : 'One more change'}<select id="variant">${options(Object.keys(variants), x => variants[x][zh ? 1 : 0])}</select></label>
</div>
<noscript>${zh ? '下方为 2,000 ms 的基准结果。其他情况可下载后在本地运行。' : 'The baseline at 2,000 ms is shown. Download and run the other cases locally.'}</noscript>
<div id="reports" aria-live="polite" aria-atomic="true">${outputs}</div>
</div>`;
}

export function buildLocker({root, dest, jar}) {
  const entries = ['locker.emf', 'checks.eol', ...programs, 'HOWTO.txt',
    'runner/pom.xml', 'runner/src/main/java/mde/Run.java', 'runner/src/main/java/mde/ModelPrinter.java']
    .map(name => ({name, data: Buffer.from(fs.readFileSync(path.join(root,
      name.startsWith('runner/') ? name : 'locker/' + name), 'utf8').replace(/\r\n/g, '\n'))}));
  entries.push({name: 'LICENSE', data: fs.readFileSync(new URL('../../../LICENSE', import.meta.url))});
  const samples = collect(root, jar, path.join(root, 'out/locker'), entries);
  writeZip(path.join(dest, 'downloads/locker.zip'), entries);
  const records = [];
  for (const lang of ['en', 'zh']) {
    const zh = lang === 'zh';
    const L = UI[lang];
    const course = overviewFile(lang);
    const file = 'locker_' + lang.toUpperCase() + '.html';
    const [title, lead, ...lines] = fs.readFileSync(path.join(root, 'locker', lang + '.md'), 'utf8').replace(/\r\n/g, '\n').split('\n');
    const env = newEnv();
    const source = lines.join('\n').replace(/^\{\{(.+?)\}\}$/gm, (_, name) => {
      if (name === 'experiment') return experiment(samples, zh);
      const code = entries.find(e => e.name === name).data.toString().trimEnd();
      const fence = name === 'locker.emf' ? 'emfatic' : name.split('.')[1];
      return ['````' + fence, code, '````'].join('\n');
    });
    const body = highlightBlocks(makeMd({lang}).render(source, env));
    assert.deepEqual(env.errors, []);
    assert.equal(env.math.length, 0);
    assert.equal(env.counts.exercise, 3);
    assert.equal(env.counts.solution, 3);
    const answers = [...body.matchAll(/class="quiz-q" data-answer="(\d+)"/g)].map(m => m[1]);
    assert.equal(answers.length, 3);
    records.push([env.sections.map(s => s.id), answers]);
    const toc = env.sections.map(s => `<a href="#${s.id}">${esc(s.title)}</a>`).join('');
    fs.writeFileSync(path.join(dest, file), head(title, lead, lang) + `<body class="locker">
<a class="skip-link" href="#main">${L.skip}</a><div id="progress-bar"></div>
<nav class="site-nav" aria-label="${L.roadmap}"><a class="nav-brand" href="${course}">${L.crumb}</a>
<a class="lang-switch" href="locker_${zh ? 'EN' : 'ZH'}.html" hreflang="${zh ? 'en' : 'zh-CN'}">${L.language}</a></nav>
<main id="main"><div class="module-hero"><div class="series">${zh ? '选做实验 · 模块 05 之后 · 约 45 分钟' : 'Optional lab · After Module 05 · About 45 min'}</div>
<h1 class="module-title">${esc(title)}</h1><p class="module-lead">${esc(lead)}</p>
<a class="download-link" href="downloads/locker.zip" download>${zh ? '下载模型、代码和运行说明（ZIP）' : 'Download models, code and run instructions (ZIP)'}</a></div>
<nav class="lab-toc" aria-label="${L.contents}">${toc}</nav><div class="content">${body}</div>
<nav class="module-nav" aria-label="${L.roadmap}"><a href="${lessonFile(5, lang)}">← ${L.module} 05</a><a href="${lessonFile(6, lang)}">${L.module} 06 →</a></nav>
${footer(lang)}</main><script src="../ai/assets/tutorial.js" defer></script><script src="assets/locker.js" defer></script></body></html>`);
  }
  assert.deepEqual(records[0], records[1], 'Locker lab parity');
  return samples.length;
}
