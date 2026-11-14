// Checks every Mapbox category id used in utils/TripMapping.js against
// Mapbox's live category list, and exits non-zero if any are unknown.
//
//   npm run maps:check-categories
//
// An unknown id doesn't crash anything: that search just fails (it is logged
// and reported in the places response as `failedSearches`) and users see fewer
// stops. This script is how to catch it before they do.
import "./env.js";
import {
  interestToCategory,
  routeTypeToCategory,
} from "./utils/TripMapping.js";

const LIST_URL = "https://api.mapbox.com/search/searchbox/v1/list/category";

const token = process.env.MAPBOX_ACCESS_TOKEN?.trim();
if (!token) {
  console.error("MAPBOX_ACCESS_TOKEN is not set");
  process.exit(1);
}

try {
  const response = await fetch(`${LIST_URL}?${new URLSearchParams({ access_token: token })}`);
  if (!response.ok) {
    throw new Error(`${response.status} - ${await response.text()}`);
  }

  const data = await response.json();
  const items = data.listItems ?? data.categories ?? [];
  const known = new Set(items.map((item) => item.canonical_id));

  if (known.size === 0) {
    throw new Error("Unexpected response shape: no categories found");
  }

  const used = [
    ...Object.entries(routeTypeToCategory).map(([label, id]) => ({ kind: "route type", label, id })),
    ...Object.entries(interestToCategory).map(([label, id]) => ({ kind: "interest", label, id })),
  ];

  let missing = 0;
  for (const { kind, label, id } of used) {
    const ok = known.has(id);
    if (!ok) missing += 1;
    console.log(`${ok ? "ok     " : "MISSING"}  ${id}  (${kind}: ${label})`);
  }

  if (missing > 0) {
    console.error(`\n${missing} category id(s) are not in Mapbox's list (${known.size} categories checked).`);
    process.exitCode = 1;
  }
} catch (err) {
  console.error("Category check failed:", err.message);
  process.exitCode = 1;
}
