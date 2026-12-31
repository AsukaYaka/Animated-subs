const { test } = require("node:test");
const assert = require("node:assert/strict");
const { bundledFeeds } = require("./animated-feeds");
const css = require("../v1/css1.json");
const bt = require("../v1/bt1.json");
const animated = require("../v1/animated.json");
const rules = require("../v1/cycani.json");
const ids = sources => sources.map(source => source.id);

// Maximum codec versions in Animated's Izuko TV v1.1.0 snapshot.
const webVersions = new Map([["web-selector", 2], ["json-api", 1], ["rule", 1]]);
const btVersions = new Map([["rss", 2]]);

function checkList(list, versions) {
  assert.ok(Array.isArray(list) && list.length > 0);
  assert.equal(new Set(ids(list)).size, list.length);
  for (const source of list) {
    const { id, factoryId, version, arguments: args } = source;
    assert.ok(!Object.hasOwn(source, "clientVersions"), id);
    assert.ok(versions.has(factoryId), `${id}: unexpected factory ${factoryId}`);
    assert.ok(Number.isInteger(version) && version > 0 && version <= versions.get(factoryId),
      `${id}: unsupported ${factoryId} version ${version}`);
    if (factoryId === "web-selector" || factoryId === "rss") {
      assert.equal(typeof args.description, "string", `${id}: missing description`);
      assert.equal(typeof args.iconUrl, "string", `${id}: missing iconUrl`);
    }
  }
}

test("schema 2 feeds use supported Animated codecs and unique IDs without build flags", () => {
  for (const feed of [css, bt, animated, rules]) {
    assert.equal(feed.schemaVersion, 2);
    checkList(feed.mediaSources, feed === bt ? btVersions : webVersions);
  }
});

test("both category feeds retain legacy lists without current-only source features", () => {
  const web = css.exportedMediaSourceDataList.mediaSources;
  checkList(web, new Map([["web-selector", 2]]));
  checkList(bt.exportedMediaSourceDataList.mediaSources, new Map([["rss", 1]]));
  for (const source of web) {
    const formats = Object.values(source.arguments.searchConfig ?? {});
    assert.ok(!formats.some(format => format?.linkTemplate != null), `${source.id}: legacy linkTemplate`);
  }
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
