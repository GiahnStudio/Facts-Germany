import React from "react";
import { interpolate, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const INK = "#11151d";

/** GPS-Ortung im Handy.
 *  mode "ortung":  Satelliten senden ihre Uhrzeit (send_at) → Handy misst die Laufzeit, Abstandskreise wachsen (time_at)
 *                  → Uhr im Handy ungenau, Kreise treffen sich nicht, Unschärfe (blur_at)
 *                  → 4. Satellit rechnet den Uhrfehler raus, Kreise treffen sich, Pin fällt (fix_at)
 *  mode "relativ": Satellit kreist um die Erde (orbit_at) → seine Uhr geht schneller, +38 µs/Tag (fast_at)
 *                  → Standort-Pin driftet auf der Karte weg, ~10 km/Tag (drift_at) → Uhr vorab langsamer gestellt, Pin zurück (fix_at)
 *  optional: steps (4 Texte) */
export const GpsScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "ortung" | "relativ" = s.mode === "relativ" ? "relativ" : "ortung";
  const cues = mode === "relativ" ? [s.orbit_at, s.fast_at, s.drift_at, s.fix_at] : [s.send_at, s.time_at, s.blur_at, s.fix_at];
  const fr = [0.08, 0.35, 0.6, 0.8];
  const [tA, tB, tC, tD] = cues.map((c, i) => at(c, fr[i]));
  const steps: string[] = s.steps || (mode === "relativ"
    ? ["Satellit rast um die Erde", "Seine Uhr geht schneller", "Ohne Korrektur: km daneben", "Uhr wird vorher angepasst"]
    : ["Satelliten senden die Uhrzeit", "Handy misst die Laufzeit", "Uhr im Handy ungenau", "Satellit 4 rechnet den Fehler raus"]);
  const times = [tA, tB, tC, tD];
  let cur = -1;
  times.forEach((x, i) => { if (t >= x) cur = i; });

  const SW = 1600, SH = 700;
  const scale = v ? 0.6 : 0.86;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      {s.title && <KineticText text={s.title} at={0} size={v ? 64 : 62} />}
      <div style={{ height: 80 }}>
        {cur >= 0 && <PopIn key={cur} at={times[cur]} sfx={null}><Chip bg={cur === 3 ? C.green : cur === 2 ? C.red : C.yellow} fg={cur === 3 || cur === 2 ? C.white : C.ink} size={40}><span style={{ opacity: 0.6 }}>{cur + 1}/4 · </span>{steps[cur]}</Chip></PopIn>}
      </div>
      <div style={{ width: SW * scale, height: SH * scale, position: "relative" }}>
        <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ transform: `scale(${scale})`, transformOrigin: "top left", overflow: "hidden" }}>
          {mode === "relativ" ? <Relativ t={t} tA={tA} tB={tB} tC={tC} tD={tD} /> : <Ortung t={t} tA={tA} tB={tB} tC={tC} tD={tD} />}
        </svg>
      </div>
      {t >= tA && <Sfx at={tA} name={mode === "relativ" ? "whoosh" : "data"} vol={0.3} />}
      {t >= tB && <Sfx at={tB} name="tick" vol={0.45} />}
      {t >= tC && <Sfx at={tC} name={mode === "relativ" ? "whoosh" : "pop"} vol={0.4} />}
      {t >= tD && <Sfx at={tD} name="ding" vol={0.4} />}
    </div>
  );
};

type TP = { t: number; tA: number; tB: number; tC: number; tD: number };

/** Satellit (Mitte bei x,y) */
const Sat: React.FC<{ x: number; y: number; label: string; on?: boolean; s?: number; color?: string }> = ({ x, y, label, on = true, s = 1, color = C.yellow }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={on ? 1 : 0.35}>
    <rect x={-110} y={-20} width={70} height={40} rx={4} fill={C.blue} stroke={INK} strokeWidth={4} />
    <rect x={40} y={-20} width={70} height={40} rx={4} fill={C.blue} stroke={INK} strokeWidth={4} />
    {[-87, -63, 63, 87].map((xx) => <line key={xx} x1={xx} y1={-20} x2={xx} y2={20} stroke="#cfe3ff" strokeWidth={2} />)}
    <line x1={-40} y1={0} x2={-30} y2={0} stroke={INK} strokeWidth={5} />
    <line x1={30} y1={0} x2={40} y2={0} stroke={INK} strokeWidth={5} />
    <rect x={-30} y={-30} width={60} height={60} rx={10} fill={color} stroke={INK} strokeWidth={4} />
    <text x={0} y={9} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={24} fill={INK}>{label}</text>
  </g>
);

