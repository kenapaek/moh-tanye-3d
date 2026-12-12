# Procedural SFX bed for Episode 2: "Kenapa Petrol RON95 Murah?"
import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent))

import numpy as np
from dsp import SR, TAU, ns, tt, rng, hp, bp, colored, fades, place, pan, modal
from instruments import glock, vibes, m2f
from timeline import (
    TOTAL_S,
    RIG_START_T,
    TANKER_START_T,
    APM_START_T,
    KOPITIAM_START_T,
    KOPI_STAMP_T,
    VAULT_START_T,
    LEAK_START_T,
    LEAK_X_T,
    BUDI_START_T,
    MYKAD_TAP_T,
    QUOTA_START_T,
    SAVE_START_T,
    HIGHWAY_START_T,
    OUTRO_START_T,
)


def thud(dur=0.28, f0=110.0, f1=42.0, seed=1):
    r = rng(seed)
    t = tt(dur)
    freq = f1 + (f0 - f1) * np.exp(-t / 0.035)
    body = np.sin(TAU * np.cumsum(freq) / SR) * np.exp(-t / 0.08)
    crack = bp(r.standard_normal(len(t)), 400, 2600, 2) * np.exp(-t / 0.015) * 0.55
    return fades(body + crack, 0.001, 0.04)


def metallic_lock(seed=2):
    r = rng(seed)
    t = tt(0.38)
    y = modal(0.38, [(620, 1.0, 0.14), (1180, 0.65, 0.11), (2150, 0.4, 0.06)], r)
    click = hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.006) * 0.5
    return fades(y + click, 0.001, 0.05)


def card_chime(seed=3):
    t = tt(0.55)
    beep = np.sin(TAU * 1568 * t) * np.exp(-t / 0.08) * 0.42
    shimmer = glock(m2f(86), 0.7, rng(seed), 0.55)[: len(t)] * 0.48 + glock(m2f(93), 0.6, rng(seed + 1), 0.55)[: len(t)] * 0.42
    return fades(beep + shimmer, 0.002, 0.08)


def whoosh(dur=0.35, f_lo=300, f_hi=1800, seed=5):
    r = rng(seed)
    n = ns(dur)
    env = np.sin(np.pi * np.linspace(0, 1, n)) ** 1.4
    nz = bp(colored(n, r, slope=-1.0), f_lo, f_hi, 2)
    return fades(nz * env * 0.75, 0.01, 0.05)


def coin_clink(seed=7):
    r = rng(seed)
    return fades(modal(0.32, [(2200, 0.8, 0.09), (3400, 0.6, 0.07), (4900, 0.4, 0.05)], r), 0.001, 0.05)


def build_sfx():
    mix = np.zeros((2, ns(TOTAL_S)), dtype=float)
    r = rng(303)

    # Hook pump nozzle click & chime
    place(mix, pan(glock(m2f(81), 0.45, r, 0.5) * 0.38, 0.0), 0.25)
    place(mix, pan(metallic_lock(11) * 0.45, -0.15), 4.10)

    # Rig & Tanker transitions
    place(mix, pan(whoosh(0.45, 250, 1400, 12) * 0.55, 0.0), RIG_START_T)
    place(mix, pan(whoosh(0.55, 220, 1200, 13) * 0.55, -0.1), TANKER_START_T)

    # APM dial clicks
    place(mix, pan(whoosh(0.4, 300, 1600, 14) * 0.5, 0.0), APM_START_T)
    for k in range(4):
        place(mix, pan(coin_clink(20 + k) * 0.32, -0.15 + 0.1 * k), APM_START_T + 1.2 + k * 0.65)

    # Kopitiam counter + subsidy stamp
    place(mix, pan(vibes(m2f(74), 0.5, r, 0.45) * 0.45, -0.2), KOPITIAM_START_T + 0.1)
    place(mix, pan(thud(0.35, 115, 38, 25) * 0.9, 0.0), KOPI_STAMP_T)
    place(mix, pan(coin_clink(26) * 0.55, 0.1), KOPI_STAMP_T + 0.05)

    # RM40B vault heavy thud
    place(mix, pan(thud(0.42, 95, 34, 30) * 0.85, 0.0), VAULT_START_T + 0.1)
    for k in range(3):
        place(mix, pan(coin_clink(31 + k) * 0.45, 0.12 * (k - 1)), VAULT_START_T + 1.8 + k * 0.4)

    # Leak & Red X
    place(mix, pan(whoosh(0.4, 260, 1500, 40) * 0.5, 0.0), LEAK_START_T)
    place(mix, pan(thud(0.35, 105, 36, 41) * 0.85, 0.0), LEAK_X_T)

    # BUDI95 & MyKad tap
    place(mix, pan(whoosh(0.45, 320, 1800, 50) * 0.5, 0.0), BUDI_START_T)
    place(mix, pan(card_chime(55) * 0.85, 0.05), MYKAD_TAP_T)

    # 300L Quota & Savings
    place(mix, pan(vibes(m2f(81), 0.55, r, 0.5) * 0.45, 0.0), QUOTA_START_T + 0.1)
    place(mix, pan(metallic_lock(60) * 0.65, 0.0), SAVE_START_T + 0.35)
    place(mix, pan(glock(m2f(86), 0.55, r, 0.5) * 0.45, 0.1), SAVE_START_T + 0.6)

    # Highway payoff & Outro chime
    place(mix, pan(whoosh(0.5, 250, 1500, 70) * 0.45, 0.0), HIGHWAY_START_T)
    place(mix, pan(glock(m2f(86), 0.7, r, 0.55) * 0.45, 0.0), OUTRO_START_T + 0.15)
    place(mix, pan(glock(m2f(93), 0.7, r, 0.55) * 0.42, 0.15), OUTRO_START_T + 0.35)

    return mix
