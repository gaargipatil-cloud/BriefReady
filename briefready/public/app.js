const $ = id => document.getElementById(id);
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let items = [], source = "";

$("analyse").onclick = async () => {
  source = $("request").value.trim();
  if (source.length < 10) return ($("status").textContent = "Add a longer request (at least 10 characters).");
  if (source.length > 8000) return ($("status").textContent = "Keep the request under 8,000 characters.");
  $("analyse").disabled = true;
  $("status").textContent = "Analysing…";
  let note = "";
  if (/[\u0900-\u097F]/.test(source)) note = "Rule-based analysis works for English only. ";
  items = analyseWithRules(source);
  if ($("useAI").checked) {
    try {
      const masked = source
        .replace(/\S+@\S+\.\w+/g, "[email]")
        .replace(/https?:\/\/\S+/g, "[link]")
        .replace(/(\+91[\s-]?)?\b\d{5}[\s-]?\d{5}\b/g, "[phone]");
      const res = await fetch("/api/analyse", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({ text: masked })
});
      if (!res.ok) throw new Error();
      items = verify((await res.json()).items, source);
    } catch {
      note += "AI unavailable, showing rule-based results. ";
    }
  }
  items.forEach(i => (i.value = i.quote));
  $("status").textContent = note + findConflict(source);
  $("analyse").disabled = false;
  render();
};

function render() {
  // Highlight quoted phrases in the original request
  let html = esc(source);
  const done = new Set();
  items.filter(i => i.quote && !done.has(i.quote) && done.add(i.quote)).forEach(i => {
    html = html.replace(esc(i.quote), m => `<mark class="${i.label}" title="${i.category}">${m}</mark>`);
  });
  $("original").innerHTML = html;

  $("findings").innerHTML = items.map((i, n) => `
    <div class="row">
      <b>${i.category}</b>
      <select data-n="${n}" data-field="label">
        ${["Confirmed", "Unclear", "Missing"].map(l => `<option ${l === i.label ? "selected" : ""}>${l}</option>`).join("")}
      </select>
      <small>${i.quote ? `Evidence: “${esc(i.quote)}”` : "No evidence in the request"}</small>
      <input data-n="${n}" data-field="value" value="${esc(i.value)}" aria-label="${i.category} detail" placeholder="Add a detail you have confirmed">
    </div>`).join("");
  writeOutputs();
}

function writeOutputs() {
  const known = i => i.label === "Confirmed" && i.value.trim();
  const facts = items.filter(known);
  const traced = facts.filter(i => i.quote && source.includes(i.quote) && i.value.trim() === i.quote).length;
  if ($("audit")) $("audit").textContent = `Audit: ${traced} of ${facts.length} brief facts match a quote; ` +
    `${facts.length - traced} added or edited by reviewer; ${items.length - facts.length} to be confirmed.`;

  $("briefText").value = "PROJECT BRIEF (draft)\n\n" +
    items.map(i => `${i.category.toUpperCase()}: ${known(i) ? i.value.trim() : "To be confirmed"}`).join("\n");
  $("checkText").value = items.map(i => known(i)
    ? `[ ] Deliver (${i.category}): ${i.value.trim()}`
    : `[ ] Confirm ${i.category}`).join("\n");

  const rank = { High: 0, Medium: 1, Low: 2 };
  const open = items.filter(i => !known(i))
    .map(i => ({ ...CATEGORIES[i.category] }))
    .sort((a, b) => rank[a.p] - rank[b.p]);
  $("questions").innerHTML = open.map(q =>
    `<div class="row">${q.p} <input value="${esc(q.q)}"> <button data-one>Copy</button></div>`).join("") +
    `<button data-all>Copy all as a message</button>`;
}

$("findings").addEventListener("change", e => {
  const { n, field } = e.target.dataset;
  items[n][field] = e.target.value;
  writeOutputs(); // regenerates brief and checklist
});

document.addEventListener("click", async e => {
  const el = e.target;
  const { tab, copy } = el.dataset;
  if (tab) {
    document.querySelectorAll("[data-tab]").forEach(b => {
      b.setAttribute("aria-selected", b.dataset.tab === tab);
      $(b.dataset.tab).hidden = b.dataset.tab !== tab;
    });
  }
  let text;
  if (copy) text = $(copy).value;
  if ("one" in el.dataset) text = el.previousElementSibling.value;
  if ("all" in el.dataset) text = "Before we start, could you confirm:\n" +
    [...document.querySelectorAll("#questions input")].map((q, n) => `${n + 1}. ${q.value}`).join("\n");
  if (text !== undefined) {
    await navigator.clipboard.writeText(text);
    $("status").textContent = "Copied.";
  }
});

$("questions").textContent = "Paste a request and select Analyse request.";
