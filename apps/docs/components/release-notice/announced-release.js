const DAYS_TO_ANNOUNCE = 5;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/** The heading of a major or minor release, such as `## v0.2.0 (2027-01-01)`. */
const MAJOR_OR_MINOR_HEADING = /^## v(\d+\.\d+\.0) \((\d{4}-\d{2}-\d{2})\)$/m;

/**
 * Finds the latest major or minor release. Patches are not announced.
 *
 * @param {string} changelog The text of `CHANGELOG.md`, with the latest release first.
 * @returns {{ version: string, date: string }}
 */
function findAnnouncedRelease(changelog) {
  const heading = MAJOR_OR_MINOR_HEADING.exec(changelog);
  if (!heading) {
    throw new Error(
      'Found no major or minor release in the changelog. Expected a heading such as "## v0.2.0 (2027-01-01)".',
    );
  }
  const [, version, date] = heading;
  return { version, date };
}

/**
 * @param {string} releaseDate Such as `2027-01-01`, in UTC.
 * @param {Date} now
 * @returns {boolean}
 */
function isStillAnnounced(releaseDate, now) {
  const age = now.getTime() - new Date(releaseDate).getTime();
  return age < DAYS_TO_ANNOUNCE * MILLISECONDS_PER_DAY;
}

module.exports = { findAnnouncedRelease, isStillAnnounced };
