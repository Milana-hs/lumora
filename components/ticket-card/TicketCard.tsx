import { forwardRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import styles from "./TicketCard.module.css";

interface TicketCardProps {
  title?: string;
  passLabel: string;
  dateLabel: string;
  venueLabel: string;
  code: string;
  qrValue: string;
}

const TicketCard = forwardRef<HTMLDivElement, TicketCardProps>(function TicketCard(
  { title = "LUMORA", passLabel, dateLabel, venueLabel, code, qrValue },
  ref
) {
  return (
    <div ref={ref} className={styles.card}>
      <div className={styles.notes}>♪♪♪♪♪</div>
      <div className={styles.notes}>♪♪♪♪</div>
      <div className={styles.notes}>♪♪♪♪♪</div>
      <div className={styles.header}>
        {title}
        <div className={styles.symbol}>✁</div>
      </div>
      <div className={styles.body}>
        <em>{passLabel}</em>
        <br />
        {dateLabel}
        <br />
        {venueLabel}
      </div>
      <div className={styles.footer}>
        <div className={styles.number}>
          ID <span className={styles.bold}>{code}</span>
        </div>
        <div className={styles.qr}>
          <QRCodeSVG value={qrValue} size={192} level="H" />
        </div>
      </div>
      <div className={`${styles.bg} ${styles.holographic}`} />
      <svg className={styles.filter}>
        <filter id="bump">
          <feTurbulence result="noise" numOctaves={3} baseFrequency="0.7" type="fractalNoise" />
          <feSpecularLighting
            in="noise"
            result="specular"
            lightingColor="#fffffc"
            specularExponent={25}
            specularConstant="0.8"
            surfaceScale="0.15"
          >
            <fePointLight z={210} y={100} x={100} />
          </feSpecularLighting>
          <feComposite result="noise2" operator="in" in="specular" in2="SourceGraphic" />
          <feBlend mode="screen" in2="noise2" in="SourceGraphic" />
        </filter>
      </svg>
    </div>
  );
});

export default TicketCard;