/** Handy (Mitte bei x,y) */
const Phone: React.FC<{ x: number; y: number; glow?: boolean; children?: React.ReactNode }> = ({ x, y, glow, children }) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={-38} y={-66} width={76} height={132} rx={14} fill="#1a1d24" stroke={glow ? C.green : INK} strokeWidth={glow ? 6 : 5} />
    <rect x={-30} y={-54} width={60} height={104} rx={6} fill="#0e1a30" />
    {children}
  </g>
);

/** Kartenpin (Spitze bei x,y) */
const Pin: React.FC<{ x: number; y: number; color?: string; s?: number }> = ({ x, y, color = C.red, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M0 0 C -10 -22 -32 -38 -32 -62 A32 32 0 1 1 32 -62 C 32 -38 10 -22 0 0 Z" fill={color} stroke={INK} strokeWidth={4} />
    <circle cx={0} cy={-62} r={12} fill="#fff" />
  </g>
);

const Ortung: React.FC<TP> = ({ t, tA, tB, tC, tD }) => {
  const P = { x: 800, y: 560 };
  const sats = [
    { x: 230, y: 120, l: "1" },
    { x: 800, y: 70, l: "2" },
    { x: 1370, y: 130, l: "3" },
  ];
  const s4 = { x: 1110, y: 300, l: "4" };
  const dist = (a: { x: number; y: number }) => Math.hypot(a.x - P.x, a.y - P.y);
  // Kreise wachsen ab tB, mit Uhrfehler zu groß (ab tC sichtbar), ab tD exakt
  const grow = interpolate(t, [tB, tB + 1.2], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const err = interpolate(t, [tC - 0.2, tC + 0.6], [0, 70], clamp) * (1 - interpolate(t, [tD + 0.3, tD + 1.3], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }));
  const fixed = t >= tD + 1.3;
  const pinDrop = interpolate(t, [tD + 1.2, tD + 1.7], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const ringCol = (i: number) => [C.yellow, C.accent, C.blue, C.green][i];
  const sending = t >= tA;
  const s4on = t >= tD;
  const s4in = interpolate(t, [tD, tD + 0.6], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });

  const all = [...sats, ...(s4on ? [s4] : [])];

  return (
    <g>
      <defs>
        <clipPath id="gpsclip"><rect x={0} y={0} width={1600} height={700} /></clipPath>
      </defs>
      {/* Erde */}
      <ellipse cx={800} cy={2400} rx={2100} ry={1790} fill="#173a2c" stroke="#25b56f" strokeWidth={6} />
      <g clipPath="url(#gpsclip)">
        {/* Funkwellen nach unten */}
        {sending && all.map((s, i) => [0, 1, 2].map((k) => {
          const D = dist(s);
          const r = ((t - tA) * 260 + k * (D / 3)) % D;
          return <circle key={i + "-" + k} cx={s.x} cy={s.y} r={Math.max(1, r)} fill="none" stroke={ringCol(i)} strokeWidth={4} opacity={0.5 * (1 - r / D) * (t < tB + 1.2 ? 1 : 0.35)} />;
        }))}
        {/* Abstandskreise */}
        {t >= tB && sats.map((s, i) => (
          <circle key={"d" + i} cx={s.x} cy={s.y} r={Math.max(1, (dist(s) + err) * grow)} fill="none" stroke={ringCol(i)} strokeWidth={7} strokeDasharray={fixed ? undefined : "26 14"} />
        ))}
        {s4on && <circle cx={s4.x} cy={s4.y} r={Math.max(1, (dist(s4) + err) * s4in)} fill="none" stroke={ringCol(3)} strokeWidth={7} />}
      </g>
      {/* Satelliten */}
      {sats.map((s, i) => <Sat key={i} x={s.x} y={s.y} label={s.l} on={sending} />)}
      {s4on && <Sat x={s4.x} y={s4.y} label={s4.l} s={s4in} color={C.green} />}

      {/* Unschärfe durch Uhrfehler */}
      {t >= tC && !fixed && (
        <g opacity={interpolate(t, [tC, tC + 0.4], [0, 1], clamp) * (1 - interpolate(t, [tD + 0.6, tD + 1.3], [0, 1], clamp))}>
          <circle cx={P.x} cy={P.y} r={120} fill={C.red} opacity={0.22} />
          <circle cx={P.x} cy={P.y} r={120} fill="none" stroke={C.red} strokeWidth={5} strokeDasharray="12 10" />
          <rect x={P.x + 140} y={P.y - 120} width={400} height={96} rx={16} fill="#0e1a30" stroke={C.red} strokeWidth={4} />
          <text x={P.x + 340} y={P.y - 80} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill={C.red}>Handy-Uhr ungenau</text>
          <text x={P.x + 340} y={P.y - 42} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={26} fill={C.white}>Kreise treffen sich nicht</text>
        </g>
      )}

      {/* Handy */}
      <Phone x={P.x} y={P.y} glow={fixed}>
        {t >= tB && !fixed && <text x={0} y={8} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={20} fill={C.yellow}>{(Math.min(1, grow) * 0.07).toFixed(2).replace(".", ",")} s</text>}
        {fixed && <circle cx={0} cy={0} r={12 + 4 * Math.sin(t * 6)} fill={C.blue} stroke="#fff" strokeWidth={4} />}
      </Phone>
      {t >= tB && !fixed && t < tC && (
        <g>
          <rect x={P.x - 520} y={P.y - 100} width={400} height={96} rx={16} fill="#0e1a30" stroke={C.yellow} strokeWidth={4} />
          <text x={P.x - 320} y={P.y - 60} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill={C.yellow}>Laufzeit = Abstand</text>
          <text x={P.x - 320} y={P.y - 22} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={26} fill={C.white}>300.000 km pro Sekunde</text>
        </g>
      )}
      {fixed && <>
        <Pin x={P.x} y={P.y - 80} color={C.green} s={pinDrop} />
        <rect x={P.x + 70} y={P.y - 150} width={340} height={70} rx={16} fill={C.green} stroke={INK} strokeWidth={4} opacity={pinDrop} />
        <text x={P.x + 240} y={P.y - 104} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={32} fill={C.white} opacity={pinDrop}>Hier bist du!</text>
      </>}
    </g>
  );
};

/** Analoge Uhr mit Digitalanzeige */
const Clock: React.FC<{ x: number; y: number; title: string; sub: string; t: number; ahead: number; hot?: boolean; color?: string }> = ({ x, y, title, sub, t, ahead, hot, color = C.white }) => {
  const a = t * 90;
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-280} y={0} width={560} height={300} rx={24} fill="#0e1a30" stroke={hot ? C.yellow : "#3b4a6b"} strokeWidth={5} />
      <text x={-250} y={52} fontFamily={FONT} fontWeight={900} fontSize={30} fill={C.muted}>{title}</text>
      <circle cx={-140} cy={170} r={95} fill={C.card} stroke={INK} strokeWidth={6} />
      {Array.from({ length: 12 }).map((_, i) => {
        const r = (i * 30 * Math.PI) / 180;
        return <line key={i} x1={-140 + Math.sin(r) * 78} y1={170 - Math.cos(r) * 78} x2={-140 + Math.sin(r) * 88} y2={170 - Math.cos(r) * 88} stroke={INK} strokeWidth={4} />;
      })}
      <line x1={-140} y1={170} x2={-140 + Math.sin((a * Math.PI) / 180) * 72} y2={170 - Math.cos((a * Math.PI) / 180) * 72} stroke={C.red} strokeWidth={5} strokeLinecap="round" />
      <line x1={-140} y1={170} x2={-140 + Math.sin((a / 12 * Math.PI) / 180) * 52} y2={170 - Math.cos((a / 12 * Math.PI) / 180) * 52} stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <circle cx={-140} cy={170} r={8} fill={INK} />
      <text x={130} y={160} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={64} fill={color}>{ahead > 0.05 ? `+${Math.round(ahead)} µs` : "± 0 µs"}</text>
      <text x={130} y={214} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.muted}>{sub}</text>
    </g>
  );
};

