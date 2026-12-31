// src/hooks/useEventSearch.js
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/customSupabaseClient";
import { calculateDistance } from "@/utils/haversine";

const cityCoordCache = new Map();
const norm = (s = "") => String(s ?? "").trim();
const normUpper = (s = "") => norm(s).toUpperCase();
const normLower = (s = "") => norm(s).toLowerCase();

function cleanCity(input = "") {
  const s = String(input ?? "").trim();
  if (!s) return "";
  const base = s.split(",")[0].trim();
  const noState = base.replace(/\s+[A-Z]{2}$/, "").trim();
  return noState.replace(/\s+/g, " ");
}

async function getCoordsFromCitiesTable(state, city) {
  const st = normUpper(state);
  const ct = cleanCity(city);
  if (!st || !ct) return null;

  const key = `${st}|${normLower(ct)}`;
  const cached = cityCoordCache.get(key);
  if (cached) return cached;

  const { data, error } = await supabase
    .from("cities")
    .select("lat,lng,city_name,state")
    .eq("state", st)
    .ilike("city_name", ct)
    .limit(1);

  if (error) {
    console.error("[useEventSearch] cities lookup error:", error);
    return null;
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (row?.lat == null || row?.lng == null) return null;

  const coords = { lat: row.lat, lng: row.lng };
  cityCoordCache.set(key, coords);
  return coords;
}

export function useEventSearch(state, city, radius, userLat = null, userLng = null) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const st = normUpper(state);
    const ct = cleanCity(city);
    const radNum = Number(radius);
    const radiusMiles = Number.isFinite(radNum) ? radNum : 0;

    if ((!st || !ct) && (userLat == null || userLng == null)) {
      setEvents([]);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchEvents = async () => {
      try {
        setLoading(true);
        setError(null);

        // 1) Determine center point
        let centerLat = userLat;
        let centerLng = userLng;

        if (centerLat == null || centerLng == null) {
          const cityCoords = await getCoordsFromCitiesTable(st, ct);
          if (cityCoords) {
            centerLat = cityCoords.lat;
            centerLng = cityCoords.lng;
          }
        }

        const today = new Date();
        const first_day = new Date(today.getTime() - today.getTimezoneOffset()*60000)
          .toISOString().slice(0,10);
        const rows = new Map();
        const size = 500;
        for (let offset=0; !cancelled; offset+=size) {
          const {data,error} = await supabase.rpc("gigdog_nearby_v1", {
            st, ct, y:centerLat, x:centerLng, miles:radiusMiles, first_day
          }).order("day").order("start_datetime").order("id").range(offset,offset+size-1);
          if(error) throw error;
          for(const ev of data) {
            const distance = [ev.lat,ev.lng,centerLat,centerLng].every(v=>v!=null)
              ? calculateDistance(centerLat,centerLng,ev.lat,ev.lng) : null;
            rows.set(ev.id,{...ev,distance});
          }
          if(data.length<size) break;
        }
        if(!cancelled) setEvents([...rows.values()]);
      } catch (err) {
        console.error("[useEventSearch] Error:", err);
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchEvents();
    return () => {
      cancelled = true;
    };
  }, [state, city, radius, userLat, userLng]);

  return useMemo(() => ({ events, loading, error }), [events, loading, error]);
}
