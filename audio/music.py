# Original upbeat Malaysian folk-march / joget-inspired score for "Moh Tanyer: Durian & Sawit"
import numpy as np
from dsp import SR, ns, rng, place, pan, lp
from instruments import brass, glock, vibes, m2f
from timeline import TOTAL_S, SAT_START_T, XRAY_STAMP_T


def snare_hit(vel=0.5, seed=1):
    r = rng(seed)
    n = ns(0.14)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.025) * 0.4
    snare = lp(r.standard_normal(n), 4500) * np.exp(-t / 0.05) * 0.65
    return (body + snare) * vel


def build_music():
    mix = np.zeros((2, ns(TOTAL_S)), dtype=float)
    r = rng(202)
    bpm = 116.0
    beat = 60.0 / bpm

    prog = [
        (48, [60, 64, 67, 72]),
        (43, [59, 62, 67, 71]),
        (45, [60, 64, 69, 72]),
        (41, [60, 65, 69, 72]),
    ]
    melody = [72, 74, 76, 72, 79, 76, 74, 72, 69, 72, 74, 76, 74, 72, 71, 67]

    total_beats = int(TOTAL_S / beat)
    for b in range(total_beats):
        t0 = b * beat
        if t0 > TOTAL_S - 0.6:
            break
        bar = (b // 4) % len(prog)
        in_bar = b % 4
        bass_midi, chord = prog[bar]
        golden = SAT_START_T <= t0 < XRAY_STAMP_T

        if in_bar in (0, 2):
            f_bass = m2f(bass_midi if in_bar == 0 else bass_midi + 7)
            note = brass(f_bass, beat * 0.7, 0.55 if golden else 0.7, r, "soft" if golden else "tuba")
            place(mix, pan(note * 0.36, 0.0), t0)

        if in_bar in (1, 3):
            for idx, cm in enumerate(chord[:3]):
                v = vibes(m2f(cm), beat * 0.6, r, 0.45)
                place(mix, pan(v * (0.24 if golden else 0.2), -0.35 + idx * 0.35), t0)

        if not golden:
            if in_bar in (1, 3):
                place(mix, pan(snare_hit(0.42, b + 1) * 0.35, 0.1), t0)
            else:
                place(mix, pan(snare_hit(0.2, b + 500) * 0.2, -0.1), t0 + beat * 0.5)

        m_note = melody[b % len(melody)]
        if golden:
            m = vibes(m2f(m_note + 12), beat * 0.85, r, 0.7)
            place(mix, pan(m * 0.22, 0.18 * np.sin(b * 0.6)), t0)
        else:
            m = glock(m2f(m_note + 12), 0.5, r, 0.55)
            place(mix, pan(m * 0.18, 0.22 * np.sin(b * 0.7)), t0)

    return mix