const Relativ: React.FC<TP> = ({ t, tA, tB, tC, tD }) => {
  const ahead = interpolate(t, [tB, tB + 2.2], [0, 38], { ...clamp, easing: Easing.out(Easing.cubic) }) * (t >= tD + 0.4 ? 0 : 1);
  const drift = interpolate(t, [tC, tC + 2.2], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const back = interpolate(t, [tD + 0.2, tD + 1.0], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.4)) });
  const pinOff = drift * (1 - back) * 560;
  const corrected = t >= tD + 0.2;
  const orbitA = t >= tA ? (t - tA) * 1.4 : 0;

  // Karte unten
  const map = { x: 60, y: 360, w: 1480, h: 320 };
  const youX = 360, youY = map.y + 230;

  return (
    <g>
      <defs><clipPath id="gpsmap"><rect x={map.x} y={map.y} width={map.w} height={map.h} rx={24} /></clipPath></defs>
      {/* Erde + Umlaufbahn (klein, Mitte oben) */}
      <g transform="translate(800,170)" opacity={t >= tA ? 1 : 0.5}>
        <circle cx={0} cy={0} r={130} fill="none" stroke="#3b4a6b" strokeWidth={4} strokeDasharray="10 10" />
        <circle cx={0} cy={0} r={70} fill={C.blue} stroke={INK} strokeWidth={5} />
        <path d="M-40 -30 Q-10 -50 10 -30 Q30 -10 10 10 Q-20 20 -30 0 Z M20 25 Q40 20 45 40 Q25 55 15 40 Z" fill={C.green} />
        <g transform={`translate(${Math.cos(orbitA - 1.2) * 130},${Math.sin(orbitA - 1.2) * 130})`}><Sat x={0} y={0} label="" s={0.45} /></g>
      </g>
      <Clock x={330} y={20} title="UHR IM SATELLIT" sub={corrected ? "vorab angepasst" : "pro Tag"} t={t >= tA ? t * (t >= tB && !corrected ? 1.3 : 1) : 0} ahead={ahead} hot={t >= tB && !corrected} color={corrected ? C.green : C.yellow} />
      <Clock x={1270} y={20} title="UHR AUF DER ERDE" sub="Referenz" t={t >= tA ? t : 0} ahead={0} />

      {/* Karte */}
      <rect x={map.x} y={map.y} width={map.w} height={map.h} rx={24} fill="#e9e4d6" stroke={INK} strokeWidth={5} />
      <g clipPath="url(#gpsmap)">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <line key={"v" + i} x1={map.x + 120 + i * 220} y1={map.y} x2={map.x + 80 + i * 220} y2={map.y + map.h} stroke="#fff" strokeWidth={22} />)}
        <line x1={map.x} y1={map.y + 150} x2={map.x + map.w} y2={map.y + 170} stroke="#fff" strokeWidth={26} />
        <line x1={map.x} y1={map.y + 150} x2={map.x + map.w} y2={map.y + 170} stroke={C.yellow} strokeWidth={6} strokeDasharray="30 20" />
        <rect x={map.x + 900} y={map.y + 200} width={260} height={100} rx={12} fill="#b9d9a8" />
      </g>
      {/* Echte Position */}
      <circle cx={youX} cy={youY} r={20} fill={C.blue} stroke="#fff" strokeWidth={5} />
      <text x={youX} y={youY + 58} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={26} fill={INK}>Du bist hier</text>
      {/* GPS-Pin */}
      <Pin x={youX + pinOff} y={youY - 18} color={corrected ? C.green : t >= tC ? C.red : C.green} />
      {t >= tC && pinOff > 40 && (
        <g>
          <line x1={youX + 30} y1={youY - 130} x2={youX + pinOff - 30} y2={youY - 130} stroke={C.red} strokeWidth={6} />
          <path d={`M${youX + pinOff - 30} ${youY - 142} L${youX + pinOff - 8} ${youY - 130} L${youX + pinOff - 30} ${youY - 118} Z`} fill={C.red} />
          <rect x={youX + pinOff / 2 - 210} y={youY - 210} width={420} height={60} rx={14} fill={C.red} />
          <text x={youX + pinOff / 2} y={youY - 169} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill={C.white}>ca. 10 km pro Tag daneben</text>
        </g>
      )}
      {corrected && (
        <g opacity={back}>
          <rect x={youX + 70} y={youY - 200} width={360} height={64} rx={14} fill={C.green} stroke={INK} strokeWidth={4} />
          <text x={youX + 250} y={youY - 157} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={32} fill={C.white}>✓ korrigiert</text>
        </g>
      )}
    </g>
  );
};
