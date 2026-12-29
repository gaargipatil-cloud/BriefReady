// Round 3: reply loop, Decision Maps with conflict check, Agreement Snapshots
const d = (name, re, q, options, p = "Medium") => ({ name, re, q, options, p });
const revisions = d("revisions", /\b(revisions?|changes|iterations?)\b/i, "How many revision rounds?", ["1 round", "2 rounds", "3 rounds"]);
const MAPS = {
  general: [revisions],
  website: [revisions,
    d("page count", /\b\d+ pages?\b|\bsingle[- ]page\b/i, "How many pages?", ["1 page", "3 to 5 pages", "6 or more pages"], "High"),
    d("domain and hosting", /\b(domain|hosting)\b/i, "Do you have a domain and hosting?", ["I have both", "I need a domain", "I need both"], "Low")],
  app: [revisions,
    d("target devices", /\b(android|ios|iphone|web app)\b/i, "Which devices?", ["Android", "iPhone", "Android and iPhone"], "High"),
    d("user accounts", /\b(login|sign ?up|accounts?)\b/i, "Do users need accounts?", ["Yes", "No"])],
  design: [revisions,
    d("size and format", /\b(a[345]|png|pdf|svg|\d+ ?x ?\d+)\b/i, "Which size or format?", ["Print", "Social media", "Both"], "High")],
  video: [revisions,
    d("video length", /\b\d+ ?(sec|seconds?|min|minutes?)\b/i, "How long is the video?", ["Under 1 minute", "1 to 3 minutes", "Over 3 minutes"], "High")],
  writing: [revisions,
    d("word count", /\b\d+ words?\b/i, "How long should each piece be?", ["Under 500 words", "500 to 1000 words", "Over 1000 words"], "High")],
};

const bar = document.createElement("p");
bar.innerHTML = `<label>Project type <select id="type">${Object.keys(MAPS).map(t => `<option>${t}</option>`).join("")}</select></label><br>
  <label><input type="checkbox" id="keep"> Keep my work on this device</label> <button id="wipe">Delete saved work</button>`;
$("analyse").before(bar);
const panel = document.createElement("section");
panel.innerHTML = `<h3>Decisions and agreement</h3><p id="progress"></p>
  <button id="snap">Save agreement snapshot</button> <button id="download">Download latest</button><div id="history"></div>`;
$("original").parentElement.append(panel);

let pack = [], proposals = [], reply = "", snaps = [];

function setType() {
  Object.values(MAPS).flat().forEach(x => delete CATEGORIES[x.name]);
  MAPS[$("type").value].forEach(x => (CATEGORIES[x.name] = x));
}

