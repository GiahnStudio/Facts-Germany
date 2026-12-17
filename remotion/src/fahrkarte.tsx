import React from "react";
import { interpolate, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Stützstellen streng steigend machen (Cues können eng beieinander liegen) */
const mono = (xs: number[]) => xs.reduce<number[]>((o, x, i) => { o.push(i ? Math.max(x, o[i - 1] + 0.01) : x); return o; }, []);
const INK = "#11151d";
const PAPER = "#f7f4ed";
const inOut = { ...clamp, easing: Easing.inOut(Easing.cubic) };

type Mode = "automat" | "abbruch" | "entwerter";
type TP = { t: number; T: number[] };

const CFG: Record<Mode, { cues: string[]; fr: number[]; steps: string[]; sfx: string[] }> = {
  automat: { cues: ["coin_at", "check_at", "drum_at", "print_at"], fr: [0.08, 0.3, 0.55, 0.8], steps: ["Münze fällt in den Schacht", "Münzprüfer: echt oder falsch?", "Ab in die Münztrommel", "Drucken, abschneiden, fertig"], sfx: ["coin", "scan", "roll", "swipe"] },
  abbruch: { cues: ["in_at", "abort_at", "back_at", "out_at"], fr: [0.08, 0.4, 0.6, 0.82], steps: ["Münzen rein: Trommel dreht vorwärts", "Du drückst Abbruch", "Trommel dreht rückwärts", "Genau deine Münzen zurück"], sfx: ["coin", "pop", "roll", "cash"] },
  entwerter: { cues: ["insert_at", "sense_at", "stamp_at", "read_at"], fr: [0.08, 0.3, 0.55, 0.78], steps: ["Ticket in den Schlitz", "Lichtsensor merkt: Da steckt was", "Zack: Aufdruck", "Wo und wann gestempelt?"], sfx: ["swipe", "scan", "thud", "ding"] },
};

/** Fahrkartenautomat und Entwerter im Querschnitt (vereinfacht).
 *  mode "automat":   Münze fällt rein (coin_at) → Münzprüfer (check_at) → Münztrommel dreht vorwärts (drum_at) → Ticket wird gedruckt + abgeschnitten (print_at)
 *  mode "abbruch":   drei Münzen in die Trommel (in_at) → Abbruchtaste (abort_at) → Trommel rückwärts (back_at) → dieselben Münzen im Fach (out_at)
 *  mode "entwerter": Ticket in den Schlitz (insert_at) → Lichtsensor (sense_at) → Stempel (stamp_at) → Aufdruck-Code erklärt (read_at)
 *  optional: steps (4 Texte) */
export const FahrkarteScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: Mode = CFG[s.mode as Mode] ? s.mode : "automat";
  const cfg = CFG[mode];
  const T = cfg.cues.map((k, i) => at(s[k], cfg.fr[i]));
  const steps: string[] = s.steps || cfg.steps;
  let cur = -1;
  T.forEach((x, i) => { if (t >= x) cur = i; });
  const good = cur === 3;
  const SW = 1600, SH = 700;
  const scale = v ? 0.6 : 0.86;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      {s.title && <KineticText text={s.title} at={0} size={v ? 64 : 62} />}
      <div style={{ height: 80 }}>
        {cur >= 0 && <PopIn key={cur} at={T[cur]} sfx={null}><Chip bg={good ? C.green : C.yellow} fg={good ? C.white : C.ink} size={40}><span style={{ opacity: 0.6 }}>{cur + 1}/4 · </span>{steps[cur]}</Chip></PopIn>}
      </div>
      <div style={{ width: SW * scale, height: SH * scale, position: "relative" }}>
        <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ transform: `scale(${scale})`, transformOrigin: "top left", overflow: "hidden" }}>
          {mode === "automat" ? <Automat t={t} T={T} /> : mode === "abbruch" ? <Abbruch t={t} T={T} /> : <Entwerter t={t} T={T} />}
        </svg>
      </div>
      {T.map((x, i) => t >= x && <Sfx key={i} at={x} name={cfg.sfx[i]} vol={0.4} />)}
    </div>
  );
};

