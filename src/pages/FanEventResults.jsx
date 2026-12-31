import { venueTime } from "@/utils/dateHelpers";
import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet";
import { ArrowLeft, Heart, ChevronRight, CalendarDays } from "lucide-react";
import { useEventSearch } from "@/hooks/useEventSearch";
import {
  Bar,
  Sponsor,
  Picks,
  dates,
  miles,
  range,
  dateKey,
  useSaved,
} from "@/components/ShowTools";

export default function FanEventResults() {
  const loc = useLocation(),
    nav = useNavigate(),
    q = new URLSearchParams(loc.search);
  const city = q.get("city") || "",
    state = q.get("state") || "",
    zip = q.get("zip") || "",
    gps = q.has("near"),
    saved = q.has("saved");
  const radius = miles.includes(+q.get("radius")) ? +q.get("radius") : 25;
  const when = q.get("when") || "all",
    custom = when === "custom";
  const [start, end] = custom ? [q.get("from"), q.get("to")] : range(when);
  const [ids, toggle] = useSaved(),
    [retry, setRetry] = useState(0);
  const { events, loading, error, center } = useEventSearch(
    state,
    city,
    radius,
    loc.state?.point,
    zip,
    gps,
    saved,
    retry,
  );
  const rows = events.filter(
    (e) =>
      (!saved || ids.includes(e.id)) &&
      (!start || e.day >= start) &&
      (!end || e.day <= end),
  );
  const title = saved
    ? "Saved shows"
    : gps
      ? "Near me"
      : zip
        ? "ZIP " + zip
        : [city, state].filter(Boolean).join(", ");
  const next = miles.find((n) => n > radius);
  function update(values) {
    for (const [k, v] of Object.entries(values)) v ? q.set(k, v) : q.delete(k);
    nav("?" + q, { replace: true, state: loc.state });
  }
  useEffect(() => {
    if (!loading) {
      const position = sessionStorageSafe("scroll" + loc.key);
      window.scrollTo(0, Number(position) || 0);
      sessionStorageSafe("scroll" + loc.key, "0");
    }
  }, [loading, loc.key]);
  return (
    <main className="shows">
      <Helmet>
        <title>{title} | Black Label Entertainment</title>
      </Helmet>
      <div className="wrap">
        <Bar />
        <div className="line tools">
          <Link to="/" className="textAction">
            <ArrowLeft size={16} />
            Change location
          </Link>
          {!saved && ids.length > 0 && (
            <Link to="/fans/results?saved=1" className="textAction">
              <Heart size={15} />
              Saved
            </Link>
          )}
        </div>
        <div className="line">
          <h1>{title}</h1>
          {!saved && (
            <select
              className="radius"
              aria-label="Search radius"
              value={radius}
              onChange={(e) => update({ radius: e.target.value })}
            >
              {miles.map((n) => (
                <option value={n} key={n}>
                  {n} mi
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="dateRow">
          <Picks
            items={dates}
            value={when}
            label="When"
            onChange={(when) => update({ when, from: null, to: null })}
          />
          <button
            aria-label="Custom dates"
            aria-pressed={custom}
            onClick={() => update({ when: custom ? "all" : "custom" })}
          >
            <CalendarDays size={18} />
          </button>
        </div>
        {custom && (
          <div className="browse">
            <label>
              From
              <input
                type="date"
                min={dateKey(new Date())}
                value={start || ""}
                onChange={(e) => update({ from: e.target.value })}
              />
            </label>
            <label>
              To
              <input
                type="date"
                min={start || dateKey(new Date())}
                value={end || ""}
                onChange={(e) => update({ to: e.target.value })}
              />
            </label>
          </div>
        )}
        {loading ? (
          <p className="notice" role="status">
            Finding shows…
          </p>
        ) : error ? (
          <div className="notice" role="alert">
            {error.message === "gps"
              ? "Choose your location again to search nearby."
              : "We couldn’t load shows."}
            <Link className="textAction" to="/">
              New search
            </Link>
            {error.message !== "gps" && (
              <button onClick={() => setRetry(retry + 1)}>Try again</button>
            )}
          </div>
        ) : !rows.length ? (
          <div className="notice">
            <h2>
              {start && end && start > end
                ? "Choose a later end date"
                : saved
                  ? "No saved shows for these dates"
                  : "No shows found"}
            </h2>
            {when !== "all" && (
              <button
                className="textAction"
                onClick={() => update({ when: "all", from: null, to: null })}
              >
                See all dates
              </button>
            )}
            {!saved && next && (
              <button
                className="primary"
                onClick={() => update({ radius: next })}
              >
                Expand to {next} miles
              </button>
            )}
            <Link to="/" className="textAction">
              Try another location
            </Link>
          </div>
        ) : (
          <>
            <p className="summary" role="status">
              {rows.length} {rows.length === 1 ? "show" : "shows"}
              {!saved && " · Approximate distances"}
            </p>
            {rows.map((e, i) => {
              const day = new Date(e.day + "T12:00:00");
              return (
                <React.Fragment key={e.id}>
                  {rows[i - 1]?.day !== e.day && (
                    <h2 className="day">
                      {day.toLocaleDateString("en-US", {
                        weekday: "long",
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </h2>
                  )}
                  <article className="showRow">
                    <Link
                      to={"/fans/event/" + e.id}
                      state={{ fromResults: true }}
                      onClick={() =>
                        sessionStorageSafe(
                          "scroll" + loc.key,
                          String(window.scrollY),
                        )
                      }
                    >
                      <span>
                        <strong>{e.title}</strong>
                        <small>
                          {e.venue_name} · {e.city}, {e.state}
                          {venueTime(e) && " · " + venueTime(e)}
                        </small>
                      </span>
                      {Number.isFinite(e.distance) && (
                        <small>
                          {e.distance < 1
                            ? "Local"
                            : Math.round(e.distance) + " mi"}
                        </small>
                      )}
                      <ChevronRight size={16} />
                    </Link>
                    <button
                      aria-label={
                        (ids.includes(e.id) ? "Unsave " : "Save ") + e.title
                      }
                      aria-pressed={ids.includes(e.id)}
                      onClick={() => toggle(e.id)}
                    >
                      <Heart
                        size={18}
                        fill={ids.includes(e.id) ? "currentColor" : "none"}
                      />
                    </button>
                  </article>
                  {(i + 1) % 10 === 0 && (
                    <Sponsor
                      slot="results"
                      point={center}
                      city={city}
                      state={state}
                      index={Math.floor(i / 10)}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </>
        )}
      </div>
    </main>
  );
}
function sessionStorageSafe(key, value) {
  try {
    return value === undefined
      ? sessionStorage.getItem(key)
      : sessionStorage.setItem(key, value);
  } catch {
    return null;
  }
}
