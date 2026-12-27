import type { CSSProperties, ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { cx } from "@/lib/cx";
import { WORLD_PATH } from "@/lib/geo/worldPath";
import { PhotoArt } from "./PhotoArt";
import type { FeatureId } from "./features";
import styles from "./FeatureArt.module.css";

/** One sheet of a layered illustration: x / y in px, z is how far it floats. */
function Layer({ x, y, z, w, turn = 0, className, children }: { x: number; y: number; z: number; w: number; turn?: number; className?: string; children?: ReactNode }) {
  const style: CSSProperties = { left: x, top: y, width: w, transform: `translateZ(${z}px) rotate(${turn}deg)` };
  return (
    <div className={cx(styles.layer, className)} style={style}>
      {children}
    </div>
  );
}

function Row({ icon, title, note }: { icon: IconName; title: string; note: string }) {
  return (
    <div className={styles.row}>
      <span className={styles.rowIcon}>
        <Icon name={icon} size={18} />
      </span>
      <span>
        <strong>{title}</strong>
        <small>{note}</small>
      </span>
    </div>
  );
}

/** Decorative sample visuals for the feature slides (hidden from screen readers). */
export function FeatureArt({ id }: { id: FeatureId }) {
  switch (id) {
    case "plan":
      return (
        <>
          <Layer x={50} y={0} z={0} w={240} className={styles.photo}>
            <PhotoArt art="temple" />
          </Layer>
          <Layer x={-20} y={40} z={70} w={250}>
            <Row icon="calendar" title="Cherry blossom" note="Late March to early April" />
          </Layer>
          <Layer x={150} y={150} z={110} w={220}>
            <Row icon="user" title="3 friends" note="have been to Japan" />
          </Layer>
          <Layer x={0} y={250} z={150} w={265}>
            <Row icon="map-pin" title="Tokyo → Kyoto → Osaka" note="A first route to shape" />
          </Layer>
        </>
      );
    case "bookings":
      return (
        <>
          <Layer x={30} y={-35} z={0} w={300} turn={-2}>
            <Row icon="share" title="MEL → HND" note="29 Mar · Flight" />
          </Layer>
          <Layer x={50} y={62} z={35} w={300} turn={1.5}>
            <Row icon="home" title="Shinjuku hotel" note="29 Mar · 5 nights" />
          </Layer>
          <Layer x={10} y={158} z={70} w={300} turn={-1.5}>
            <Row icon="map-pin" title="Train to Kyoto" note="3 Apr · Seats 4A to 4C" />
          </Layer>
          <Layer x={45} y={254} z={105} w={300} turn={1}>
            <Row icon="calendar" title="Tea ceremony" note="5 Apr · 3 guests" />
          </Layer>
        </>
      );
    case "ready":
      return (
        <>
          <Layer x={20} y={10} z={0} w={210} turn={-7} className={styles.passport}>
            <svg width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="48" cy="48" r="40" />
              <ellipse cx="48" cy="48" rx="18" ry="40" />
              <path d="M8 48h80M14 28h68M14 68h68" />
            </svg>
            <span>Passport</span>
          </Layer>
          <Layer x={170} y={30} z={80} w={150} turn={11} className={styles.stamp}>
            Visa
            <small>Apply by 22 May</small>
          </Layer>
          <Layer x={90} y={175} z={130} w={250}>
            <Row icon="check" title="Passport is valid" note="Covers your whole trip" />
            <Row icon="bell" title="Travel clinic" note="Book 6 to 8 weeks before" />
          </Layer>
        </>
      );
    case "friends":
      return (
        <>
          <Layer x={-40} y={60} z={0} w={420} className={styles.map}>
            <svg viewBox="0 0 1000 420">
              <path d={WORLD_PATH} />
            </svg>
          </Layer>
          {(
            [
              ["SL", 133, 100, 60, "var(--tone-mint)"],
              ["HW", 310, 105, 95, "var(--tone-sand)"],
              ["ML", 275, 195, 50, "var(--tone-peach)"],
              ["RS", 45, 95, 80, "var(--tone-sky)"],
            ] as const
          ).map(([name, x, y, z, tone]) => (
            <Layer key={name} x={x} y={y} z={z} w={52} className={styles.pin}>
              <span style={{ background: tone }}>{name}</span>
            </Layer>
          ))}
          <Layer x={50} y={255} z={130} w={265}>
            <Row icon="message" title="Hannah lives in Kyoto" note="You’re there 4 to 9 April" />
          </Layer>
        </>
      );
    case "costs":
      return (
        <>
          <Layer x={20} y={20} z={0} w={300} className={styles.total}>
            <small>Trip total</small>
            A$2,580
            <span className={styles.bars}>
              <i style={{ flex: 58, background: "var(--color-primary)" }} />
              <i style={{ flex: 35, background: "var(--color-accent-bright)" }} />
              <i style={{ flex: 7, background: "var(--tone-sand)" }} />
            </span>
          </Layer>
          <Layer x={-10} y={185} z={80} w={210}>
            <Row icon="wallet" title="A$860 each" note="Split 3 ways" />
          </Layer>
          <Layer x={140} y={260} z={130} w={200}>
            <Row icon="check" title="All settled" note="Nobody owes a thing" />
          </Layer>
        </>
      );
    case "story":
      return (
        <>
          <Layer x={0} y={20} z={0} w={170} turn={-9} className={styles.photo}>
            <PhotoArt art="peaks" />
          </Layer>
          <Layer x={165} y={0} z={50} w={170} turn={7} className={styles.photo}>
            <PhotoArt art="island" />
          </Layer>
          <Layer x={80} y={90} z={110} w={180} turn={-2} className={styles.photo}>
            <PhotoArt art="dunes" />
            <span className={styles.play}>
              <Icon name="play" size={26} />
            </span>
          </Layer>
        </>
      );
  }
}