const Txt: React.FC<{ x: number; y: number; size?: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: number; children: React.ReactNode }> = ({ x, y, size = 28, fill = C.muted, anchor = "middle", weight = 800, children }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={FONT} fontWeight={weight} fontSize={size} fill={fill}>{children}</text>
);

const Coin: React.FC<{ x: number; y: number; r?: number; label?: string; rot?: number }> = ({ x, y, r = 30, label = "1 €", rot = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`}>
    <circle r={r} fill={C.yellow} stroke={INK} strokeWidth={4} />
    <circle r={r * 0.7} fill="#dfe4ec" stroke="#8c94a3" strokeWidth={2} />
    <text y={r * 0.26} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={r * 0.72} fill={INK}>{label}</text>
  </g>
);

/** Münztrommel: n Fächer am Rand, Drehwinkel in Grad, coins = Winkelplätze (Grad, 0 = oben) mit Münze */
const Drum: React.FC<{ x: number; y: number; R: number; n: number; rot: number; coins: { a: number; label?: string }[]; cr: number }> = ({ x, y, R, n, rot, coins, cr }) => (
  <g transform={`translate(${x},${y})`}>
    <circle r={R} fill="#3a4660" stroke={INK} strokeWidth={8} />
    <g transform={`rotate(${rot})`}>
      {Array.from({ length: n }).map((_, i) => {
        const a = ((i * 360) / n - 90) * Math.PI / 180;
        return <circle key={i} cx={Math.cos(a) * (R - cr - 12)} cy={Math.sin(a) * (R - cr - 12)} r={cr + 4} fill="#161d2e" stroke="#5b6a8c" strokeWidth={3} />;
      })}
      {[0, 1, 2].map((k) => <rect key={k} x={-7} y={-R * 0.42} width={14} height={R * 0.42} rx={7} fill="#5b6a8c" transform={`rotate(${k * 120})`} />)}
      {coins.map((c, i) => {
        const a = (c.a - 90) * Math.PI / 180;
        return <Coin key={i} x={Math.cos(a) * (R - cr - 12)} y={Math.sin(a) * (R - cr - 12)} r={cr} label={c.label} rot={-rot} />;
      })}
    </g>
    <circle r={R * 0.14} fill="#8c97ad" stroke={INK} strokeWidth={4} />
  </g>
);

const RotArrow: React.FC<{ x: number; y: number; R: number; back?: boolean; color: string }> = ({ x, y, R, back, color }) => {
  const p = (deg: number) => [x + R * Math.cos((deg * Math.PI) / 180), y + R * Math.sin((deg * Math.PI) / 180)];
  const [x1, y1] = p(back ? 35 : -35), [x2, y2] = p(back ? -35 : 35);
  return (
    <g fill="none" stroke={color} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round">
      <path d={`M ${x1} ${y1} A ${R} ${R} 0 0 ${back ? 0 : 1} ${x2} ${y2}`} />
      <path d={back ? `M ${x2 - 4} ${y2 + 40} L ${x2} ${y2} L ${x2 + 38} ${y2 + 14}` : `M ${x2 - 4} ${y2 - 40} L ${x2} ${y2} L ${x2 + 38} ${y2 - 14}`} />
    </g>
  );
};

// ---------------------------------------------------------------- Automat
const Automat: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const sx = 230; // Münzschacht
  const D = { x: 230, y: 520, R: 135 };
  const slotTop = D.y - D.R + 46;
  // Münze 1: außen → Prüfer (bleibt dort) → Trommel
  const y1 = interpolate(t, mono([tA - 0.5, tA + 0.5, tC, tC + 0.45]), [36, 235, 235, slotTop], inOut);
  const in1 = t >= tC + 0.45;
  // Münzen 2 und 3 folgen
  const step = Math.min(0.9, Math.max(0.35, (tD - tC - 0.9) / 3));
  const s2 = tC + 0.45 + step, s3 = s2 + step;
  const fall = (s0: number) => interpolate(t, [s0 - step * 0.8, s0], [36, slotTop], inOut);
  const rotAt = (x: number) => interpolate(t, [x + 0.02, x + Math.min(0.3, step * 0.5)], [0, 1], inOut);
  const rot = 36 * (rotAt(tC + 0.45) + rotAt(s2) + rotAt(s3));
  const coins = [in1 && { a: 0 }, t >= s2 && { a: -36 }, t >= s3 && { a: -72 }].filter(Boolean) as { a: number }[];
  const paid = t >= s3 ? 3 : t >= s2 ? 2 : in1 ? 1 : 0;
  const checks = ["Legierung", "Prägung", "Größe"];
  // Druck
  const feed = interpolate(t, [tD, tD + 1.3], [0, 1], clamp);
  const cut = interpolate(t, [tD + 1.4, tD + 1.9], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const head = t >= tD && t < tD + 1.3 ? Math.sin(t * 22) * 55 : 0;
  const px = 1270, py = 300; // Druckkopf-Höhe
  const tl = 190 * feed;
  return (
    <g>
      <rect x={40} y={66} width={1520} height={626} rx={30} fill="#1a2439" stroke="#3b4a6b" strokeWidth={8} />
      {/* Münzschacht */}
      <rect x={sx - 42} y={58} width={84} height={18} rx={6} fill={INK} stroke={t >= tA - 0.6 ? C.yellow : "#556"} strokeWidth={4} />
      <rect x={sx - 40} y={76} width={80} height={330} fill="#0e1628" />
      <Txt x={sx + 62} y={122} anchor="start">Münzschlitz</Txt>
      {/* Trommel */}
      <Drum x={D.x} y={D.y} R={D.R} n={10} rot={rot} coins={coins} cr={24} />
      <Txt x={D.x + 206} y={D.y + 20} anchor="start" fill={t >= tC ? C.white : C.muted}>Münztrommel</Txt>
      <Txt x={D.x + 206} y={D.y + 56} anchor="start" size={24}>rund 70 Münzen</Txt>
      {t >= tC + 0.4 && t < tD + 0.6 && <RotArrow x={D.x} y={D.y - 20} R={172} color={C.accent} />}
      {/* Münzprüfer */}
      <g>
        <rect x={sx - 105} y={170} width={210} height={130} rx={18} fill="none" stroke={t >= tB ? C.accent : "#5b6a8c"} strokeWidth={8} />
        <Txt x={sx + 125} y={190} anchor="start" fill={t >= tB ? C.white : C.muted}>Münzprüfer</Txt>
        {checks.map((c, i) => {
          const on = t >= tB + 0.35 + i * 0.45;
          return (
            <g key={c} transform={`translate(${sx + 125},${206 + i * 44})`} opacity={t >= tB ? 1 : 0.4}>
              <rect width={220} height={38} rx={10} fill={on ? C.green : "#0e1628"} stroke={INK} strokeWidth={3} />
              <Txt x={14} y={28} size={25} anchor="start" fill="#fff">{on ? "✓ " : "… "}{c}</Txt>
            </g>
          );
        })}
      </g>
      {/* Münzen im Schacht */}
      {t >= tA - 0.5 && !in1 && <Coin x={sx} y={y1} />}
      {t >= s2 - step * 0.8 && t < s2 && <Coin x={sx} y={fall(s2)} />}
      {t >= s3 - step * 0.8 && t < s3 && <Coin x={sx} y={fall(s3)} />}
      {/* Prüfstrahl */}
      {t >= tB && t < tC && <rect x={sx - 98} y={178 + ((t * 90) % 108)} width={196} height={6} fill={C.accent} opacity={0.85} />}

      {/* Anzeige */}
      <rect x={650} y={110} width={350} height={170} rx={18} fill="#0b1222" stroke={paid === 3 ? C.green : "#3b4a6b"} strokeWidth={6} />
      <Txt x={825} y={158}>{paid === 3 ? "Bezahlt" : "Noch zu zahlen"}</Txt>
      <Txt x={825} y={240} size={74} weight={900} fill={paid === 3 ? C.green : C.white}>{`${3 - paid},00 €`}</Txt>
      {/* Rechner */}
      <path d={`M 825 286 V 420`} stroke={paid === 3 ? C.green : "#3b4a6b"} strokeWidth={8} strokeDasharray="14 12" />
      <path d={`M 925 480 H 1080 V 330 H 1130`} fill="none" stroke={paid === 3 ? C.green : "#3b4a6b"} strokeWidth={8} strokeDasharray="14 12" />
      <g transform="translate(725,420)">
        {[0, 1, 2, 3].map((i) => <g key={i} fill="#8c97ad"><rect x={30 + i * 42} y={-14} width={14} height={14} /><rect x={30 + i * 42} y={120} width={14} height={14} /></g>)}
        <rect width={200} height={120} rx={14} fill="#33405e" stroke={INK} strokeWidth={5} />
        <Txt x={100} y={72} size={32} fill="#fff" weight={900}>CHIP</Txt>
      </g>
      <Txt x={825} y={596} size={25}>rechnet das Wechselgeld aus</Txt>

      {/* Drucker */}
      <Txt x={1430} y={150} size={26}>Papier</Txt>
      <circle cx={px - 46} cy={165} r={62} fill={PAPER} stroke={INK} strokeWidth={5} />
      <circle cx={px - 46} cy={165} r={18} fill="#8c97ad" stroke={INK} strokeWidth={4} transform={`rotate(${feed * 300} ${px - 46} 165)`} />
      <rect x={px - 100} y={py - 70} width={200} height={84} fill={PAPER} stroke={INK} strokeWidth={4} />
      {/* Ticket */}
      {feed > 0 && (
        <g transform={`translate(0,${cut * 110}) rotate(${cut * -4} ${px} ${py + 100})`}>
          <rect x={px - 100} y={py + 14} width={200} height={tl} fill={PAPER} stroke={INK} strokeWidth={4} />
          {tl > 60 && <Txt x={px} y={py + tl - 14} size={34} fill={INK} weight={900}>TICKET</Txt>}
          {tl > 110 && <rect x={px - 70} y={py + tl - 78} width={140} height={12} fill="#555" />}
          {tl > 150 && <rect x={px - 70} y={py + tl - 106} width={100} height={12} fill="#555" />}
        </g>
      )}
      <rect x={px - 140} y={py - 14} width={280} height={40} rx={10} fill="#33405e" stroke={INK} strokeWidth={5} />
      <rect x={px - 28 + head} y={py - 26} width={56} height={62} rx={10} fill={t >= tD ? C.accent : "#8c97ad"} stroke={INK} strokeWidth={5} />
      <Txt x={px + 156} y={py + 16} size={26} anchor="start">Drucker</Txt>
      {/* Ausgabefach */}
      <path d={`M ${px - 170} 560 V 666 H ${px + 170} V 560`} fill="none" stroke={cut >= 1 ? C.green : "#5b6a8c"} strokeWidth={10} strokeLinejoin="round" />
    </g>
  );
};

// ---------------------------------------------------------------- Abbruch
const Abbruch: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const D = { x: 480, y: 400, R: 255 };
  const cr = 44, top = D.y - D.R + cr + 12, A = 36;
  const gap = Math.min(0.8, Math.max(0.3, (tB - tA - 0.3) / 3));
  const inT = [0, 1, 2].map((i) => tA + 0.3 + i * gap);
  const span = Math.max(0.6, Math.min(2.4, tD - tC - 0.1));
  const outT = [0, 1, 2].map((i) => tC + 0.15 + (i * span) / 3); // Reihenfolge: 3, 2, 1
  const turn = (x: number) => interpolate(t, [x + 0.03, x + gap * 0.55 + 0.03], [0, 1], inOut);
  const turnB = (x: number) => interpolate(t, [x, x + (span / 3) * 0.55], [0, 1], inOut);
  const rot = A * (inT.reduce((a, x) => a + turn(x), 0) - outT.reduce((a, x) => a + turnB(x), 0));
  const names = ["A", "B", "C"];
  const leave = (i: number) => outT[2 - i] + (span / 3) * 0.6; // Münze i verlässt die Trommel
  const inDrum = names.map((n, i) => ({ a: -A * i, label: n, on: t >= inT[i] && t < leave(i) })).filter((c) => c.on);
  const pressed = t >= tB && t < tB + 0.35;
  const backing = t >= tC;
  const tray = { x: 1180, y: 610 };
  return (
    <g>
      <rect x={D.x - 52} y={0} width={104} height={D.y - D.R + 30} fill="#0e1628" stroke="#3b4a6b" strokeWidth={6} />
      <Drum x={D.x} y={D.y} R={D.R} n={10} rot={rot} coins={inDrum} cr={cr} />
      {/* Rutsche */}
      <path d={`M ${D.x + 150} 120 L 860 120 L 1030 520 L 1080 560`} fill="none" stroke="#3b4a6b" strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
      {/* fallende Münzen */}
      {names.map((n, i) => t >= inT[i] - gap * 0.75 && t < inT[i] && (
        <Coin key={n} x={D.x} y={interpolate(t, [inT[i] - gap * 0.75, inT[i]], [-50, top], inOut)} r={cr} label={n} />
      ))}
      {/* Münzen zurück ins Fach */}
      {names.map((n, i) => {
        const s0 = leave(i);
        if (t < s0) return null;
        const p = interpolate(t, [s0, s0 + 0.7], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
        const k = [0, 0.25, 0.5, 0.9, 1];
        return <Coin key={n} x={interpolate(p, k, [D.x, D.x + 150, 860, 1030, tray.x - 100 + i * 100])} y={interpolate(p, k, [top, 70, 70, 480, tray.y - 6])} r={cr} label={n} />;
      })}
      {t >= inT[0] && !backing && <RotArrow x={D.x} y={D.y} R={300} color={C.accent} />}
      {backing && t < tD + 0.8 && <RotArrow x={D.x} y={D.y} R={300} back color={C.red} />}
      {/* Abbruchtaste */}
      <g transform={`translate(1240,${pressed ? 252 : 240})`}>
        <rect x={-190} y={-70 + (pressed ? 0 : 14)} width={380} height={140} rx={34} fill="#7c1f1d" />
        <rect x={-190} y={-70} width={380} height={140} rx={34} fill={t >= tB ? C.red : "#8d4a4a"} stroke={INK} strokeWidth={6} />
        <Txt x={0} y={20} size={56} fill="#fff" weight={900}>ABBRUCH</Txt>
      </g>
      {/* Fach */}
      <path d={`M ${tray.x - 170} 570 V 672 H ${tray.x + 170} V 570`} fill="none" stroke={t >= tD ? C.green : "#5b6a8c"} strokeWidth={12} strokeLinejoin="round" />
      <Txt x={tray.x + 195} y={640} size={32} anchor="start" fill={t >= tD ? C.white : C.muted}>Rückgabe</Txt>
    </g>
  );
};

// ---------------------------------------------------------------- Entwerter
const Entwerter: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const slotX = 660, ty = 420;
  const ins = interpolate(t, mono([tA - 0.3, tA + 0.7]), [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const out = interpolate(t, mono([tD - 0.6, tD]), [0, 1], inOut);
  const tx = 780 - 560 * ins + 560 * out; // linke Ticketkante
  const down = interpolate(t, mono([tC - 0.18, tC, tC + 0.18, tC + 0.5]), [0, 1, 1, 0], clamp);
  const seen = t >= tB && out < 0.5;
  const printed = t >= tC;
  const show = interpolate(t, mono([tD, tD + 0.4]), [0, 1], clamp);
  const lab = (i: number) => interpolate(t, [tD + 0.5 + i * 0.5, tD + 0.8 + i * 0.5], [0, 1], clamp);
  const code: { x: number; w: number; txt: string; l: string; c: string }[] = [
    { x: 800, w: 130, txt: "61", l: "Tarifzone", c: C.yellow },
    { x: 1040, w: 210, txt: "1167", l: "Haltestelle", c: C.accent },
  ];
  return (
    <g>
      {/* Ticket klein */}
      {out < 1 && (
        <g transform={`translate(${tx},${ty - 22})`} opacity={1 - out}>
          <rect width={420} height={44} rx={5} fill={PAPER} stroke={INK} strokeWidth={4} />
          <rect x={210} y={14} width={170} height={14} fill="#b9b5aa" />
          {printed && [0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={40 + k * 18} y={8} width={10} height={26} fill="#3a49c4" />)}
        </g>
      )}
      {/* Gehäuse (Front offen) */}
      <rect x={60} y={30} width={600} height={640} rx={36} fill="#2b4f9e" fillOpacity={0.28} stroke="#4c8cf0" strokeWidth={12} />
      <Txt x={360} y={86} size={36} fill="#fff" weight={900}>ENTWERTER</Txt>
      <rect x={120} y={ty + 34} width={470} height={26} rx={8} fill="#5b6a8c" stroke={INK} strokeWidth={4} />
      <rect x={slotX - 18} y={ty - 42} width={36} height={84} rx={8} fill="none" stroke={C.yellow} strokeWidth={8} />
      {/* Lichtsensor */}
      <circle cx={540} cy={ty - 110} r={22} fill={seen ? C.green : C.yellow} stroke="#fff" strokeWidth={4} />
      <line x1={540} y1={ty - 86} x2={540} y2={seen || ins > 0.9 ? ty - 26 : ty + 30} stroke={seen ? C.green : C.yellow} strokeWidth={8} strokeDasharray="12 8" opacity={0.9} />
      <Txt x={540} y={ty - 148} size={26} fill={seen ? C.white : C.muted}>Lichtsensor</Txt>
      {/* Stempel */}
      <g transform={`translate(310,${ty - 190 + down * 120})`}>
        <rect x={-12} y={-90 - down * 60} width={24} height={60 + down * 60} fill="#8c97ad" />
        <rect x={-110} y={-40} width={220} height={84} rx={14} fill="#33405e" stroke={INK} strokeWidth={5} />
        {["2", "3", "1", "0"].map((d, i) => (
          <g key={i} transform={`translate(${-78 + i * 52},0)`}>
            <rect x={-21} y={-32} width={42} height={68} rx={8} fill="#dfe4ec" stroke={INK} strokeWidth={3} />
            <text y={15} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={38} fill="#3a49c4">{d}</text>
          </g>
        ))}
      </g>
      <Txt x={310} y={130} size={26} fill={t >= tC ? C.white : C.muted}>Stempelräder</Txt>
      {/* Platzhalter, bis der Aufdruck erklärt wird */}
      {show < 1 && ins >= 1 && (
        <g opacity={(1 - show) * interpolate(t, [tA + 0.9, tA + 1.3], [0, 1], clamp)}>
          <rect x={740} y={120} width={830} height={430} rx={22} fill="#ffffff0a" stroke="#4a5a7c" strokeWidth={6} strokeDasharray="22 16" />
          <Txt x={1155} y={380} size={printed ? 210 : 170} weight={900} fill={printed ? C.yellow : "#4a5a7c"}>?</Txt>
        </g>
      )}
      {/* Aufdruck groß */}
      <g opacity={show} transform={`translate(0,${(1 - show) * 40})`}>
        <rect x={740} y={120} width={830} height={430} rx={22} fill={PAPER} stroke={INK} strokeWidth={6} />
        {code.map((c, i) => (
          <g key={c.l}>
            <rect x={c.x - 14} y={160} width={c.w + 28} height={100} rx={14} fill={c.c} opacity={0.45 * lab(i)} />
            <text x={c.x + c.w / 2} y={238} textAnchor="middle" fontFamily="monospace" fontWeight={700} fontSize={84} fill="#3a49c4">{c.txt}</text>
            <g opacity={lab(i)}><Txt x={c.x + c.w / 2} y={304} size={32} fill={INK} weight={900}>{c.l}</Txt></g>
          </g>
        ))}
        <text x={985} y={238} textAnchor="middle" fontFamily="monospace" fontWeight={700} fontSize={84} fill="#3a49c4">0</text>
        <rect x={778} y={350} width={754} height={100} rx={14} fill="#7fb6e8" opacity={0.5 * lab(2)} />
        <text x={1155} y={426} textAnchor="middle" fontFamily="monospace" fontWeight={700} fontSize={72} fill="#3a49c4">17.07.15  23:10</text>
        <g opacity={lab(2)}><Txt x={1155} y={500} size={32} fill={INK} weight={900}>Datum und Uhrzeit</Txt></g>
        <Txt x={1155} y={610} size={28}>Beispiel: Verkehrsverbund Oberelbe, 2015</Txt>
      </g>
    </g>
  );
};
