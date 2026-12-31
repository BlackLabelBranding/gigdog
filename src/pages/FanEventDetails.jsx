import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet";
import { Link, useParams, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Heart,
  MapPin,
  CalendarPlus,
  Share2,
} from "lucide-react";
import { Bar, Sponsor, useSaved } from "@/components/ShowTools";
import { supabase } from "@/lib/customSupabaseClient";
import { formatEventDate } from "@/utils/dateHelpers";
import ReportInfoModal from "@/components/ReportInfoModal";

function calendar(ev, address) {
  const clean = (s) =>
    s
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n|\r/g, "\\n")
      .replace(/[,;]/g, (c) => "\\" + c);
  const utc = (d) => d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Black Label Entertainment//Shows//EN",
    "BEGIN:VEVENT",
    "UID:" + ev.id + "@blacklabel1.com",
    "DTSTAMP:" + utc(new Date()),
    ev.start_datetime
      ? "DTSTART:" + utc(new Date(ev.start_datetime))
      : "DTSTART;VALUE=DATE:" + ev.day.replaceAll("-", ""),
    "SUMMARY:" + clean(ev.title),
    "LOCATION:" + clean(address),
    "URL:" + location.origin + "/fans/event/" + ev.id,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }),
  );
  a.download = "show.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export default function FanEventDetails() {
  const { id } = useParams(),
    loc = useLocation(),
    nav = useNavigate();
  const [ids, toggle] = useSaved(),
    [ev, setEv] = useState(),
    [report, setReport] = useState(false),
    [message, setMessage] = useState("");
  useEffect(() => {
    let live = true;
    window.scrollTo(0, 0);
    supabase
      .from("gigdog_listings_v1")
      .select("*")
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (live) {
          setEv(data);
          if (error) setMessage("Could not load this show. Please try again.");
        }
      });
    return () => {
      live = false;
    };
  }, [id]);
  const address =
    ev &&
    [ev.venue_name, ev.address, ev.city, ev.state, ev.postal_code]
      .filter(Boolean)
      .join(", ");
  async function share() {
    const url = location.origin + "/fans/event/" + id;
    try {
      if (navigator.share) await navigator.share({ title: ev.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setMessage("Link copied");
      }
    } catch (e) {
      if (e.name !== "AbortError") setMessage(url);
    }
  }
  return (
    <main className="shows">
      <Helmet>
        <title>{ev?.title || "Show details"} | Black Label Entertainment</title>
      </Helmet>
      <div className="wrap">
        <Bar />
        <div className="tools">
          {loc.state?.fromResults ? (
            <button className="textAction" onClick={() => nav(-1)}>
              <ArrowLeft size={16} />
              Back to results
            </button>
          ) : (
            <Link className="textAction" to="/">
              Find more shows
            </Link>
          )}
        </div>
        {!ev ? (
          <p role="status">
            {message ||
              (ev === undefined
                ? "Loading show…"
                : "This show is no longer listed.")}
          </p>
        ) : (
          <>
            <div className="detail">
              <h1>{ev.title}</h1>
              <p className="when">
                {formatEventDate(ev.start_datetime, ev.day, ev)}
              </p>
              <h2>{ev.venue_name}</h2>
              <p>
                {[ev.address, ev.city, ev.state].filter(Boolean).join(", ")}
              </p>
              <a
                className="textAction"
                target="_blank"
                rel="noreferrer"
                href={
                  "https://www.google.com/maps/dir/?api=1&destination=" +
                  encodeURIComponent(address)
                }
              >
                <MapPin size={16} />
                Directions
              </a>
              {ev.description &&
                ev.description.trim().toLowerCase() !==
                  ev.title.trim().toLowerCase() && (
                  <p className="desc">{ev.description}</p>
                )}
              {ev.ticket_url && (
                <a
                  className="primary"
                  href={ev.ticket_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Get tickets <ArrowUpRight size={18} />
                </a>
              )}
              <div className="actions">
                <button
                  aria-pressed={ids.includes(id)}
                  onClick={() => toggle(id)}
                >
                  <Heart size={17} />
                  {ids.includes(id) ? "Saved" : "Save"}
                </button>
                <button onClick={() => calendar(ev, address)}>
                  <CalendarPlus size={17} />
                  {ev.start_datetime ? "Calendar" : "All-day reminder"}
                </button>
                <button onClick={share}>
                  <Share2 size={17} />
                  Share
                </button>
              </div>
              <p role="status">{message}</p>
              {ev.start_datetime && (
                <>
                  <button className="switch" onClick={() => setReport(true)}>
                    Report incorrect info
                  </button>
                  <ReportInfoModal
                    isOpen={report}
                    onClose={() => setReport(false)}
                    eventId={id}
                  />
                </>
              )}
            </div>
            <Sponsor
              slot="detail"
              point={[ev.lat, ev.lng]}
              city={ev.city}
              state={ev.state}
            />
          </>
        )}
      </div>
    </main>
  );
}
