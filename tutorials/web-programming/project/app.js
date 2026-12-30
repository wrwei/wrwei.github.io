const byId = id => document.getElementById(id);
const search = byId("search");
const sort = byId("sort");
const fileInput = byId("file");
const language = byId("language");
const statusLine = byId("status");

const labels = {
  open: ["Open JSON", "打开 JSON"],
  title: ["Observation log", "观测日志"],
  stations: ["Stations", "观测站数"],
  observations: ["Observations", "观测次数"],
  minutes: ["Minutes", "分钟数"],
  heading: ["By station", "各站记录"],
  search: ["Find a station", "查找观测站"],
  hint: ["Name or part of it", "输入站名或其中几个字"],
  sort: ["Order", "排序方式"],
  original: ["Report order", "报告原顺序"],
  name: ["Name", "按站名"],
  longest: ["Most minutes first", "按时长从长到短"],
  clear: ["Clear filters", "清除筛选"],
  reset: ["Restore example", "恢复示例"],
  caption: ["Observations and minutes by station", "各站观测次数和时长"],
  station: ["Station", "观测站"],
  note: ["Totals reflect the visible stations. Bars show each station’s share of all minutes in the report.",
         "上方合计只统计当前显示的观测站。条形表示各站时长占整份报告总时长的比例。"],
  sample: ["Example report", "示例报告"],
  idle: ["Choose a Skylog JSON file. Your data stays on this device.", "请选择 Skylog 的 JSON 文件。数据只在本机读取。"],
  loading: ["Reading the local file…", "正在读取本地文件…"],
  ready: ["Report loaded on this device.", "已在本机载入报告。"],
  empty: ["This report has no stations.", "这份报告中没有观测站。"],
  noMatch: ["No stations match. Try a shorter name or clear the search.", "没有匹配的观测站。请缩短关键词或清除筛选。"],
  file: ["Choose a file ending in .json.", "请选择扩展名为 .json 的文件。"],
  read: ["Could not read the file as UTF-8.", "无法按 UTF-8 读取文件。"],
  json: ["Invalid JSON. Check the file syntax.", "JSON 格式有误，请检查文件语法。"],
  shape: ["Expected a report object with a stations array.", "报告必须是含 stations 数组的对象。"],
  counts: ["Both report totals must be nonnegative safe integers.", "观测总次数和总分钟数必须是非负安全整数。"],
  badName: ["Each station needs a nonblank text name.", "每个站名必须是非空白字符串。"],
  duplicate: ["Station names must be unique.", "报告中有重复的站名。"],
  rowCounts: ["Station counts and minutes must be positive safe integers.", "每站的观测次数和分钟数必须是正的安全整数。"],
  duration: ["Station minutes must average 1 to 1440 per observation.", "每站总时长必须在观测次数的 1 至 1440 倍之间，单位为分钟。"],
  mismatch: ["The station totals disagree with the report totals.", "各站数据之和与报告总计不一致。"],
  kept: ["Previous report kept.", "已保留原报告。"]
};

let chinese = new URLSearchParams(location.search).get("lang") === "zh";
let report = example;
let filename = "";
let state = "sample";
let problem = "";
let revision = 0;

function text(key) {
  return labels[key][chinese ? 1 : 0];
}

function showStatus() {
  statusLine.dataset.state = state;
  if (state === "error") {
    statusLine.textContent = text(problem) + " " + text("kept");
  } else {
    statusLine.textContent = text(state === "sample" ? "idle" : state);
  }
}

function stationRow(item) {
  const row = document.createElement("tr");
  const name = document.createElement("th");
  name.scope = "row";
  const label = document.createElement("bdi");
  label.textContent = item.station;
  if (report === example) label.lang = item.station === "西湖" ? "zh-Hans" : "en";
  name.append(label);

  const count = document.createElement("td");
  count.textContent = item.observations;
  const duration = document.createElement("td");
  duration.textContent = item.minutes;
  const track = document.createElement("span");
  track.className = "track";
  track.setAttribute("aria-hidden", "true");
  const fill = document.createElement("span");
  fill.style.width = (100 * item.minutes / report.minutes) + "%";
  track.append(fill);
  duration.append(track);
  row.append(name, count, duration);
  return row;
}

function render() {
  const rows = visibleStations(report, search.value, sort.value);
  const sum = totals(rows);
  byId("source").textContent = filename || text("sample");
  byId("stationCount").textContent = rows.length;
  byId("observations").textContent = sum.observations;
  byId("minutes").textContent = sum.minutes;
  const body = byId("rows");
  body.replaceChildren();
  for (const item of rows) body.append(stationRow(item));

  const empty = byId("empty");
  empty.hidden = rows.length > 0;
  empty.textContent = text(report.stations.length ? "noMatch" : "empty");
}

function translate() {
  document.documentElement.lang = chinese ? "zh-CN" : "en";
  document.title = "Skylog · " + text("title");
  for (const node of document.querySelectorAll("[data-label]")) {
    node.textContent = text(node.dataset.label);
  }
  search.placeholder = text("hint");
  language.textContent = chinese ? "English" : "中文";
  language.lang = chinese ? "en" : "zh-CN";
  byId("reset").textContent = text("reset");
  showStatus();
  render();
}

function clearFilters() {
  search.value = "";
  sort.value = "original";
  render();
}

function rejectImport(reason) {
  problem = reason;
  state = "error";
  showStatus();
}

async function loadFile(file) {
  // A newer choice or a reset invalidates this read, including any late error.
  const mine = ++revision;
  if (!file.name.toLowerCase().endsWith(".json")) return rejectImport("file");
  state = "loading";
  showStatus();

  let candidate;
  try {
    const bytes = await file.arrayBuffer();
    if (mine !== revision) return;
    const source = new TextDecoder("utf-8", {fatal: true}).decode(bytes);
    candidate = JSON.parse(source);
  } catch (error) {
    if (mine !== revision) return;
    return rejectImport(error instanceof SyntaxError ? "json" : "read");
  }
  const error = reportError(candidate);
  if (error) return rejectImport(error);

  // Commit only after parsing and validating the entire file.
  report = candidate;
  filename = file.name;
  state = "ready";
  clearFilters();
  showStatus();
}

search.addEventListener("input", render);
sort.addEventListener("change", render);
language.addEventListener("click", () => {
  chinese = !chinese;
  translate();
});
fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  fileInput.value = ""; // Allow another attempt with the same filename.
  if (file) loadFile(file);
});
byId("clear").addEventListener("click", () => {
  clearFilters();
  search.focus();
});
byId("reset").addEventListener("click", () => {
  revision++;
  report = example;
  filename = "";
  state = "sample";
  clearFilters();
  showStatus();
});

translate();
for (const item of document.querySelectorAll(".actions, .filters, #reset, #note")) {
  item.hidden = false;
}
