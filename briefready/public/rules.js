const CATEGORIES = {
  pages:            { re: /\b(pages?|home ?page|about|contact|gallery|landing)\b/i, q: "Which pages do you need?", p: "High" },
  features:         { re: /\b(login|sign ?up|payments?|chat(bot)?|admin|search|booking|cart|forms?|dashboard)\b/i, q: "Which features must be included?", p: "High" },
  content:          { re: /\b(content|text|copy|photos?|images?|logo)\b/i, q: "Who will provide the text and images?", p: "Medium" },
  deadline:         { re: /\b(deadline|jaldi|next (monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month)|asap|quickly|soon|urgent|today|tomorrow|by \w+ \d+|\d+ (days?|weeks?|months?))\b/i, q: "What is the exact delivery date?", p: "High" },
  budget:           { re: /(₹|\$|\brs\.? ?\d|\binr\b|\bbudget\b)/i, q: "What is the budget?", p: "Medium" },
  "definition of done": { re: /\b(done when|complete when|acceptance|success criteria|sign[- ]?off)\b/i, q: "How will we agree the work is finished?", p: "High" },
  responsibilities: { re: /\b(we will|i will|you will|responsible|provided by)\b/i, q: "Who is responsible for what, and who approves?", p: "Medium" },
  constraints:      { re: /\b(must|only|modern|simple|responsive|mobile|brand|colou?rs?)\b/i, q: "Are there design references or limits to follow?", p: "Medium" },
  "tech and platform": { re: /\b(website|web ?app|android|ios|wordpress|react|hosting|domain)\b/i, q: "Any platform or hosting preference?", p: "Low" },
};
const VAGUE = /\b(modern|jaldi|simple|quickly|quick|asap|soon|urgent|user[- ]friendly|nice|good|clean|etc|some|few)\b/i;
function analyseWithRules(text) {
  const clauses = text.split(/(?<=[.!?;\n])|,(?!\d)/).map(s => s.trim()).filter(Boolean);
  return Object.entries(CATEGORIES).map(([category, { re }]) => {
    const hits = clauses.filter(c => re.test(c));
    const clear = hits.find(c => !VAGUE.test(c));
    const quote = clear || hits[0] || "";
    const label = clear ? "Confirmed" : quote ? "Unclear" : "Missing";
    return { category, label, quote };
  });
}

// A quote that is not literally in the request is thrown away.
function verify(items, text) {
  return Object.keys(CATEGORIES).map(category => {
    const item = items.find(i => i.category === category);
    const ok = item && typeof item.quote === "string" && item.quote && text.includes(item.quote);
    if (!ok || !["Confirmed", "Unclear"].includes(item.label)) return { category, label: "Missing", quote: "" };
    return { category, label: item.label, quote: item.quote };
  });
}

function findConflict(text) {
  const heavy = /\b(ai|chat(bot)?|payments?|admin)\b/i.test(text);
  const days = text.match(/\b(\d+) days?\b/i);
  if (heavy && (/\bsimple\b/i.test(text) || (days && Number(days[1]) <= 3)))
    return "Possible conflict: complex features with a “simple” scope or a very short deadline.";
  return "";
}
