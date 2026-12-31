import { supabase } from "@/lib/customSupabaseClient";
import { calculateDistance } from "@/utils/haversine";
import { chooseAd } from "./adSelection.mjs";
import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Mic2, Shirt, Megaphone, Plus } from "lucide-react";
import "@/shows.css";

export function Bar() {
  return (
    <header className="sbar">
      <Link to="/" className="brand">
        <img alt="" src="/sound.svg" width="30" height="30" />
        by Black Label Entertainment
      </Link>
      <Link to="/fans/submit" className="submit">
        <Plus size={15} />
        Submit a show
      </Link>
    </header>
  );
}

export const miles = [5, 10, 25, 50, 75, 100, 150, 200];
export const dates = {
  all: "Any date",
  today: "Today",
  tomorrow: "Tomorrow",
  weekend: "Weekend",
};
export function dateKey(d) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function range(when) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  const day = (offset) =>
    dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 12));
  const w = d.getDay() || 7;
  if (when === "weekend") return [day(Math.max(0, 5 - w)), day(7 - w)];
  const delta = when === "tomorrow" ? 1 : 0;
  return when === "all" ? ["", ""] : [day(delta), day(delta)];
}
export function Picks({ items, value, onChange, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {Object.entries(items).map(([key, title]) => (
        <button
          key={key}
          type="button"
          aria-pressed={String(value) === key}
          onClick={() => onChange(key)}
        >
          {title}
        </button>
      ))}
    </div>
  );
}
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const house = {
  print: {
    name: "Print Art & More",
    title: "Custom merch for your next show",
    url: "https://printartandmore.com/",
    icon: Shirt,
  },
  booking: {
    name: "Black Label Entertainment",
    title: "Book live music for your event",
    url: "mailto:info@blacklabel1.com?subject=Live%20music%20booking",
    icon: Mic2,
  },
  agency: {
    name: "Black Label Branding",
    title: "Promote your next event",
    url: "https://www.blacklabel1.com/",
    icon: Megaphone,
  },
};
// All placements share a single request and refresh on focus or after a minute.
let live = null,
  pending = false,
  last = 0,
  timer;
const subscribers = new Set();
const offset = Math.floor(Math.random() * 100000);
async function refresh() {
  if (pending || document.hidden || Date.now() - last < 15000) return;
  pending = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const { data, error } = await supabase
      .rpc("gigdog_live_ads")
      .abortSignal(controller.signal);
    live = error ? null : data;
  } catch {
    live = null;
  } finally {
    last = Date.now();
    pending = false;
    clearTimeout(timeout);
    subscribers.forEach((fn) => fn());
  }
}
function subscribe(notify) {
  subscribers.add(notify);
  if (subscribers.size === 1) {
    refresh();
    timer = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
  }
  return () => {
    subscribers.delete(notify);
    if (!subscribers.size) {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    }
  };
}
const snapshot = () => live;
function signal(ad, token, clicked) {
  if (!ad.id || !token) return;
  supabase
    .rpc("gigdog_ad_signal", {
      campaign: ad.id,
      view_key: token,
      clicked_link: clicked,
      version_no: ad.revision,
    })
    .then(
      () => {},
      () => {},
    );
}
function Placement({ ad }) {
  const anchor = React.useRef(null);
  const [token] = React.useState(() => globalThis.crypto?.randomUUID?.());
  const [broken, hide] = React.useState(false);
  React.useEffect(() => {
    if (!ad.id || !token || !window.IntersectionObserver) return;
    let visible = false,
      sent = false,
      timeout;
    function update() {
      clearTimeout(timeout);
      if (!sent && visible && !document.hidden)
        timeout = setTimeout(() => {
          sent = true;
          signal(ad, token, false);
        }, 1000);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.5;
        update();
      },
      { threshold: 0.5 },
    );
    observer.observe(anchor.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timeout);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [ad.id, ad.revision, token]);
  const Icon =
    ad.icon ||
    (ad.name === "Print Art & More"
      ? Shirt
      : ad.name === "Black Label Entertainment"
        ? Mic2
        : Megaphone);
  const url = ad.click_url || ad.url;
  if (!/^(https:\/\/|mailto:)/i.test(url)) return null;
  return (
    <aside
      className="sponsor"
      data-theme={
        Icon === Shirt ? "print" : Icon === Mic2 ? "stage" :
        ad.name === house.agency.name ? "agency" : "partner"
      }
      aria-label="Sponsored"
      ref={anchor}
    >
      <a
        href={url}
        onClick={() => signal(ad, token, true)}
        target={url.startsWith("https:") ? "_blank" : undefined}
        rel="sponsored noopener noreferrer"
      >
        {ad.image_path && !broken ? (
          <img
            src={
              supabase.storage.from("gigdog-ads").getPublicUrl(ad.image_path)
                .data.publicUrl
            }
            width="42"
            height="42"
            loading="lazy"
            onError={() => hide(true)}
            alt=""
            style={{ objectFit: "contain", height: 42, flexShrink: 0 }}
          />
        ) : (
          <Icon size={23} />
        )}
        <span style={{ overflowWrap: "anywhere" }}>
          <small>Sponsored · {ad.name}</small>
          <strong>{ad.headline || ad.title}</strong>
        </span>
        <ArrowUpRight size={18} />
      </a>
    </aside>
  );
}
export function Sponsor({ slot, index = 0, city, state, point }) {
  const ads = React.useSyncExternalStore(subscribe, snapshot);
  const ad =
    ads === null
      ? slot === "home"
        ? house.print
        : slot === "detail"
          ? house.booking
          : [house.agency, house.print, house.booking][index % 3]
      : chooseAd(
          ads,
          slot,
          city,
          state,
          point,
          index,
          offset,
          calculateDistance,
        );
  return ad ? (
    <Placement key={(ad.id || ad.name) + "-" + ad.revision} ad={ad} />
  ) : null;
}

export function useSaved() {
  const [ids, setIds] = React.useState(() => read("savedShows", []));
  function toggle(id) {
    const next = ids.includes(id) ? ids.filter((v) => v !== id) : [...ids, id];
    if (save("savedShows", next)) setIds(next);
    else window.alert("Enable browser storage to save shows on this device.");
  }
  return [ids, toggle];
}
