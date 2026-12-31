const { test } = require("node:test");
const assert = require("node:assert/strict");
const { bundledFeeds } = require("./animated-feeds");
const css = require("../v1/css1.json");
const bt = require("../v1/bt1.json");
const animated = require("../v1/animated.json");
const rules = require("../v1/cycani.json");
const ids = sources => sources.map(source => source.id);

test("published files use schema 2 and unique IDs without build flags", () => {
  for (const feed of [css, bt, animated, rules]) {
    assert.equal(feed.schemaVersion, 2);
    for (const list of [feed.mediaSources, feed.exportedMediaSourceDataList?.mediaSources].filter(Boolean)) {
      assert.ok(list.length);
      assert.equal(new Set(ids(list)).size, list.length);
      assert.ok(list.every(source => !Object.hasOwn(source, "clientVersions")));
    }
  }
  assert.ok(css.exportedMediaSourceDataList.mediaSources.every(s => !["json-api", "rule"].includes(s.factoryId)));
});

test("the two bundled feeds partition current sources after the six existing sources are excluded", () => {
  const existing = new Set(["xifan-dongman", "girigiri-ai-dongman", "yinghua-dongman", "haixing-dongman", "hanime1-1080p", "hanime1-720p"]);
  assert.ok(animated.name.trim() && rules.name.trim());
  assert.notEqual(animated.name, rules.name);
  assert.deepEqual(rules.mediaSources.map(s => s.id), ["ciyuancheng-donghua"]);
  const [rule] = rules.mediaSources;
  assert.equal(rule.factoryId, "rule");
  assert.equal(rule.arguments.tier, 4);
  assert.equal(rule.arguments.rule.baseUrl, "https://www.cycani.org");
  assert.deepEqual(rule, css.mediaSources.find(s => s.id === rule.id));
  assert.deepEqual(animated.mediaSources, css.mediaSources.filter(s => !existing.has(s.id) && s.id !== rule.id));
  const tiers = css.mediaSources.map(s => s.arguments.tier);
  assert.deepEqual(tiers, [...tiers].sort((a, b) => a - b));
});

test("missing or duplicate bundled sources stop publishing", () => {
  assert.throws(() => bundledFeeds(animated), /missing bundled rule/);
  assert.throws(() => bundledFeeds({ ...css, mediaSources: css.mediaSources.concat(rules.mediaSources) }), /duplicate source ID/);
  assert.throws(() => bundledFeeds(rules), /empty Animated feed/);
});
