const fs = require("fs");
eval(fs.readFileSync(__dirname + "/public/rules.js", "utf8") + `
const cases = [
  ["Build a modern website quickly", { deadline: "Unclear", budget: "Missing" }],
  ["We need Home, About and Contact pages. Budget is ₹50,000. Deadline is 15 March.", { pages: "Confirmed", budget: "Confirmed", deadline: "Confirmed" }],
  ["I want a simple app with AI chat, payments and admin panel in 2 days", { features: "Confirmed", constraints: "Unclear" }],
  ["We will provide the logo and photos.", { content: "Confirmed", responsibilities: "Confirmed" }],
  ["Make it nice and user-friendly, etc.", { pages: "Missing", budget: "Missing" }],
];
let passed = 0, total = 0;
for (const [text, expected] of cases) {
  const result = analyseWithRules(text);
  for (const [category, label] of Object.entries(expected)) {
    total++;
    const actual = result.find(i => i.category === category).label;
    if (actual === label) passed++;
    else console.log("FAIL:", text, "|", category, "expected", label, "got", actual);
  }
}
console.log(passed + " of " + total + " checks passed");
`);