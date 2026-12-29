(() => {
  "use strict";
  for (const root of document.querySelectorAll("[data-isabelle-explorer]")) {
    const chinese = root.closest("[lang]")?.lang.toLowerCase().startsWith("zh");
    const text = (en, zh) => chinese ? zh : en;
    const form = root.querySelector("[data-guard-form]");
    const summary = root.querySelector("[data-guard-summary]");
    const list = root.querySelector("[data-guard-checks]");
    const effect = root.querySelector("[data-guard-effect]");
    const expression = root.querySelector("[data-guard-expression]");
    const history = root.querySelector("[data-guard-history]");
    const rows = history.querySelector("tbody");
    function clearHistory() {
      rows.replaceChildren();
      history.hidden = true;
    }
    function appendRequest(before, allowed) {
      const row = rows.insertRow();
      const after = allowed ? before.target : before.current;
      const values = [before.current + "°", before.target + "°", allowed ? "True" : "False", after + "°"];
      for (const value of values) row.insertCell().textContent = value;
      if (rows.rows.length > 8) rows.deleteRow(0);
      history.hidden = false;
    }
    const currentInput = form.elements.namedItem("current");
    const targetInput = form.elements.namedItem("target");
    const latchedInput = form.elements.namedItem("latched");
    const supportedInput = form.elements.namedItem("supported");
    const inside = angle => 0 <= angle && angle <= 90;
    function read() {
      const current = Number(currentInput.value);
      const target = Number(targetInput.value);
      // Check the literal before relying on Number, which can round away a fractional part.
      const whole = input => /^-?\d+(?:\.0+)?$/.test(input.value);
      const valid = whole(currentInput) && whole(targetInput) &&
        current >= -180 && current <= 180 && target >= -180 && target <= 180;
      return {current, target, valid, latched: latchedInput.checked, supported: supportedInput.checked};
    }
    function render(message = "") {
      const state = read();
      list.replaceChildren();
      effect.textContent = message;
      root.dataset.guard = "unknown";
      if (!state.valid) {
        summary.textContent = text(
          "Enter whole degrees from −180 to 180 without exponents.",
          "请输入 −180° 至 180° 之间的整数角度，不要使用指数记法。"
        );
        expression.textContent = text(
          "Enter valid integer inputs to obtain an Isabelle expression.",
          "输入有效的整数角度后即可生成 Isabelle 表达式。"
        );
        return false;
      }
      const conditions = [
        [text("Starting angle satisfies the invariant", "当前角度满足不变式"), inside(state.current)],
        [text("Lid is unlatched", "盖子已解锁"), !state.latched],
        [text("Container has support", "容器有支撑"), state.supported],
        [text("Target angle satisfies the invariant", "目标角度满足不变式"), inside(state.target)]
      ];
      const allowed = conditions.every(([, passes]) => passes);
      for (const [label, passes] of conditions) {
        const item = document.createElement("li");
        item.textContent = chinese
          ? `${passes ? "通过" : "未通过"}：${label}`
          : `${passes ? "Pass" : "Fail"}: ${label}`;
        item.dataset.passes = String(passes);
        list.append(item);
      }
      root.dataset.guard = allowed ? "true" : "false";
      summary.textContent = allowed
        ? text("The guard returns True. The request is allowed.", "守卫条件为真（True），允许更新。")
        : text("The guard returns False. The request is rejected.", "守卫条件为假（False），拒绝更新。");
      expression.textContent = `value "may_open ⦇lid_angle = (${state.current}), lid_latched = ${state.latched ? "True" : "False"}, lid_supported = ${state.supported ? "True" : "False"}⦈ (${state.target})"`;
      return allowed;
    }
    form.addEventListener("input", event => {
      if (event.target !== targetInput) clearHistory();
      render();
    });
    form.addEventListener("submit", event => {
      event.preventDefault();
      const before = read();
      const allowed = render();
      if (!before.valid) return;
      appendRequest(before, allowed);
      if (allowed) {
        // Keep the checks and Isabelle expression for the request we actually received.
        currentInput.value = String(before.target);
        effect.textContent = text(
          `Start ${before.current}°. End ${before.target}°. The angle invariant holds.`,
          `起始角度为 ${before.current}°，更新后为 ${before.target}°，仍满足角度不变式。`
        );
      } else {
        effect.textContent = text(
          `Update withheld: the angle remains ${before.current}°.`,
          `未执行更新。当前角度仍为 ${before.current}°。`
        );
      }
    });
    root.querySelector("[data-guard-reset]").addEventListener("click", () => {
      form.reset();
      clearHistory();
      render(text("Restored the initial example.", "已恢复初始示例。"));
    });
    render();
    form.hidden = false;
  }
})();
