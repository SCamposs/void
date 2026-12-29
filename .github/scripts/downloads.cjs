"use strict";
const fs = require("node:fs");
const path = require("node:path");
const L = require("./release-lib.cjs");

const start = "<!-- downloads:start -->";
const end = "<!-- downloads:end -->";

function updateDownloads(readme, tag, digests) {
  L.validateTag(tag);
  const [exe, deb, image] = L.packageNames();
  const repo = "https://github.com/" + L.policy.repository;
  const values = {
    name: L.policy.name, prefix: L.policy.prefix, tag, repo, base: repo + "/releases/download/" + tag,
    exe, deb, image, debHash: digests[deb], imageHash: digests[image],
  };
  for (const hash of [values.debHash, values.imageHash]) {
    L.ensure(/^[0-9a-f]{64}$/.test(hash), "Missing or invalid download digest");
  }
  const first = readme.indexOf(start);
  const last = readme.indexOf(end);
  L.ensure(first >= 0 && last > first && first === readme.lastIndexOf(start) &&
    last === readme.lastIndexOf(end), "Expected one README download section");
  const template = fs.readFileSync(path.join(__dirname, "downloads.md"), "utf8");
  const block = template.trim().replace(/{{(\w+)}}/g, (_, key) => {
    L.ensure(Object.hasOwn(values, key), "Unknown download template field");
    return values[key];
  });
  return readme.slice(0, first + start.length) + "\n" + block + "\n" + readme.slice(last);
}

module.exports = { updateDownloads };
