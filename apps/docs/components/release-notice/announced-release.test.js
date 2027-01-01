const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { findAnnouncedRelease, isStillAnnounced } = require("./announced-release");

describe("findAnnouncedRelease", () => {
  for (const [kind, version] of [
    ["minor", "0.2.0"],
    ["major", "1.0.0"],
  ]) {
    it(`finds the latest ${kind} release`, () => {
      const changelog = `# Changelog\n\n## v${version} (2027-02-03)\n\n## v0.1.0 (2027-01-01)\n`;

      const release = findAnnouncedRelease(changelog);

      assert.deepEqual(release, { version, date: "2027-02-03" });
    });
  }

  it("skips patches", () => {
    const changelog = "# Changelog\n\n## v0.2.10 (2027-02-05)\n\n## v0.2.0 (2027-02-03)\n";

    const release = findAnnouncedRelease(changelog);

    assert.deepEqual(release, { version: "0.2.0", date: "2027-02-03" });
  });

  it("rejects a changelog without a release that it can read", () => {
    assert.throws(() => findAnnouncedRelease("# Changelog\n"), /Found no major or minor release/);
  });
});

describe("isStillAnnounced", () => {
  it("announces a release until 5 days have passed", () => {
    assert.equal(isStillAnnounced("2027-01-01", new Date("2027-01-05T23:59:59Z")), true);
    assert.equal(isStillAnnounced("2027-01-01", new Date("2027-01-06T00:00:00Z")), false);
  });
});
