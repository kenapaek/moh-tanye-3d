import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FPS } from "./story";

export type SubCue = { a: number; b: number; text: string };

// Synced directly to audio/petrol/vo.wav speech segments
export const SUBTITLES: SubCue[] = [
  { a: 0.02, b: 3.95, text: "Isi penuh tangki kereta di Malaysia cuma sekitar RM70." },
  { a: 4.25, b: 6.60, text: "Tapi kalau memandu ke Thailand atau Singapura," },
  { a: 6.75, b: 9.25, text: "bil yang sama boleh cecah RM200 lebih!" },

  { a: 9.80, b: 14.60, text: "Ramai sangka petrol RON95 kita murah sebab ada pelantar minyak sendiri." },
  { a: 14.95, b: 16.80, text: "Tapi betul ke macam tu jawapannya?" },

  { a: 17.30, b: 19.20, text: "Sebenarnya tidak semudah itu." },
  { a: 19.45, b: 23.80, text: "Minyak mentah Malaysia jenis berkualiti tinggi yang kita eksport mahal," },
  { a: 24.00, b: 27.45, text: "manakala bahan api domestik masih terikat harga pasaran dunia." },

  { a: 28.05, b: 31.55, text: "Di bawah Mekanisme Penetapan Harga Automatik (APM)," },
  { a: 31.78, b: 38.95, text: "harga sebenar petrol tanpa bantuan kerajaan ialah sekitar RM3.80 – RM4.50 seliter!" },

  { a: 39.60, b: 43.10, text: "Jadi macam mana kita masih dapat harga RM1.99 seliter?" },
  { a: 43.55, b: 45.45, text: "Bayangkan harga kopi RM4.00—" },
  { a: 45.70, b: 47.20, text: "anda cuma bayar RM2.00," },
  { a: 47.40, b: 49.85, text: "selebihnya kerajaan tolong bayarkan terus di kaunter." },

  { a: 50.32, b: 51.60, text: "Bukan kecil jumlahnya." },
  { a: 51.80, b: 58.05, text: "Untuk kekalkan RON95, kerajaan tanggung subsidi hampir RM40 bilion setahun—" },
  { a: 58.40, b: 61.10, text: "lebih murah daripada kebanyakan negara pengeluar minyak Arab!" },

  { a: 61.88, b: 65.00, text: "Tapi dulu, subsidi pukal ini ada satu kelemahan besar." },
  { a: 65.28, b: 71.80, text: "Kenderaan asing, penyeludup sempadan & golongan kaya turut nikmati harga murah." },

  { a: 72.38, b: 76.35, text: "Sebab itu sistem subsidi bersasar BUDI95 diperkenalkan." },
  { a: 76.75, b: 84.35, text: "Rakyat 16 tahun ke atas hanya sahkan MyKad untuk kekal dapat RM1.99 seliter." },

  { a: 84.80, b: 88.10, text: "Setiap warganegara diberi kuota sehingga 300 liter sebulan," },
  { a: 88.32, b: 92.85, text: "cukup untuk hampir 99% pemandu harian sebelum harga pasaran dikenakan." },

  { a: 93.40, b: 96.15, text: "Dengan menyekat ketirisan kepada bukan warganegara," },
  { a: 96.35, b: 102.65, text: "kerajaan jimat RM2.5 hingga RM4 bilion setahun untuk disalurkan kepada rakyat." },

  { a: 103.18, b: 107.65, text: "Jadi harga murah di pam bukan sekadar sebab kita ada minyak di dasar laut," },
  { a: 107.92, b: 111.55, text: "tapi hasil pelaburan subsidi berbilion ringgit setiap tahun." },
  { a: 111.78, b: 113.70, text: "Sekarang dah tahu—kongsi fakta ini!" },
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
