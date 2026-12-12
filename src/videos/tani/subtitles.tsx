import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FPS } from "./story";

export type SubCue = { a: number; b: number; text: string };

export const SUBTITLES: SubCue[] = [
  { a: 0.55, b: 3.3, text: "Eh, korang pernah terfikir tak," },
  { a: 3.3, b: 6.1, text: "durian Musang King yang kita beli mahal tu tulen ke?" },
  { a: 6.75, b: 9.8, text: "Sebenarnya kan, dari kebun lagi buah durian kita" },
  { a: 9.8, b: 12.7, text: "dah kena tukar buah tiruan oleh orang tengah tak jujur." },
  { a: 13.9, b: 16.25, text: "Eh, habis tu macam mana teknologi moden jaga semua ni?" },
  { a: 16.95, b: 18.0, text: "Ha tengok ni!" },
  { a: 18.4, b: 21.55, text: "Setiap pokok durian ada ID digital dia sendiri." },
  { a: 22.15, b: 24.15, text: "Tampal je kod QR kat batang pokok," },
  { a: 24.4, b: 26.7, text: "rekod tuaian terus masuk sistem blockchain." },
  { a: 27.3, b: 29.9, text: "Bila dah kunci dalam blockchain," },
  { a: 29.9, b: 32.2, text: "memang tak boleh padam, ubah, atau tipu lagi dah." },
  { a: 32.95, b: 36.0, text: "Bukan durian je—minyak sawit pun guna kawalan sama." },
  { a: 36.5, b: 39.1, text: "Syarat ketat EUDR dari Eropah tu," },
  { a: 39.3, b: 42.2, text: "kalau tebang hutan haram, terus kena sekat kat sempadan!" },
  { a: 42.9, b: 45.6, text: "Jadi satelit kat atas langit pantau ladang sawit" },
  { a: 45.6, b: 47.7, text: "24 jam sehari tanpa henti." },
  { a: 48.3, b: 51.3, text: "Bila ada pencerobohan, GeoSawit & e-MSPO" },
  { a: 51.3, b: 54.0, text: "terus hantar amaran masa nyata kepada pihak berkuasa." },
  { a: 54.55, b: 57.7, text: "Pekebun kecil yang patuh terus dapat sijil sah antarabangsa." },
  { a: 58.25, b: 60.7, text: "Sampai kat imbasan pelabuhan," },
  { a: 60.7, b: 63.2, text: "kotak eksport terus keluar status 100% TULEN!" },
  { a: 63.95, b: 67.05, text: "Akhirnya durian & sawit terjual pada harga tinggi." },
  { a: 67.5, b: 69.55, text: "Petani pun senyum lebar," },
  { a: 69.7, b: 71.8, text: "penipu pula gigit jari!" },
];

export const BurnInSubtitles: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const cue = SUBTITLES.find((c) => t >= c.a && t < c.b);
  if (!cue) return null;

  const pop = Math.min(1, (t - cue.a) / 0.1);
  const scale = 0.92 + 0.08 * pop;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 118,
        paddingLeft: 34,
        paddingRight: 34,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          transform: `scale(${scale})`,
          backgroundColor: "rgba(15, 23, 42, 0.78)",
          border: "3px solid #fde047",
          borderRadius: 18,
          padding: "12px 20px",
          maxWidth: 640,
          textAlign: "center",
          boxShadow: "0 6px 0 rgba(15, 23, 42, 0.9)",
        }}
      >
        <span
          style={{
            fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
            fontSize: 31,
            fontWeight: 800,
            lineHeight: 1.28,
            color: "#ffffff",
            textShadow: "0 3px 0 #0f172a, 0 0 8px rgba(0,0,0,0.65)",
            letterSpacing: 0.2,
          }}
        >
          {cue.text}
        </span>
      </div>
    </AbsoluteFill>
  );
};
