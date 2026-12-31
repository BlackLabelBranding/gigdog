import React, { useState, useEffect, useRef } from "react";
import { Helmet } from "react-helmet";
import { useNavigate, Link } from "react-router-dom";
import {
  LocateFixed,
  MapPin,
  ChevronDown,
  ArrowRight,
  X,
  Heart,
} from "lucide-react";
import { Bar, Sponsor, Picks, dates, save, read } from "@/components/ShowTools";
import { US_STATES } from "@/config/states";
import { supabase } from "@/lib/customSupabaseClient";

const nameOf = (p) => (p.state ? p.label + ", " + p.state : p.label);
async function lookup(term) {
  const { data, error } = await supabase.rpc("gigdog_locations_v1", { term });
  if (error) throw error;
  return data;
}
export default function FanEventHome() {
  const navigate = useNavigate();
  const [last] = useState(() => read("lastSearch", {}));
  const [place, setPlace] = useState(last.place || null);
  const [input, setInput] = useState(place ? nameOf(place) : "");
  const [list, setList] = useState([]),
    [active, setActive] = useState(-1);
  const [browse, setBrowse] = useState(false),
    [region, setRegion] = useState(place?.state || "");
  const [cities, setCities] = useState([]),
    [busy, setBusy] = useState("");
  const [radius, setRadius] = useState(last.radius || "25"),
    [when, setWhen] = useState("all");
  const [error, setError] = useState(""),
    field = useRef(null);
  const [saved] = useState(() => read("savedShows", []));
  useEffect(() => {
    if (place || browse || input.trim().length < 2) return;
    let live = true;
    const timer = setTimeout(
      () =>
        lookup(input.trim())
          .then((rows) => {
            if (live) setList(rows);
          })
          .catch(() => {
            if (live)
              setError(
                "Search unavailable. Try the dropdowns or your location.",
              );
          }),
      200,
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [input, place, browse]);
  useEffect(() => {
    if (!region || !browse) return;
    let live = true;
    setCities([]);
    supabase
      .from("gigdog_cities_v1")
      .select("city_name")
      .eq("state", region)
      .order("city_name")
      .then(({ data, error }) => {
        if (!live) return;
        if (error) setError("Could not load cities. Try a ZIP code.");
        else setCities(data.map((c) => c.city_name));
      });
    return () => {
      live = false;
    };
  }, [region, browse]);
  function choose(p) {
    setPlace(p);
    setInput(p ? nameOf(p) : "");
    setRegion(p?.state || "");
    setList([]);
    setActive(-1);
    setError("");
  }
  function go(p) {
    const q = new URLSearchParams({ radius, when });
    if (p.gps) q.set("near", "me");
    else {
      if (p.state) {
        q.set("state", p.state);
        q.set("city", p.label);
      } else q.set("zip", p.label);
      save("lastSearch", { place: p, radius });
    }
    navigate("/fans/results?" + q, {
      state: { point: p.lat != null ? [p.lat, p.lng] : null },
    });
  }
  function gps() {
    if (!navigator.geolocation)
      return setError("Location is unavailable. Enter a city or ZIP instead.");
    setError("");
    setBusy("gps");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBusy("");
        choose({
          gps: true,
          label: "My location",
          lat: +coords.latitude.toFixed(2),
          lng: +coords.longitude.toFixed(2),
        });
        setBrowse(false);
      },
      () => {
        setBusy("");
        setError(
          "Location unavailable. Enter a city or ZIP, or allow location access and retry.",
        );
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (place) return go(place);
    if (browse || input.trim().length < 2)
      return setError(
        "Choose a city, use your location or enter a five-digit ZIP.",
      );
    if (list[active]) return go(list[active]);
    setBusy("lookup");
    try {
      const rows = await lookup(input.trim());
      const exact = rows.filter(
        (p) =>
          p.label.toLowerCase() === input.trim().toLowerCase() ||
          nameOf(p).toLowerCase() === input.trim().toLowerCase(),
      );
      if (exact.length === 1) return go(exact[0]);
      if (rows.length === 1) return go(rows[0]);
      setList(rows);
      setError(
        rows.length
          ? "Select a city below."
          : "No match. Try a nearby city or five-digit ZIP.",
      );
      field.current?.focus();
    } catch {
      setError("Could not search. Try the dropdowns.");
    } finally {
      setBusy("");
    }
  }
  return (
    <main className="shows">
      <Helmet>
        <title>Find live music near you | Black Label Entertainment</title>
      </Helmet>
      <div className="wrap">
        <Bar />
        <div className="hero">
          <h1>
            Find live music
            <br />
            <em>near you.</em>
          </h1>
        </div>
        <form className="finder" onSubmit={submit}>
          <div className="line">
            <label htmlFor={browse ? "state" : "cityzip"}>Location</label>
            <button
              type="button"
              className="textAction"
              onClick={gps}
              disabled={!!busy}
            >
              <LocateFixed size={16} />
              {busy === "gps" ? "Locating…" : "Use my location"}
            </button>
          </div>
          {!browse ? (
            <div
              className="lookup"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setList([]);
              }}
            >
              <MapPin size={19} />
              <input
                ref={field}
                id="cityzip"
                placeholder="City or ZIP code"
                role="combobox"
                aria-autocomplete="list"
                aria-controls="suggestions"
                aria-expanded={!!list.length}
                aria-activedescendant={
                  list[active] ? "loc" + active : undefined
                }
                autoComplete="off"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setPlace(null);
                  setActive(-1);
                  setList([]);
                  setError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setList([]);
                  if (list.length && ["ArrowDown", "ArrowUp"].includes(e.key)) {
                    e.preventDefault();
                    setActive(
                      (active +
                        (e.key === "ArrowDown" ? 1 : -1) +
                        list.length) %
                        list.length,
                    );
                  }
                  if (list[active] && e.key === "Enter") {
                    e.preventDefault();
                    choose(list[active]);
                  }
                }}
              />
              {input && (
                <button
                  type="button"
                  aria-label="Clear location"
                  onClick={() => {
                    choose(null);
                    save("lastSearch", {});
                    field.current.focus();
                  }}
                >
                  <X size={18} />
                </button>
              )}
              <div id="suggestions" role="listbox" hidden={!list.length}>
                {list.map((p, i) => (
                  <button
                    key={nameOf(p)}
                    id={"loc" + i}
                    role="option"
                    type="button"
                    aria-selected={active === i}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(p)}
                  >
                    {nameOf(p)}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="browse">
              <select
                id="state"
                aria-label="State"
                value={region}
                onChange={(e) => {
                  choose(null);
                  setRegion(e.target.value);
                }}
              >
                <option value="">State</option>
                {US_STATES.map(([s, n]) => (
                  <option key={s} value={s}>
                    {n}
                  </option>
                ))}
              </select>
              <select
                aria-label="City"
                disabled={!cities.length || !region}
                value={place?.state === region ? place.label : ""}
                onChange={(e) => {
                  if (e.target.value)
                    choose({ state: region, label: e.target.value });
                }}
              >
                <option disabled value="">
                  City
                </option>
                {cities.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          )}
          <button
            className="switch"
            type="button"
            onClick={() => {
              if (place && !place.state) choose(null);
              setError("");
              setList([]);
              setBrowse(!browse);
            }}
          >
            <ChevronDown size={15} />
            {browse ? "Search by city or ZIP" : "Browse by state and city"}
          </button>
          {error && <p role="alert">{error}</p>}
          <div className="options">
            <div>
              <h2>Distance</h2>
              <Picks
                label="Distance"
                value={radius}
                onChange={setRadius}
                items={{
                  5: "5 mi",
                  10: "10 mi",
                  25: "25 mi",
                  50: "50 mi",
                  100: "100 mi",
                }}
              />
            </div>
            <div>
              <h2>When</h2>
              <Picks
                label="When"
                value={when}
                onChange={setWhen}
                items={dates}
              />
            </div>
          </div>
          <button className="primary" disabled={!!busy}>
            Find shows <ArrowRight size={19} />
          </button>
          {saved.length > 0 && (
            <Link className="savedLink" to="/fans/results?saved=1">
              <Heart size={16} />
              Saved shows
            </Link>
          )}
        </form>
        <Sponsor
          slot="home"
          point={[place?.lat, place?.lng]}
          city={place?.label}
          state={place?.state}
        />
      </div>
    </main>
  );
}
