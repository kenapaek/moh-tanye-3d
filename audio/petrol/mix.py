# Mix VO + procedural music + procedural SFX -> audio/petrol/mix.wav at -15 LUFS, true peak <= -1.2 dBTP
import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent))

import numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from dsp import SR, ns, dbg, read_wav, write_wav, integrated, true_peak, hp, shelf, fades
from timeline import TOTAL_S, VO_PATH, OUT_WAV
from sfx import build_sfx
from music import build_music


def main():
    n = ns(TOTAL_S)
    vo, sr_vo = read_wav(VO_PATH)
    if sr_vo != SR:
        from math import gcd
        from scipy.signal import resample_poly
        g = gcd(SR, sr_vo)
        vo = resample_poly(vo, SR // g, sr_vo // g, axis=1)
    if vo.shape[0] == 1:
        vo = np.vstack([vo, vo])
    elif vo.shape[0] > 2:
        vo = vo[:2]

    vo_pad = np.zeros((2, n), dtype=float)
    L = min(n, vo.shape[1])
    vo_pad[:, :L] = vo[:, :L]
    vo_pad = hp(vo_pad, 80.0, 2)
    vo_pad = shelf(vo_pad, 3500.0, 1.5, kind="high")

    vo_mono = np.max(np.abs(vo_pad), axis=0)
    env = maximum_filter1d(vo_mono, size=int(0.18 * SR))
    env = uniform_filter1d(env, size=int(0.25 * SR))
    duck = 1.0 - 0.62 * np.clip(env / (np.percentile(vo_mono, 95) + 1e-6), 0.0, 1.0)

    music = build_music() * duck
    sfx = build_sfx()

    mix = vo_pad * 1.15 + music * 0.42 + sfx * 0.68
    mix = fades(mix, 0.02, 0.35)

    cur_lufs = integrated(mix)
    mix *= dbg(-15.0 - cur_lufs)
    ceil = dbg(-1.5)
    over = np.abs(mix) > ceil
    if np.any(over):
        mix = np.where(over, np.sign(mix) * (ceil + 0.1 * np.tanh((np.abs(mix) - ceil) / 0.1)), mix)
    mix *= dbg(-15.0 - integrated(mix))
    tp = true_peak(mix)
    if tp > -1.2:
        mix *= dbg(-1.2 - tp)

    write_wav(OUT_WAV, mix, bits=24)
    print(f"Wrote {OUT_WAV}: {integrated(mix):.2f} LUFS, true_peak={true_peak(mix):.2f} dBTP")


if __name__ == "__main__":
    main()
