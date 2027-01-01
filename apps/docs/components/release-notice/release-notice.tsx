import React, { useEffect, useState } from "react";
import { isStillAnnounced } from "./announced-release";

/**
 * The text of the banner. It decides in the browser, because the site is static
 * and may not be built again when the announcement ends. `styles.css` hides the
 * banner while this is empty.
 */
export function ReleaseNotice() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(isStillAnnounced(process.env.ANNOUNCED_RELEASE_DATE, new Date()));
  }, []);

  if (!isVisible) {
    return null;
  }
  return <span data-release-notice>Guardrayl {process.env.ANNOUNCED_RELEASE_VERSION} is out!</span>;
}
