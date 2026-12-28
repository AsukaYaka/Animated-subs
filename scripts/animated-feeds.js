// Generate Animated-specific feeds from validated upstream output.
const fs = require("node:fs");
const assert = require("node:assert/strict");

const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
function publish(name, mediaSources) {
  assert(mediaSources.length > 0);
  assert.equal(new Set(mediaSources.map(s => s.id)).size, mediaSources.length);
  fs.writeFileSync("v1/" + name + ".json", JSON.stringify({ schemaVersion: 2, mediaSources }, null, 2) + "\n");
}

// These IDs are already supplied by the other bundled subscription.
const existing = new Set([
  "xifan-dongman", "girigiri-ai-dongman", "yinghua-dongman",
  "haixing-dongman", "hanime1-1080p", "hanime1-720p",
  // Shipped as its own bundled subscription so it never duplicates inside animated.json.
  "ciyuancheng-donghua",
]);
const sources = read("v1/css1.json").mediaSources;
publish("animated", sources.filter(s => !existing.has(s.id)));

const cycani = read("subs/rule/t4/cycani.json");
assert.equal(cycani.factoryId, "rule");
assert.equal(cycani.arguments.tier, 4);
assert.equal(cycani.arguments.rule.baseUrl, "https://www.cycani.org");
publish("cycani", [cycani]);
