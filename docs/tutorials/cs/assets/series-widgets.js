(function () {
  'use strict';
  var zh = document.documentElement.lang.indexOf('zh') === 0;
  var bits = document.getElementById('bit-explorer');
  if (bits) {
    var input = bits.querySelector('input');
    var output = bits.querySelector('[role="status"]');
    function convert() {
      var value = Number(input.value);
      if (input.value.trim() === '' || !Number.isInteger(value) || value < 0 || value > 255) {
        output.textContent = zh ? '请输入 0 到 255 的整数。' : 'Enter an integer from 0 to 255.';
        return;
      }
      output.textContent = (zh ? '位：' : 'Bits: ') + value.toString(2).padStart(8, '0') +
        (zh ? '；十六进制：' : '; hex: ') + value.toString(16).padStart(2, '0') +
        (zh ? '；补码解释：' : '; two’s-complement interpretation: ') + (value < 128 ? value : value - 256);
    }
    input.addEventListener('input', convert); convert();
  }
  var cpu = document.getElementById('cpu-explorer');
  if (cpu) {
    var step = cpu.querySelector('[data-action="step"]');
    var reset = cpu.querySelector('[data-action="reset"]');
    var state = cpu.querySelector('[role="status"]');
    var pc, acc, memory;
    function show(halted) {
      state.textContent = 'PC=' + pc + ', ACC=' + acc + ', memory[0]=' + memory +
        (halted ? (zh ? '。已停机。' : '. Halted.') : '');
    }
    function start() { pc = 0; acc = 0; memory = 0; step.disabled = false; show(false); }
    step.addEventListener('click', function () {
      if (pc === 0) acc = 250;
      else if (pc === 1) acc = (acc + 10) % 256;
      else if (pc === 2) memory = acc;
      else if (pc !== 3) return;
      pc += 1; step.disabled = pc === 4; show(pc === 4);
    });
    reset.addEventListener('click', start); start();
  }
})();

// The extra experiments reveal rows from actual Python runs. Without JavaScript
// all rows, headings and explanations remain available for reading and print.
(function () {
  'use strict';
  const trace = document.querySelector('.run-trace');
  if (!trace) return;
  const zh = document.documentElement.lang.startsWith('zh');
  const choices = trace.querySelector('select');
  const panels = [...trace.querySelectorAll('.run-case')];
  const status = trace.querySelector('.run-status');
  const next = trace.querySelector('[data-action=next]');
  const all = trace.querySelector('[data-action=all]');
  const restart = trace.querySelector('[data-action=start]');
  let count;
  function render(step) {
    const panel = panels[choices.selectedIndex];
    const rows = [...panel.querySelectorAll('tbody tr')];
    count = Math.min(step, rows.length);
    panels.forEach(item => { item.hidden = item !== panel; });
    rows.forEach((row, i) => {
      row.hidden = i >= count;
      row.classList.toggle('current', i === count - 1);
    });
    const done = count === rows.length;
    panel.querySelector('.run-note').hidden = !done;
    next.disabled = all.disabled = done;
    restart.disabled = count === 0;
    const labels = [...panel.querySelectorAll('th')].map(h => h.textContent);
    const values = count ? [...rows[count - 1].cells].map((cell, i) =>
      labels[i] + ' ' + cell.textContent).join(' · ') : '';
    status.textContent = (zh ? '步骤 ' : 'Step ') + count + ' / ' + rows.length;
    if (done) status.textContent += zh ? ' · 完成' : ' · Complete';
    const detail = document.createElement('span');
    detail.className = 'spoken';
    detail.textContent = values + (done ? ' ' + panel.querySelector('.run-note').textContent : '');
    status.appendChild(detail);
  }
  choices.addEventListener('change', () => render(0));
  next.addEventListener('click', () => render(count + 1));
  all.addEventListener('click', () => render(Infinity));
  restart.addEventListener('click', () => render(0));
  render(0);
  trace.querySelector('.trace-controls').hidden = false;
})();
