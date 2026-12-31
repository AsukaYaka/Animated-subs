// Both bundled feeds use the current, validated list, including its tier order.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const output = path.resolve(__dirname, "../v1");
const ruleId = "ciyuancheng-donghua";
// Already supplied by the other subscription bundled with Animated.
const existing = new Set([
  "xifan-dongman", "girigiri-ai-dongman", "yinghua-dongman",
  "haixing-dongman", "hanime1-1080p", "hanime1-720p",
]);

function bundledFeeds({ schemaVersion, mediaSources }) {
  assert.equal(schemaVersion, 2);
  assert.equal(new Set(mediaSources.map(s => s.id)).size, mediaSources.length, "duplicate source ID");
  const rule = mediaSources.find(s => s.id === ruleId);
  assert.ok(rule, "missing bundled rule " + ruleId);
  assert.equal(rule.factoryId, "rule");
  const sources = mediaSources.filter(s => s !== rule && !existing.has(s.id));
  assert.ok(sources.length, "empty Animated feed");
  return {
    animated: { schemaVersion, name: "Animated 默认补充源", mediaSources: sources },
    cycani: { schemaVersion, name: "可选规则源订阅", mediaSources: [rule] },
  };
}

if (require.main === module) {
  const category = JSON.parse(fs.readFileSync(path.join(output, "css1.json"), "utf8"));
  for (const [name, feed] of Object.entries(bundledFeeds(category))) {
    fs.writeFileSync(path.join(output, name + ".json"), JSON.stringify(feed, null, 2) + "\n");
  }
}

module.exports = { bundledFeeds };
