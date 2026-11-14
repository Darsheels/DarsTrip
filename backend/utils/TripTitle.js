// "Austin, Texas, United States" -> "Austin"
//
// The frontend has its own copy of this logic in src/utils/format.js. The two
// are kept apart so the backend never imports from src/, and
// test/tripTitle.test.js fails if they ever disagree.
export const cityName = (label) => (label ?? "").split(",")[0].trim();

export function buildTitle({ start, end }) {
  const startCity = cityName(start.label) || "Your start";
  const endCity = end ? cityName(end.label) : "";
  return endCity ? `${startCity} to ${endCity}` : `${startCity} round trip`;
}
