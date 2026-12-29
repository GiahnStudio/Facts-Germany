import React from "react";
import { C } from "./ui";

const L = "#d6deec"; // helle Linienfarbe auf dunklem Grund

const paths: Record<string, (p: { accent: string }) => React.ReactNode> = {
  lens: ({ accent }) => (
    <>
      <circle cx="50" cy="50" r="48" fill={accent} />
      <circle cx="44" cy="42" r="20" fill="none" stroke={C.ink} strokeWidth="8" />
      <line x1="58" y1="57" x2="76" y2="76" stroke={C.ink} strokeWidth="11" strokeLinecap="round" />
      <circle cx="38" cy="36" r="5" fill="#ffffff88" />
    </>
  ),
  bottle: ({ accent }) => (
    <>
      <rect x="42" y="3" width="16" height="10" rx="2" fill={accent} />
      <path d="M43 13 h14 l10 18 v58 a7 7 0 0 1 -7 7 h-20 a7 7 0 0 1 -7 -7 v-58 z" fill="#86c4f5" />
      <path d="M48 22 v66" stroke="#ffffff99" strokeWidth="4" strokeLinecap="round" />
      <rect x="33" y="48" width="34" height="24" fill="#fff" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={37 + i * 4} y="52" width={i % 3 ? 2 : 3} height="11" fill={C.ink} />)}
      <circle cx="61" cy="67" r="3" fill={accent} />
    </>
  ),
  can: () => (
    <>
      <rect x="28" y="10" width="44" height="82" rx="7" fill="#c9ced7" />
      <rect x="28" y="30" width="44" height="44" fill={C.red} />
      <ellipse cx="50" cy="10" rx="22" ry="6" fill="#a9afba" />
      <path d="M38 40 q12 12 24 0" stroke="#fff" strokeWidth="5" fill="none" />
      <rect x="34" y="16" width="5" height="70" fill="#ffffff55" />
    </>
  ),
  coin: () => (
    <>
      <circle cx="50" cy="50" r="46" fill={C.yellow} />
      <circle cx="50" cy="50" r="36" fill="none" stroke="#c98a00" strokeWidth="4" />
      <text x="50" y="62" textAnchor="middle" fontFamily="Inter" fontWeight="900" fontSize="34" fill="#7a5200">25</text>
    </>
  ),
  barcode: () => (
    <>
      <rect x="6" y="20" width="88" height="60" rx="6" fill="#fff" />
      {[12, 17, 20, 26, 30, 33, 39, 44, 47, 52, 58, 61, 66, 70, 75, 80, 84].map((x, i) => <rect key={i} x={x} y="28" width={i % 3 === 0 ? 3.5 : 2} height="38" fill={C.ink} />)}
      <rect x="8" y="48" width="84" height="2.5" fill={C.red} />
    </>
  ),
  eye: ({ accent }) => (
    <>
      <path d="M4 50 Q50 5 96 50 Q50 95 4 50 z" fill="#fff" />
      <circle cx="50" cy="50" r="20" fill={accent} />
      <circle cx="50" cy="50" r="9" fill={C.ink} />
      <circle cx="56" cy="44" r="4" fill="#fff" />
    </>
  ),
  chip: ({ accent }) => (
    <>
      {[0, 1, 2, 3].map((i) => (
        <g key={i} fill={L}>
          <rect x={27 + i * 13} y="6" width="5" height="14" /><rect x={27 + i * 13} y="80" width="5" height="14" />
          <rect x="6" y={27 + i * 13} width="14" height="5" /><rect x="80" y={27 + i * 13} width="14" height="5" />
        </g>
      ))}
      <rect x="18" y="18" width="64" height="64" rx="7" fill={L} />
      <rect x="32" y="32" width="36" height="36" rx="4" fill={accent} />
    </>
  ),
  press: () => (
    <>
      <rect x="14" y="8" width="72" height="16" rx="3" fill={L} />
      <rect x="44" y="24" width="12" height="18" fill="#7d8698" />
      <rect x="24" y="42" width="52" height="10" rx="2" fill={L} />
      <path d="M30 60 h40 l6 30 h-52 z" fill="#86c4f5" />
      <rect x="8" y="90" width="84" height="6" rx="2" fill={L} />
    </>
  ),
  crate: ({ accent }) => (
    <>
      {[0, 1, 2, 3].map((i) => <rect key={i} x={15 + i * 19} y="8" width="13" height="44" rx="5" fill="#3f8a4a" />)}
      <rect x="6" y="40" width="88" height="54" rx="5" fill={accent} />
      <rect x="18" y="52" width="64" height="9" rx="4" fill="#00000033" />
    </>
  ),
  recycle: () => (
    <g fill="none" stroke={C.green} strokeWidth="11" strokeLinecap="round">
      <path d="M50 14 A36 36 0 0 1 84 58" />
      <path d="M76 82 A36 36 0 0 1 22 76" />
      <path d="M14 52 A36 36 0 0 1 36 18" />
      <path d="M78 46 l7 14 l12 -9" strokeWidth="8" />
      <path d="M30 70 l-9 7 l11 9" strokeWidth="8" />
      <path d="M43 12 l-8 6 l6 11" strokeWidth="8" />
    </g>
  ),
  factory: ({ accent }) => (
    <>
      <path d="M6 92 V50 L30 36 V50 L54 36 V50 L78 36 V92 z" fill={L} />
      <rect x="80" y="12" width="13" height="80" fill={L} />
      {[0, 1, 2].map((i) => <rect key={i} x={13 + i * 22} y="62" width="11" height="12" fill={accent} />)}
      <circle cx="87" cy="6" r="5" fill="#ffffff55" />
    </>
  ),
  shop: ({ accent }) => (
    <>
      <rect x="10" y="42" width="80" height="50" fill={L} />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${6 + i * 17.6} 20 h17.6 v18 a8.8 8.8 0 0 1 -17.6 0 z`} fill={i % 2 ? "#fff" : accent} />)}
      <rect x="40" y="60" width="20" height="32" fill={accent} />
      <rect x="16" y="54" width="18" height="14" fill="#86c4f5" />
      <rect x="66" y="54" width="18" height="14" fill="#86c4f5" />
    </>
  ),
  receipt: () => (
    <>
      <path d="M20 6 h60 v88 l-10 -6 l-10 6 l-10 -6 l-10 6 l-10 -6 l-10 6 z" fill="#fff" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x="30" y={20 + i * 12} width={i % 2 ? 30 : 40} height="4" rx="2" fill="#b0b6c2" />)}
      <rect x="30" y="72" width="40" height="7" rx="2" fill={C.ink} />
    </>
  ),
  server: ({ accent }) => (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="14" y={10 + i * 28} width="72" height="22" rx="4" fill={L} />
          <circle cx="74" cy={21 + i * 28} r="4" fill={accent} />
          <rect x="22" y={19 + i * 28} width="30" height="4" fill="#7d8698" />
        </g>
      ))}
    </>
  ),
  wash: () => (
    <>
      <circle cx="50" cy="50" r="42" fill="#86c4f5" />
      {[[36, 40, 10], [60, 34, 7], [56, 60, 12], [30, 66, 6]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#fff" strokeWidth="3" />)}
    </>
  ),
  person: () => (
    <>
      <circle cx="50" cy="26" r="16" fill={L} />
      <path d="M20 94 v-16 a30 30 0 0 1 60 0 v16 z" fill={L} />
    </>
  ),
  warn: () => (
    <>
      <path d="M50 6 L96 90 H4 Z" fill={C.yellow} stroke={C.ink} strokeWidth="5" strokeLinejoin="round" />
      <rect x="45" y="34" width="10" height="32" rx="5" fill={C.ink} />
      <circle cx="50" cy="77" r="6" fill={C.ink} />
    </>
  ),
  bell: () => (
    <>
      <path d="M50 10 C30 10 22 28 22 48 V64 L12 78 H88 L78 64 V48 C78 28 70 10 50 10 Z" fill={C.yellow} stroke={C.ink} strokeWidth="5" strokeLinejoin="round" />
      <circle cx="50" cy="86" r="9" fill={C.yellow} stroke={C.ink} strokeWidth="5" />
      <path d="M8 30 Q2 44 8 58 M92 30 Q98 44 92 58" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
    </>
  ),
  calendar: ({ accent }) => (
    <>
      <rect x="10" y="16" width="80" height="76" rx="8" fill="#fff" stroke={C.ink} strokeWidth="5" />
      <rect x="12" y="18" width="76" height="20" rx="6" fill={C.red} />
      <rect x="28" y="6" width="8" height="20" rx="3" fill={C.ink} /><rect x="64" y="6" width="8" height="20" rx="3" fill={C.ink} />
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={r + "" + c} x={22 + c * 20} y={46 + r * 14} width="14" height="9" rx="2" fill={r === 1 && c === 1 ? accent : "#b0b6c2"} />))}
    </>
  ),
  flame: () => (
    <>
      <path d="M50 4 C62 26 84 40 80 66 C77 86 64 96 50 96 C36 96 22 86 20 66 C18 48 32 40 36 22 C44 34 46 40 50 4 Z" fill={C.red} />
      <path d="M50 44 C58 56 66 62 64 76 C62 88 56 92 50 92 C44 92 37 88 36 78 C35 66 44 62 50 44 Z" fill={C.yellow} />
    </>
  ),
  drop: ({ accent }) => (
    <>
      <path d="M50 4 C60 24 80 44 80 64 A30 30 0 0 1 20 64 C20 44 40 24 50 4 Z" fill="#86c4f5" />
      <path d="M34 62 A16 16 0 0 0 46 80" stroke="#ffffffaa" strokeWidth="6" fill="none" strokeLinecap="round" />
      <circle cx="64" cy="70" r="5" fill={accent} />
    </>
  ),
  letter: ({ accent }) => (
    <>
      <rect x="6" y="20" width="88" height="60" rx="6" fill={L} />
      <path d="M8 24 L50 54 L92 24" stroke="#7d8698" strokeWidth="5" fill="none" strokeLinejoin="round" />
      <rect x="70" y="27" width="16" height="18" rx="2" fill={C.red} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <rect key={i} x={46 + i * 5} y={i % 3 ? 70 : 66} width="2.6" height={i % 3 ? 6 : 10} fill={accent === C.accent ? "#ff8a1f" : accent} />)}
    </>
  ),
  truck: ({ accent }) => (
    <>
      <rect x="4" y="26" width="60" height="46" rx="5" fill={L} />
      <path d="M64 40 h18 l14 16 v16 h-32 z" fill={C.yellow} />
      <rect x="70" y="44" width="12" height="10" fill="#86c4f5" />
      <circle cx="24" cy="76" r="10" fill={C.ink} /><circle cx="24" cy="76" r="4" fill={L} />
      <circle cx="78" cy="76" r="10" fill={C.ink} /><circle cx="78" cy="76" r="4" fill={L} />
      <rect x="12" y="38" width="40" height="8" rx="4" fill={accent} />
    </>
  ),
  house: ({ accent }) => (
    <>
      <path d="M10 48 L50 12 L90 48" stroke={L} strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 44 V90 H80 V44 L50 18 Z" fill={L} />
      <rect x="42" y="62" width="16" height="28" rx="3" fill={accent} />
      <rect x="27" y="52" width="12" height="12" rx="2" fill="#86c4f5" />
      <rect x="61" y="52" width="12" height="12" rx="2" fill="#86c4f5" />
    </>
  ),
  plug: ({ accent }) => (
    <>
      <rect x="10" y="10" width="80" height="80" rx="18" fill={L} />
      <circle cx="50" cy="50" r="30" fill="#ffffff" stroke={accent} strokeWidth="6" />
      <circle cx="38" cy="50" r="6" fill={C.ink} />
      <circle cx="62" cy="50" r="6" fill={C.ink} />
      <rect x="46" y="20" width="8" height="8" rx="2" fill="#9aa3b5" />
      <rect x="46" y="72" width="8" height="8" rx="2" fill="#9aa3b5" />
    </>
  ),
  bolt: ({ accent }) => (
    <>
      <path d="M58 4 L18 58 h26 l-8 38 l46 -58 h-28 z" fill={accent} stroke={C.ink} strokeWidth="4" strokeLinejoin="round" />
    </>
  ),
  pylon: ({ accent }) => (
    <>
      <path d="M50 4 L30 96 M50 4 L70 96 M38 60 L62 60 M34 78 L66 78 M42 40 L58 40" stroke={L} strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M16 24 H84 M24 44 H76" stroke={L} strokeWidth="6" strokeLinecap="round" />
      <circle cx="18" cy="30" r="5" fill={accent} /><circle cx="82" cy="30" r="5" fill={accent} />
      <circle cx="26" cy="50" r="5" fill={accent} /><circle cx="74" cy="50" r="5" fill={accent} />
    </>
  ),
  phone: ({ accent }) => (
    <>
      <rect x="26" y="4" width="48" height="92" rx="10" fill={L} />
      <rect x="31" y="14" width="38" height="66" rx="4" fill="#e9eef3" />
      <path d="M31 70 C 44 62, 46 44, 54 38 S 66 26, 69 22" stroke={C.red} strokeWidth="6" fill="none" strokeLinecap="round" />
      <circle cx="44" cy="58" r="5" fill={accent} stroke="#fff" strokeWidth="2" />
      <rect x="42" y="85" width="16" height="5" rx="2.5" fill="#7d8698" />
    </>
  ),
  car: ({ accent }) => (
    <>
      <path d="M14 58 l10 -22 a8 8 0 0 1 7 -5 h38 a8 8 0 0 1 7 5 l10 22 z" fill={accent} />
      <rect x="6" y="56" width="88" height="22" rx="8" fill={accent} />
      <path d="M28 52 l7 -15 h30 l7 15 z" fill="#86c4f5" />
      <circle cx="26" cy="80" r="10" fill={C.ink} /><circle cx="26" cy="80" r="4" fill={L} />
      <circle cx="74" cy="80" r="10" fill={C.ink} /><circle cx="74" cy="80" r="4" fill={L} />
      <rect x="84" y="60" width="8" height="7" rx="2" fill="#fff2a8" />
    </>
  ),
  toilet: ({ accent }) => (
    <>
      <rect x="54" y="4" width="34" height="44" rx="5" fill={L} />
      <rect x="62" y="10" width="18" height="6" rx="3" fill={accent} />
      <path d="M10 46 L88 46 Q86 70 64 76 L60 96 L34 96 L36 76 Q14 70 10 46 Z" fill={L} />
      <ellipse cx="49" cy="46" rx="39" ry="7" fill="#7d8698" />
      <ellipse cx="49" cy="46" rx="26" ry="4" fill="#86c4f5" />
    </>
  ),
  door: ({ accent }) => (
    <>
      <rect x="22" y="4" width="56" height="92" rx="5" fill={L} />
      <rect x="30" y="12" width="40" height="76" rx="3" fill="#7d8698" />
      {[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3].map((c) => <circle key={r + "" + c} cx={37 + c * 9} cy={22 + r * 14} r="2.6" fill={C.ink} />))}
      <rect x="64" y="44" width="6" height="16" rx="3" fill={accent} />
    </>
  ),
  melder: ({ accent }) => (
    <>
      <rect x="40" y="4" width="20" height="10" rx="2" fill="#9aa3b5" />
      <ellipse cx="50" cy="40" rx="46" ry="26" fill={L} />
      <ellipse cx="50" cy="34" rx="34" ry="14" fill="#f7f4ed" />
      {[-24, -12, 0, 12, 24].map((d) => <rect key={d} x={48 + d} y="44" width="4" height="12" rx="2" fill="#7d8698" />)}
      <circle cx="74" cy="36" r="5" fill={C.red} />
      <circle cx="30" cy="80" r="9" fill="#b9c0cc" /><circle cx="48" cy="86" r="11" fill="#b9c0cc" /><circle cx="66" cy="80" r="8" fill="#b9c0cc" />
      <path d="M 88 52 A 18 18 0 0 1 88 76" stroke={accent} strokeWidth="5" fill="none" strokeLinecap="round" />
    </>
  ),
  pot: ({ accent }) => (
    <>
      <path d="M30 22 q-6 -10 0 -18 M50 22 q-6 -10 0 -18 M70 22 q-6 -10 0 -18" fill="none" stroke={L} strokeWidth="5" strokeLinecap="round" />
      <rect x="2" y="38" width="16" height="9" rx="4" fill={L} />
      <rect x="82" y="38" width="16" height="9" rx="4" fill={L} />
      <rect x="14" y="30" width="72" height="56" rx="8" fill={L} />
      <rect x="14" y="30" width="72" height="10" rx="4" fill={accent} />
      <rect x="10" y="88" width="80" height="8" rx="3" fill={C.red} />
    </>
  ),
  magnet: ({ accent }) => (
    <>
      <path d="M18 10 L18 56 A32 32 0 0 0 82 56 L82 10 L62 10 L62 56 A12 12 0 0 1 38 56 L38 10 Z" fill={C.red} />
      <rect x="18" y="4" width="20" height="16" fill={L} />
      <rect x="62" y="4" width="20" height="16" fill={L} />
    </>
  ),
  thermo: ({ accent }) => (
    <>
      <rect x="4" y="38" width="22" height="24" rx="4" fill="#c8a45a" />
      <rect x="24" y="20" width="70" height="60" rx="14" fill={L} />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={40 + i * 13} y="20" width="4" height="60" fill="#9aa3b5" />)}
      <text x="59" y="62" textAnchor="middle" fontFamily="Inter" fontWeight="900" fontSize="30" fill={C.red}>3</text>
      <circle cx="16" cy="88" r="7" fill={accent} />
    </>
  ),
  radiator: ({ accent }) => (
    <>
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={8 + i * 17} y="22" width="14" height="66" rx="7" fill="#e8553a" />)}
      <rect x="4" y="30" width="92" height="8" rx="3" fill="#e8553a" />
      <rect x="4" y="74" width="92" height="8" rx="3" fill="#e8553a" />
      <path d="M26 16 q-6 -7 0 -14 M50 16 q-6 -7 0 -14 M74 16 q-6 -7 0 -14" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  scale: ({ accent }) => (
    <>
      <rect x="8" y="14" width="84" height="80" rx="14" fill={L} />
      <rect x="14" y="20" width="72" height="68" rx="10" fill="#eef2f7" />
      <rect x="30" y="28" width="40" height="16" rx="4" fill={C.ink} />
      <rect x="35" y="32" width="30" height="8" rx="2" fill={accent} />
      <ellipse cx="36" cy="66" rx="9" ry="15" fill="#c9ced7" />
      <ellipse cx="64" cy="66" rx="9" ry="15" fill="#c9ced7" />
    </>
  ),
  extinguisher: ({ accent }) => (
    <>
      <path d="M44 14 h-14 q-10 0 -14 10" fill="none" stroke="#2b3346" strokeWidth="6" strokeLinecap="round" />
      <rect x="40" y="8" width="22" height="16" rx="4" fill="#4a556d" />
      <path d="M44 8 l24 -4" stroke="#2b3346" strokeWidth="6" strokeLinecap="round" />
      <rect x="32" y="24" width="38" height="70" rx="14" fill="#d8312b" />
      <rect x="38" y="46" width="26" height="22" rx="4" fill="#f7f4ed" />
      <rect x="42" y="52" width="18" height="4" rx="2" fill={accent} />
      <path d="M38 32 v52" stroke="#ffffff66" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  sonar: ({ accent }) => (
    <>
      <path d="M8 30 H44 Q54 30 54 40 V70 Q54 80 44 80 H8 Z" fill="#e8553a" stroke="#2b3346" strokeWidth="5" />
      <rect x="46" y="28" width="10" height="54" rx="4" fill="#2b3346" />
      <circle cx="56" cy="44" r="3.5" fill={accent} />
      <circle cx="56" cy="66" r="3.5" fill={accent} />
      <path d="M66 42 q6 13 0 26 M76 36 q10 19 0 38 M86 30 q14 25 0 50" fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  bike: ({ accent }) => (
    <>
      <circle cx="24" cy="66" r="18" fill="none" stroke="#2b3346" strokeWidth="6" />
      <circle cx="76" cy="66" r="18" fill="none" stroke="#2b3346" strokeWidth="6" />
      <circle cx="76" cy="66" r="6" fill="#d98b3a" />
      <path d="M24 66 L40 40 H68 L76 66 M40 40 L48 66 L24 66 M48 66 L68 40 L64 28 h10 M40 40 L36 32" fill="none" stroke="#25b56f" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="78" y="26" width="12" height="10" rx="3" fill={accent} />
      <path d="M92 24 l6 -4 M93 31 h7 M92 38 l6 4" stroke={accent} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  wiper: ({ accent }) => (
    <>
      <path d="M14 82 L24 22 Q26 14 34 14 H66 Q74 14 76 22 L86 82 Z" fill="#2a4a72" stroke="#2b3346" strokeWidth="6" strokeLinejoin="round" />
      {[[34, 34], [58, 28], [66, 52], [40, 58], [52, 44]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="4" ry="5" fill="#86c4f5" />)}
      <path d="M50 80 L22 40" stroke="#11151d" strokeWidth="7" strokeLinecap="round" />
      <rect x="42" y="14" width="16" height="10" rx="3" fill={accent} />
      <circle cx="50" cy="80" r="6" fill="#11151d" />
    </>
  ),
  thermos: ({ accent }) => (
    <>
      <path d="M64 10 h9 a7 7 0 0 1 0 14 h-9" fill="none" stroke={accent} strokeWidth="5" />
      <path d="M34 4 h32 v18 a4 4 0 0 1 -4 4 h-24 a4 4 0 0 1 -4 -4 z" fill={accent} />
      <rect x="37" y="27" width="26" height="6" fill="#8a93a6" />
      <path d="M36 34 h28 q6 3 6 10 v46 a6 6 0 0 1 -6 6 h-28 a6 6 0 0 1 -6 -6 v-46 q0 -7 6 -10 z" fill="#c9ced7" />
      <path d="M38 44 v40" stroke="#ffffffcc" strokeWidth="4" strokeLinecap="round" />
      <rect x="30" y="84" width="40" height="5" fill={accent} />
    </>
  ),
  dishwasher: ({ accent }) => (
    <>
      <rect x="12" y="6" width="76" height="88" rx="8" fill={L} />
      <rect x="12" y="6" width="76" height="16" rx="7" fill="#8a93a6" />
      <circle cx="24" cy="14" r="4" fill={accent} />
      <rect x="54" y="10" width="26" height="8" rx="3" fill={C.ink} />
      <rect x="20" y="28" width="60" height="58" rx="5" fill={C.ink} />
      {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={31 + i * 13} cy="50" rx="4.5" ry="14" fill="#f7f4ed" transform={`rotate(8 ${31 + i * 13} 50)`} />)}
      <path d="M26 66 h48" stroke="#8a93a6" strokeWidth="3" strokeLinecap="round" />
      <rect x="28" y="74" width="44" height="6" rx="3" fill={accent} />
    </>
  ),
  plate: ({ accent }) => (
    <>
      <circle cx="50" cy="50" r="42" fill="#f7f4ed" />
      <circle cx="50" cy="50" r="27" fill="#d8dde8" />
      <circle cx="50" cy="50" r="23" fill="#f7f4ed" />
      <path d="M80 8 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 z" fill={accent} />
    </>
  ),
  salt: ({ accent }) => (
    <>
      <path d="M30 28 h40 l8 58 a8 8 0 0 1 -8 8 h-40 a8 8 0 0 1 -8 -8 z" fill="#f7f4ed" />
      <path d="M30 30 a20 22 0 0 1 40 0 z" fill="#8a93a6" />
      {[[42, 20], [50, 15], [58, 20]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.8" fill={C.ink} />)}
      <rect x="28" y="50" width="44" height="26" rx="5" fill={accent} />
      <text x="50" y="69" textAnchor="middle" fontFamily="Inter" fontWeight="900" fontSize="16" fill={C.ink}>SALZ</text>
    </>
  ),
  ticket: ({ accent }) => (
    <g transform="rotate(-10 50 50)">
      <path d="M6 26 h88 v14 a10 10 0 0 0 0 20 v14 h-88 v-14 a10 10 0 0 0 0 -20 z" fill="#f7f4ed" />
      <rect x="18" y="35" width="36" height="7" rx="2" fill={C.ink} />
      <rect x="18" y="48" width="26" height="5" rx="2" fill="#8a93a6" />
      <rect x="18" y="58" width="30" height="5" rx="2" fill="#8a93a6" />
      <path d="M64 28 v44" stroke="#8a93a6" strokeWidth="2.5" strokeDasharray="4 4" />
      <rect x="70" y="40" width="12" height="20" rx="3" fill={accent} />
    </g>
  ),
  ticketmachine: ({ accent }) => (
    <>
      <rect x="18" y="3" width="64" height="94" rx="7" fill={C.red} />
      <rect x="25" y="10" width="50" height="32" rx="4" fill={C.ink} />
      <rect x="29" y="14" width="42" height="11" rx="2" fill={accent} />
      {[0, 1, 2].map((i) => <rect key={i} x={29 + i * 15} y="29" width="12" height="8" rx="2" fill={L} />)}
      <rect x="62" y="48" width="4" height="14" rx="2" fill={C.ink} />
      <circle cx="48" cy="55" r="8" fill={C.yellow} stroke={C.ink} strokeWidth="2" />
      <rect x="28" y="70" width="44" height="18" rx="4" fill={C.ink} />
      <path d="M36 70 h28 v13 h-28 z" fill="#f7f4ed" />
      <rect x="41" y="74" width="18" height="3" fill={C.ink} />
    </>
  ),
  fridge: ({ accent }) => (
    <>
      <rect x="22" y="4" width="56" height="88" rx="8" fill={L} />
      <rect x="22" y="34" width="56" height="4" fill={C.ink} />
      <rect x="30" y="14" width="5" height="14" rx="2" fill={accent} />
      <rect x="30" y="46" width="5" height="22" rx="2" fill={accent} />
      <rect x="28" y="92" width="10" height="5" fill={C.ink} />
      <rect x="62" y="92" width="10" height="5" fill={C.ink} />
    </>
  ),
  heatpump: ({ accent }) => (
    <>
      <rect x="18" y="82" width="10" height="10" fill={C.ink} />
      <rect x="72" y="82" width="10" height="10" fill={C.ink} />
      <rect x="5" y="18" width="90" height="66" rx="8" fill={L} />
      <circle cx="38" cy="51" r="26" fill={C.ink} />
      {[0, 90, 180, 270].map((a) => <path key={a} d="M38 51 Q52 38 44 28 Q33 34 38 51 Z" fill={accent} transform={`rotate(${a} 38 51)`} />)}
      <circle cx="38" cy="51" r="5" fill="#eef2f7" />
      {[30, 40, 50, 60, 70].map((y) => <rect key={y} x="71" y={y} width="17" height="5" rx="2" fill={C.ink} />)}
    </>
  ),
  camera: ({ accent }) => (
    <>
      <rect x="6" y="26" width="88" height="62" rx="10" fill={L} />
      <rect x="30" y="14" width="34" height="16" rx="4" fill={L} />
      <circle cx="50" cy="57" r="22" fill={C.ink} />
      <circle cx="50" cy="57" r="13" fill={accent} />
      <circle cx="45" cy="52" r="4" fill="#ffffff99" />
      <rect x="72" y="34" width="14" height="9" rx="2" fill={C.red} />
    </>
  ),
  machine: ({ accent }) => (
    <>
      <rect x="18" y="4" width="64" height="92" rx="6" fill={L} />
      <rect x="28" y="16" width="44" height="26" rx="3" fill={C.ink} />
      <circle cx="50" cy="29" r="8" fill={accent} />
      <rect x="30" y="52" width="40" height="8" rx="2" fill="#7d8698" />
      <rect x="62" y="70" width="12" height="16" rx="2" fill={accent} />
    </>
  ),
};

export const Icon: React.FC<{ name: string; size: number; accent?: string; style?: React.CSSProperties }> = ({ name, size, accent = C.accent, style }) => {
  const draw = paths[name] || paths.lens;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible", filter: "drop-shadow(0 10px 0 rgba(0,0,0,.28))", ...style }}>
      {draw({ accent })}
    </svg>
  );
};

export const CheckBadge: React.FC<{ size: number; ok?: boolean }> = ({ size, ok = true }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <rect x="2" y="2" width="96" height="96" rx="22" fill={ok ? C.green : C.red} />
    {ok ? <path d="M24 52 L42 70 L77 32" stroke="#fff" strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" /> : <g stroke="#fff" strokeWidth="12" strokeLinecap="round"><line x1="30" y1="30" x2="70" y2="70" /><line x1="70" y1="30" x2="30" y2="70" /></g>}
  </svg>
);
