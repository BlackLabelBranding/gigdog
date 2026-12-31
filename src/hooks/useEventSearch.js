import { useEffect, useState } from "react";
import { supabase } from "@/lib/customSupabaseClient";
import { calculateDistance } from "@/utils/haversine";
import { dateKey, read } from "@/components/ShowTools";

export function useEventSearch(
  state,
  city,
  radius,
  point,
  zip,
  gps,
  saved,
  retry,
) {
  const [result, setResult] = useState({ loading: true, events: [] });
  const [lat, lng] = point || [];
  useEffect(() => {
    let live = true;
    let center;
    setResult({ loading: true, events: [] });
    async function fetchShows() {
      const first_day = dateKey(new Date());
      if (saved) {
        const ids = read("savedShows", []);
        const events = [];
        for (let i = 0; i < ids.length; i += 50) {
          const { error, data } = await supabase
            .from("gigdog_listings_v1")
            .select("*")
            .in("id", ids.slice(i, i + 50))
            .gte("day", first_day);
          if (error) throw error;
          events.push(...data);
        }
        return events.sort((a, b) => a.day.localeCompare(b.day));
      }
      let y = lat,
        x = lng;
      if (gps && y == null) throw Error("gps");
      if (y == null) {
        const { data, error } = await supabase.rpc("gigdog_locations_v1", {
          term: zip || city + ", " + state,
        });
        if (error) throw error;
        const match = data.find(
          (p) =>
            p.state === state &&
            p.label.toLowerCase() === (zip || city).toLowerCase(),
        );
        if (match) {
          y = match.lat;
          x = match.lng;
        } else if (zip || !state || !city) throw Error("unknown");
      }
      const rows = new Map();
      for (let offset = 0; live; offset += 500) {
        const { data, error } = await supabase
          .rpc("gigdog_nearby_v1", {
            st: state,
            ct: city,
            y: y ?? null,
            x: x ?? null,
            miles: radius,
            first_day,
          })
          .order("day")
          .order("start_datetime")
          .order("id")
          .range(offset, offset + 499);
        if (error) throw error;
        for (const ev of data) {
          const distance = [ev.lat, ev.lng, y, x].every((v) => v != null)
            ? calculateDistance(y, x, ev.lat, ev.lng)
            : null;
          rows.set(ev.id, { ...ev, distance });
        }
        if (data.length < 500) break;
      }
      center = [y, x];
      return [...rows.values()];
    }
    fetchShows()
      .then((events) => {
        if (live) setResult({ events, center });
      })
      .catch((error) => {
        if (live) setResult({ error, events: [] });
      });
    return () => {
      live = false;
    };
  }, [state, city, radius, lat, lng, zip, gps, saved, retry]);
  return result;
}
