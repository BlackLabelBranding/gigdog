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
// Paid creative can target a slot and market. The first eligible campaign
// replaces the house creative. No GPS coordinates or tracking pixels.
const campaigns = [];
export function Sponsor({ slot, index = 0, city, state }) {
  const today = dateKey(new Date());
  const ad =
    campaigns.find(
      (a) =>
        a.slot === slot &&
        (!a.city || a.city === city) &&
        (!a.state || a.state === state) &&
        a.start <= today &&
        a.end >= today &&
        a.url.startsWith("https://"),
    ) ||
    (slot === "home"
      ? house.print
      : slot === "detail"
        ? house.booking
        : [house.agency, house.print, house.booking][index % 3]);
  const Icon = ad.icon || Megaphone;
  return (
    <aside className="sponsor" aria-label="Sponsored">
      <a
        href={ad.url}
        target={ad.url.startsWith("https:") ? "_blank" : undefined}
        rel="sponsored noopener noreferrer"
      >
        <Icon size={23} />
        <span>
          <small>Sponsored · {ad.name}</small>
          <strong>{ad.title}</strong>
        </span>
        <ArrowUpRight size={18} />
      </a>
    </aside>
  );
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
