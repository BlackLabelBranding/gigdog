// Prefer eligible paid offers. Cycle equally ranked inventory within a page.
export function chooseAd(
  ads,
  slot,
  city,
  state,
  point,
  index,
  offset,
  distance,
) {
  const eligible = ads.filter((a) => {
    if (a.placement !== slot) return false;
    if (!a.radius_miles) return true;
    if (point?.length === 2 && point.every(Number.isFinite))
      return (
        distance(point[0], point[1], a.market_lat, a.market_lng) <=
        a.radius_miles
      );
    return (
      !!city &&
      state === a.market_state &&
      city.toLowerCase() === a.market_city?.toLowerCase()
    );
  });
  const best = eligible[0];
  if (!best) return null;
  const tier = eligible.filter(
    (a) => a.is_house === best.is_house && a.priority === best.priority,
  );
  return tier[(offset + index) % tier.length];
}
