import { useEffect, useRef, useState, useMemo, useEffectEvent } from "react";
import {
  invitation,
  allArrived,
  fresh,
  random,
  relay,
  seal,
  unseal,
  onCampus,
  type Invite,
  type Member,
  type Identity,
  type Snapshot,
  type Update,
} from "@/lib/live";
import { nearest, route } from "@/lib/routing";
import type { Campus, Point } from "@/lib/model";
import { Share } from "./Share";

type Session = Invite & { expires: number };
export default function Live({
  data,
  en,
  open,
  hide,
  meeting,
  meet,
  reopen,
  pickMeeting,
  defaultDuration,
  home,
  pins,
}: {
  data: Campus;
  en: boolean;
  open: boolean;
  hide: () => void;
  meeting: string;
  meet: (id: string) => void;
  reopen: () => void;
  pickMeeting: () => void;
  defaultDuration?: number;
  home: string;
  pins: (members: Member[]) => void;
}) {
  const t = (de: string, eng: string) => (en ? eng : de);
  const dialog = useRef<HTMLDialogElement>(null);
  const [viewer] = useState(random);
  const [session, setSession] = useState<Session>();
  const [identity, identify] = useState<Identity>();
  const [pending, retry] = useState<Identity>();
  const [members, show] = useState<Member[]>([]);
  const [viewers, count] = useState(0);
  const [gps, locate] = useState(false);
  const [approvedHome, approveHome] = useState("");
  const sensitive = !!home && meeting === home;
  const [name, rename] = useState("");
  const [place, select] = useState("");
  const [senders, setSenders] = useState(0);
  const [avatar, setAvatar] = useState<Update["avatar"]>("●");
  const [ttl, duration] = useState(defaultDuration ?? 3600);
  const [busy, wait] = useState(false);
  const [issue, warn] = useState("");
  const [network, status] = useState("");
  const [now, tick] = useState(() => Date.now());
  const generation = useRef(0);
  const watchEpoch = useRef(0);
  const places = useMemo(() => data.places.filter((p) => p.node), [data]);
  const label = (id?: string) => {
    const p = places.find((x) => x.id === id);
    return p ? (en ? p.en : p.name) : "—";
  };
  const describe = (e: unknown) =>
    e instanceof Error && e.message === "409"
      ? t("Gruppe voll.", "Group full.")
      : e instanceof Error && e.message === "429"
        ? t(
            "Zu viele Anfragen. Bitte warten.",
            "Rate limit reached. Try later.",
          )
        : t("Verbindung fehlgeschlagen.", "Connection failed.");
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  const current = useMemo(
    () => members.filter((member) => fresh(member, now)),
    [members, now],
  );
  const visible = current.length === members.length ? members : current;
  useEffect(() => {
    pins(visible);
  }, [visible, pins]);
  useEffect(() => () => pins([]), [pins]);
  function clear() {
    generation.current++;
    locate(false);
    identify(undefined);
    retry(undefined);
    setSession(undefined);
    show([]);
    status("");
    count(0);
    setSenders(0);
    approveHome("");
    meet("");
    select("");
    rename("");
    if (invitation(location.hash))
      history.replaceState(null, "", location.pathname + location.search);
  }
  async function enter() {
    wait(true);
    warn("");
    try {
      const link = invitation(location.hash);
      if (link) {
        const snapshot = await relay<Snapshot>({
          action: "read",
          group: link.group,
          viewer,
        });
        await Promise.all(snapshot.items.map((item) => unseal(link, item)));
        setSession({ ...link, expires: snapshot.expires });
      } else {
        const seconds =
          ttl ||
          Math.min(
            86400,
            Math.max(
              1,
              Math.floor(
                (new Date().setHours(24, 0, 0, 0) - Date.now()) / 1000,
              ),
            ),
          );
        const result = await relay<{ group: string; expires: number }>({
          action: "create",
          ttl: seconds,
        });
        setSession({ ...result, key: random() });
      }
    } catch {
      warn(
        t(
          "Einladung ungültig, abgelaufen oder Dienst nicht erreichbar.",
          "Invalid or expired invitation, or service unavailable.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  const expire = useEffectEvent(() => {
    clear();
    warn(t("Gruppe beendet oder abgelaufen.", "Group ended or expired."));
  });
  const offline = useEffectEvent(() =>
    status(t("Keine Verbindung · letzter Stand", "Offline · last known data")),
  );
  const invalid = useEffectEvent(() =>
    status(t("Ungültige Beiträge ausgeblendet.", "Invalid updates hidden.")),
  );
  useEffect(() => {
    if (!session) return;
    let active = true;
    let timer: number;
    const refresh = () => tick(Date.now());
    const clock = window.setInterval(refresh, 1000);
    document.addEventListener("visibilitychange", refresh);
    const deadline = window.setTimeout(
      () => {
        if (active) expire();
      },
      Math.max(0, session.expires - Date.now()),
    );
    async function poll() {
      try {
        const response = await relay<Snapshot>({
          action: "read",
          group: session!.group,
          viewer,
        });
        const entries = await Promise.allSettled(
          response.items.map((item) => unseal(session!, item)),
        );
        if (!active) return;
        count(response.viewers);
        setSenders(response.senders);
        const valid = entries.flatMap((r) =>
          r.status === "fulfilled" ? [r.value] : [],
        );
        if (valid.length !== entries.length) invalid();
        else status("");
        show(valid);
      } catch (e) {
        if (!active) return;
        if (e instanceof Error && e.message === "410") {
          expire();
          return;
        }
        offline();
      }
      if (active) {
        tick(Date.now());
        timer = window.setTimeout(poll, 1500);
      }
    }
    void poll();
    return () => {
      active = false;
      clearInterval(clock);
      document.removeEventListener("visibilitychange", refresh);
      clearTimeout(timer);
      clearTimeout(deadline);
    };
  }, [session, viewer]);
  async function publish(
    owner: Identity,
    update: Pick<Update, "point" | "place" | "accuracy">,
    version: number,
    at = Date.now(),
  ) {
    if (!session) return;
    const epoch = watchEpoch.current;
    const packet = await seal(session, owner.sender, {
      name,
      avatar,
      ...update,
      meeting:
        sensitive && approvedHome !== home ? undefined : meeting || undefined,
      at,
    });
    if (
      version !== generation.current ||
      (update.point && (document.hidden || epoch !== watchEpoch.current))
    )
      return;
    await relay({ action: "send", group: session.group, ...owner, packet });
  }
  const sendPosition = useEffectEvent(
    async (point: Point, accuracy: number, at: number) => {
      if (!gps || !identity) return;
      if (
        !Number.isFinite(accuracy) ||
        accuracy < 0 ||
        accuracy > 25 ||
        !onCampus(point) ||
        !Number.isFinite(at) ||
        at > Date.now() ||
        Date.now() - at > 30000
      ) {
        warn(
          t(
            "Keine aktuelle, genaue Außenposition auf dem Campus.",
            "No recent accurate outdoor campus position.",
          ),
        );
        return;
      }
      const version = generation.current;
      try {
        await publish(identity, { point, accuracy }, version, Math.floor(at));
        if (version === generation.current) warn("");
      } catch (e) {
        if (version === generation.current) warn(describe(e));
      }
    },
  );
  const denied = useEffectEvent(() => {
    locate(false);
    warn(t("Ortung nicht verfügbar.", "Location unavailable."));
  });
  useEffect(() => {
    if (!gps) return;
    const epoch = watchEpoch;
    let last = 0,
      active = true;
    let id: number | undefined;
    function sync() {
      const current = ++epoch.current;
      if (id !== undefined) navigator.geolocation.clearWatch(id);
      id = undefined;
      if (document.hidden || !active) return;
      id = navigator.geolocation.watchPosition(
        ({ coords, timestamp }) => {
          if (
            !active ||
            current !== epoch.current ||
            document.hidden ||
            Date.now() - last < 2000
          )
            return;
          last = Date.now();
          void sendPosition(
            [coords.longitude, coords.latitude],
            coords.accuracy,
            timestamp,
          );
        },
        () => {
          if (active && current === epoch.current && !document.hidden) denied();
        },
        { enableHighAccuracy: true, timeout: 15000 },
      );
    }
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      active = false;
      epoch.current++;
      document.removeEventListener("visibilitychange", sync);
      if (id !== undefined) navigator.geolocation.clearWatch(id);
    };
  }, [gps]);
  async function start(auto: boolean) {
    if (!session || !name.trim() || (!auto && !place)) return;
    if (
      (sensitive || (!auto && home && place === home)) &&
      approvedHome !== home
    )
      return;
    wait(true);
    warn("");
    const version = ++generation.current;
    try {
      const owner =
        identity ??
        (await relay<Identity>({
          action: "join",
          group: session.group,
          viewer,
        }));
      if (version !== generation.current) return;
      identify(owner);
      locate(auto);
      if (!auto) await publish(owner, { place }, version);
    } catch (e) {
      warn(describe(e));
    } finally {
      wait(false);
    }
  }
  async function stop() {
    const owner = identity ?? pending;
    if (!owner || !session) return;
    generation.current++;
    locate(false);
    identify(undefined);
    retry(owner);
    wait(true);
    try {
      await relay({ action: "stop", group: session.group, ...owner });
      clear();
      warn(t("Beitrag gelöscht.", "Update deleted."));
    } catch (e) {
      if (e instanceof Error && e.message === "410") {
        clear();
        warn(t("Gruppe abgelaufen.", "Group expired."));
      } else
        warn(
          t(
            "Lokal gestoppt. Löschung nicht bestätigt. Bitte erneut versuchen.",
            "Stopped locally. Deletion unconfirmed. Retry when connected.",
          ),
        );
    } finally {
      wait(false);
    }
  }
  const options = places.map((p) => (
    <option key={p.id} value={p.id}>
      {label(p.id)}
    </option>
  ));
  const destination = current.find((m) => m.meeting)?.meeting;
  const target = places.find((p) => p.id === destination);
  const goal = target?.node;
  const title = t("Live-Standort", "Live location");
  return (
    <>
      {session && !open && (
        <button className="live-indicator" onClick={reopen}>
          {identity
            ? t("Teilen aktiv", "Sharing")
            : pending
              ? t("Löschung offen", "Deletion pending")
              : title}{" "}
          · {viewers}
        </button>
      )}
      <dialog
        ref={dialog}
        onClose={(e) => {
          if (e.target === e.currentTarget) hide();
        }}
        className="share-sheet live"
        aria-labelledby="live-title"
      >
        <header className="row">
          <h2 id="live-title">{title}</h2>
          <button onClick={() => dialog.current?.close()}>
            {t("Schließen", "Close")}
          </button>
        </header>
        {issue && <p role="status">{issue}</p>}
        {network && <p role="status">{network}</p>}
        <span className="sr-only" role="status">
          {gps
            ? t("Außenortung eingeschaltet.", "Outdoor tracking enabled.")
            : ""}
        </span>
        {!session ? (
          <>
            <p>
              {t(
                "Nur mit deiner Zustimmung. Jeder mit dem Link kann mitlesen und ihn weitergeben. Keine Hintergrundortung. Ende spätestens nach 24 Stunden.",
                "Opt in only. Anyone with the link can read and forward it. No background tracking. Ends within 24 hours.",
              )}
            </p>
            {!invitation(location.hash) && (
              <label>
                {t("Dauer", "Duration")}
                <select
                  value={ttl}
                  onChange={(e) => duration(Number(e.target.value))}
                >
                  <option value={900}>15 min</option>
                  <option value={3600}>1 h</option>
                  <option value={0}>
                    {t("Bis Mitternacht", "Until midnight")}
                  </option>
                  <option value={86400}>24 h</option>
                </select>
              </label>
            )}
            <button className="primary" disabled={busy} onClick={enter}>
              {invitation(location.hash)
                ? t("Nur ansehen", "View only")
                : t("Gruppe erstellen", "Create group")}
            </button>
          </>
        ) : (
          <>
            <strong>
              {viewers} {t("verbunden · bis", "connected · until")}{" "}
              {new Date(session.expires).toLocaleTimeString()}
            </strong>
            {identity || pending ? (
              <button
                className="stop-live"
                onClick={stop}
                disabled={busy && !!pending}
              >
                {pending
                  ? t("Löschung wiederholen", "Retry deletion")
                  : t("Teilen beenden", "Stop sharing")}
              </button>
            ) : (
              <button onClick={clear} disabled={busy}>
                {t("Gruppe verlassen", "Leave group")}
              </button>
            )}
            <Share
              en={en}
              demo={false}
              label={title}
              url={`${location.origin}/app#live=${session.group}.${session.key}`}
            />
            <small>
              {t(
                "Link vertraulich behandeln. Kein Identitätsnachweis. Positionen nur im Vordergrund. Beim Schließen bleiben letzte Angaben bis zum Ablauf erhalten.",
                "Keep link private. Identities are not verified. Foreground only. Closing the tab leaves last updates until expiry.",
              )}
            </small>
            {destination && (
              <strong>
                {t("Treffpunkt", "Meeting point")}: {label(destination)}
              </strong>
            )}
            {!network &&
              target &&
              allArrived(members, senders, target, now) && (
                <strong role="status">
                  {t("Alle da", "Everyone has arrived")}
                </strong>
              )}
            <div className="sr-only" role="status">
              {members
                .map(
                  (m) =>
                    `${m.name}: ${m.place ? label(m.place) : t("Außenposition", "Outside")}${fresh(m, now) ? "" : t(" veraltet", " stale")}`,
                )
                .join("; ")}
            </div>
            {members.map((m) => {
              const age = Math.max(0, Math.floor((now - m.at) / 1000));
              const origin = m.point
                ? nearest(data, m.point)?.id
                : places.find((p) => p.id === m.place)?.node;
              const stale = !fresh(m, now);
              const trip =
                !stale && origin && goal ? route(data, origin, goal) : null;
              return (
                <div key={m.sender}>
                  <strong>
                    {m.avatar} {m.name}
                  </strong>{" "}
                  · {m.point ? t("Außenposition", "Outside") : label(m.place)}
                  <small>
                    {stale ? t("Veraltet · ", "Stale · ") : ""}
                    {m.at > now
                      ? t("Uhrzeit prüfen", "Check clock")
                      : `${age} s`}{" "}
                    ·{" "}
                    {trip
                      ? `${Math.ceil(trip.seconds / 60)} min`
                      : t("Keine Ankunftszeit", "No ETA")}
                  </small>
                </div>
              );
            })}
            {!pending && (
              <>
                <label>
                  {t("Anzeigename", "Display name")}
                  <input
                    maxLength={28}
                    value={name}
                    onChange={(e) => rename(e.target.value)}
                  />
                </label>
                <label>
                  Avatar
                  <select
                    value={avatar}
                    onChange={(e) =>
                      setAvatar(e.target.value as Update["avatar"])
                    }
                  >
                    {["●", "◆", "★", "▲"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <button
                  onClick={() => {
                    approveHome("");
                    pickMeeting();
                  }}
                >
                  {t(
                    "Treffpunkt auf Karte wählen",
                    "Pick meeting point on map",
                  )}
                </button>
                <label>
                  {t("Treffpunkt vorschlagen", "Suggest meeting point")}
                  <select
                    value={meeting}
                    onChange={(e) => {
                      approveHome("");
                      meet(e.target.value);
                    }}
                  >
                    <option value="">—</option>
                    {options}
                  </select>
                </label>
                <label>
                  {t("Manueller Check-in", "Manual check-in")}
                  <select
                    value={place}
                    onChange={(e) => {
                      approveHome("");
                      select(e.target.value);
                    }}
                  >
                    <option value="">—</option>
                    {options}
                  </select>
                </label>
                {(sensitive || (!!home && place === home)) && (
                  <label className="row">
                    <input
                      type="checkbox"
                      checked={approvedHome === home}
                      onChange={(e) =>
                        approveHome(e.target.checked ? home : "")
                      }
                    />
                    {t(
                      "Ich möchte meinen gespeicherten Zuhause-Ort für dieses Treffen teilen.",
                      "Share my saved home location for this meeting.",
                    )}
                  </label>
                )}
                {!name.trim() && (
                  <small>
                    {t(
                      "Zum Teilen einen Anzeigenamen eingeben. Für einen Check-in zusätzlich einen Ort wählen.",
                      "Enter a name to share. For a check-in, also select a place.",
                    )}
                  </small>
                )}
                <button
                  disabled={
                    busy ||
                    !place ||
                    !name.trim() ||
                    ((sensitive || place === home) && approvedHome !== home)
                  }
                  onClick={() => start(false)}
                >
                  {t("Check-in senden", "Send check-in")}
                </button>
                <button
                  disabled={
                    busy ||
                    gps ||
                    !name.trim() ||
                    !navigator.geolocation ||
                    (sensitive && approvedHome !== home)
                  }
                  className="primary"
                  onClick={() => start(true)}
                >
                  {gps
                    ? t("Ortung aktiv", "Tracking active")
                    : t("Außenposition teilen", "Share outdoor position")}
                </button>
              </>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
