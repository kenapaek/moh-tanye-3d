# Continuous upbeat Malaysian groove score for Episode 2: "Kenapa Petrol RON95 Murah?"
import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent))

import numpy as np
from dsp import SR, ns, rng, place, pan, lp
from instruments import brass, glock, vibes, m2f
from timeline import TOTAL_S, VAULT_START_T, BUDI_START_T, HIGHWAY_START_T


def snare_hit(vel=0.5, seed=1):
    r = rng(seed)
    n = ns(0.14)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.025) * 0.4
    snare = lp(r.standard_normal(n), 4500) * np.exp(-t / 0.05) * 0.65
    return (body + snare) * vel


def build_music():
    mix = np.zeros((2, ns(TOTAL_S)), dtype=float)
    r = rng(404)
    bpm = 114.0
    beat = 60.0 / bpm

    # Warm, driving D-major / B-minor / G-major / A-major progression
    prog = [
        (50, [62, 66, 69, 74]),
        (47, [59, 62, 66, 71]),
        (43, [59, 62, 67, 71]),
        (45, [61, 64, 69, 73]),
    ]
    melody = [74, 76, 78, 74, 81, 78, 76, 74, 71, 74, 76, 78, 76, 74, 73, 69]

    total_beats = int(TOTAL_S / beat)
    for b in range(total_beats):
        t0 = b * beat
        if t0 > TOTAL_S - 0.5:
            break
        bar = (b // 4) % len(prog)
        in_bar = b % 4
        bass_midi, chord = prog[bar]
        reflective = VAULT_START_T <= t0 < BUDI_START_T
        golden = t0 >= HIGHWAY_START_T

        if in_bar in (0, 2):
            f_bass = m2f(bass_midi if in_bar == 0 else bass_midi + 7)
            note = brass(f_bass, beat * 0.72, 0.52 if reflective else 0.68, r, "soft" if (reflective or golden) else "tuba")
            place(mix, pan(note * 0.34, 0.0), t0)

        if in_bar in (1, 3):
            for idx, cm in enumerate(chord[:3]):
                v = vibes(m2f(cm), beat * 0.65, r, 0.45)
                place(mix, pan(v * (0.24 if reflective else 0.20), -0.32 + idx * 0.32), t0)

        if not reflective:
            if in_bar in (1, 3):
                place(mix, pan(snare_hit(0.40, b + 1) * 0.32, 0.1), t0)
            else:
                place(mix, pan(snare_hit(0.18, b + 500) * 0.18, -0.1), t0 + beat * 0.5)

        m_note = melody[b % len(melody)]
        if reflective or golden:
            m = vibes(m2f(m_note + 12), beat * 0.85, r, 0.65)
            place(mix, pan(m * 0.22, 0.16 * np.sin(b * 0.6)), t0)
        else:
            m = glock(m2f(m_note + 12), 0.5, r, 0.52)
            place(mix, pan(m * 0.17, 0.20 * np.sin(b * 0.7)), t0)

    return mix