// Negated wording is never treated as a requirement
const baseRules = analyseWithRules;
analyseWithRules = text => baseRules(text).map(i =>
  /\b(don['’]?t|do not|not|no(?! later)|without)\b/i.test(i.quote) ? { ...i, label: "Unclear" } : i);

// Conflicts, showing both quotes
const PAIRS = [
  [/\b(simple|basic|small)\b/i, /\b(payments?|ai|chat ?bot|chat|admin|booking)\b/i, "Simple scope but complex feature"],
  [/\b(asap|quickly|urgent|[1-3] days?)\b/i, /\b(payments?|ai|admin|app)\b/i, "Very short time but large work"],
  [/\b(cheap|low budget|small budget|free)\b/i, /\b(premium|advanced|ai|payments?)\b/i, "Low budget but high expectation"],
];
findConflict = text => PAIRS.map(([a, b, why]) => {
  const x = text.match(a), y = text.match(b);
  return x && y ? `${why}: “${x[0]}” vs “${y[0]}”.` : "";
}).filter(Boolean).join(" ");

const baseAnalyse = $("analyse").onclick;
$("analyse").onclick = async () => {
  const length = $("request").value.trim().length;
  if (length < 10 || length > 8000) return baseAnalyse();
  setType();
  pack = []; proposals = []; reply = "";
  await baseAnalyse();
  const extra = MAPS[$("type").value].map(x => x.name);
  const found = analyseWithRules(source).filter(i => extra.includes(i.category));
  items = items.filter(i => !extra.includes(i.category)).concat(found.map(i => ({ ...i, value: i.quote })));
  const rank = { High: 0, Medium: 1, Low: 2 };
  pack = items.filter(i => i.label !== "Confirmed").map(i => i.category)
    .sort((a, b) => rank[CATEGORIES[a].p] - rank[CATEGORIES[b].p]).slice(0, 7);
  render();
};

const letters = "ABCD";
const choices = c => CATEGORIES[c].options ? [...CATEGORIES[c].options, "Not sure"] : [];
const value = i => (i.label === "Confirmed" && i.value.trim()) || "To be confirmed";

const baseOutputs = writeOutputs;
writeOutputs = () => {
  baseOutputs();
  const done = items.filter(i => value(i) !== "To be confirmed").length;
  $("progress").textContent = `${done} of ${items.length} decisions settled.`;
  // Each brief statement shows its source
  $("briefText").value = "PROJECT BRIEF (draft)\n\n" + items.map(i => {
    const v = value(i);
    const from = v === "To be confirmed" ? "" :
      i.quote === `Client reply: ${v}` ? " [source: client reply]" :
      v === i.quote.trim() ? ` [source: “${i.quote}”]` : " [added by reviewer]";
    return `${i.category.toUpperCase()}: ${v}${from}`;
  }).join("\n");
  $("questions").innerHTML = pack.map((c, n) => {
    const opts = choices(c).map((o, k) => `${letters[k]}) ${o}`).join("  ");
    return `<div class="row">${n + 1}. ${CATEGORIES[c].p} <input value="${esc(CATEGORIES[c].q + " " + opts)}"> <button data-one>Copy</button></div>`;
  }).join("") + `<button id="copyPack">Copy question pack</button>
    <p>Paste the client’s reply, such as “5B”, or one “1: answer” per line.</p>
    <textarea id="reply" aria-label="Client reply">${esc(reply)}</textarea><button id="read">Read reply</button>` +
    proposals.map((p, n) => `<div class="row">${p.category}: ${esc(p.answer)} <button data-approve="${n}">Approve</button></div>`).join("");
};

function readReply() {
  reply = $("reply").value;
  const coded = /^(\s*\d\s*[A-D]\b[\s,;]*)+$/i.test(reply);
  const found = coded
    ? [...reply.matchAll(/(\d)\s*([A-D])/gi)].map(m => [m[1], pack[m[1] - 1] && choices(pack[m[1] - 1])[letters.indexOf(m[2].toUpperCase())]])
    : [...reply.matchAll(/^\s*(\d)\s*[:.)-]\s*(.+)$/gm)].map(m => [m[1], m[2].trim()]);
    proposals = found.filter(([n, a]) => pack[n - 1] && a && !/^not sure$/i.test(a) && !a.includes("?"))
    .map(([n, answer]) => ({ category: pack[n - 1], answer }));
  writeOutputs();
  $("status").textContent = proposals.length ? "Review and approve each update." : "No usable answers found.";
}

function showHistory() {
  $("history").innerHTML = snaps.map((s, n) => {
    const changes = n ? Object.keys(s.data).filter(k => s.data[k] !== snaps[n - 1].data[k])
      .map(k => `${k}: ${snaps[n - 1].data[k] || "not listed"} → ${s.data[k]}`) : ["First version"];
    return `<div class="row"><b>Version ${n + 1}</b> ${esc(s.date)}<small>${changes.map(esc).join("<br>")}</small></div>`;
  }).join("");
}

function save() {
  try {
    if (!$("keep").checked) return localStorage.removeItem("briefready");
    localStorage.setItem("briefready", JSON.stringify({ source, items, pack, snaps, type: $("type").value }));
  } catch { $("status").textContent = "This browser could not save your work."; }
}

document.addEventListener("click", async e => {
  const { id, dataset } = e.target;
  if (id === "read") readReply();
  if (dataset.approve !== undefined) {
    const p = proposals.splice(dataset.approve, 1)[0];
    const item = items.find(i => i.category === p.category);
    Object.assign(item, { label: "Confirmed", value: p.answer, quote: `Client reply: ${p.answer}` });
    render();
  }
  if (id === "copyPack") {
    await navigator.clipboard.writeText("Please reply like “5B”, or “1: your answer”:\n" +
      [...document.querySelectorAll("#questions input")].map((q, n) => `${n + 1}. ${q.value}`).join("\n"));
    $("status").textContent = "Copied.";
  }
  if (id === "snap") {
    if (!items.length) return ($("status").textContent = "Analyse a request first.");
    const data = Object.fromEntries(items.map(i => [i.category, value(i)]));
    if (JSON.stringify(snaps.at(-1)?.data) === JSON.stringify(data)) return ($("status").textContent = "Nothing has changed since the last version.");
    snaps.push({ date: new Date().toLocaleString(), data });
    showHistory();
  }
  if (id === "download") {
    const s = snaps.at(-1);
    if (!s) return ($("status").textContent = "Save a snapshot first.");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([`Agreement snapshot, version ${snaps.length} (${s.date})\nNot a signed contract.\n\n` +
      Object.entries(s.data).map(([k, v]) => `${k}: ${v}`).join("\n")], { type: "text/plain" }));
    a.download = "agreement.txt";
    a.click();
  }
  if (id === "wipe") {
    try { localStorage.removeItem("briefready"); } catch {}
    location.reload();
    return;
  }
  save();
});
document.addEventListener("change", save);

$("request").addEventListener("change", () => {
  if ($("request").value.trim() !== source) { snaps = []; showHistory(); }
});

try {
  const s = JSON.parse(localStorage.getItem("briefready"));
  if (s?.items?.length) {
    $("keep").checked = true;
    $("type").value = s.type;
    setType();
    ({ source, items, pack, snaps } = s);
    $("request").value = source;
    render();
    showHistory();
  }
} catch { $("status").textContent = "Saved work could not be loaded."; }
const briefDownload = document.createElement("button");
briefDownload.textContent = "Download brief";
$("brief").append(briefDownload);
briefDownload.onclick = () => {
  if (!items.length) return ($("status").textContent = "Analyse a request first.");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([$("briefText").value], { type: "text/plain" }));
  a.download = "brief.txt";
  a.click();
};
const printArea = document.createElement("pre");
printArea.id = "printArea";
document.body.append(printArea);

const printStyle = document.createElement("style");
printStyle.textContent = `#printArea{display:none}
@media print{body > *:not(#printArea){display:none!important}
#printArea{display:block;white-space:pre-wrap;font:12pt/1.6 Georgia,serif;color:#000}
body{background:#fff}}`;
document.head.append(printStyle);

const printButton = document.createElement("button");
printButton.textContent = "Print brief";
$("brief").append(printButton);
printButton.onclick = () => {
  if (!items.length) return ($("status").textContent = "Analyse a request first.");
  printArea.textContent = $("briefText").value;
  window.print();
};