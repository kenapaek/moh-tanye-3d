# Procedural SFX bed for "Durian & Sawit" (12 shots with Raub hook scene, unhurried Malay slang VO)
import numpy as np
from dsp import SR, TAU, ns, tt, rng, hp, bp, colored, fades, place, pan, modal
from instruments import glock, vibes, brass, m2f
from timeline import (
    TOTAL_S,
    TUNNEL_START_T,
    ORCHARD_START_T,
    QR_SCAN_T,
    VAULT_LOCK_T,
    PALM_START_T,
    EUDR_SLAM_T,
    SAT_START_T,
    ALERT_PING_T,
    CERT_START_T,
    XRAY_START_T,
    XRAY_STAMP_T,
    PORT_START_T,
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


def qr_beep_and_shimmer(seed=3):
    t = tt(0.55)
    beep = np.sin(TAU * 1760 * t) * np.exp(-t / 0.08) * 0.45
    shimmer = glock(m2f(84), 0.7, rng(seed), 0.55)[: len(t)] * 0.5 + glock(m2f(91), 0.6, rng(seed + 1), 0.55)[: len(t)] * 0.45
    return fades(beep + shimmer, 0.002, 0.08)


def radar_ping():
    t = tt(0.65)
    p1 = np.sin(TAU * 1320 * t) * np.exp(-t / 0.16) * 0.5
    p2 = np.sin(TAU * 1760 * np.maximum(0, t - 0.14)) * np.exp(-np.maximum(0, t - 0.14) / 0.18) * (t >= 0.14) * 0.5
    return fades(p1 + p2, 0.002, 0.08)


def whoosh(dur=0.35, f_lo=300, f_hi=1800, seed=5):
    r = rng(seed)
    n = ns(dur)
    env = np.sin(np.pi * np.linspace(0, 1, n)) ** 1.4
    nz = bp(colored(n, r, slope=-1.0), f_lo, f_hi, 2)
    return fades(nz * env * 0.8, 0.01, 0.05)


def build_sfx():
    mix = np.zeros((2, ns(TOTAL_S)), dtype=float)
    r = rng(101)

    # Hook intro pop
    place(mix, pan(glock(m2f(79), 0.45, r, 0.5) * 0.4, 0.0), 0.35)
    # Tunnel footsteps
    for k, dt in enumerate([0.8, 1.5, 2.2, 2.9, 3.6]):
        step_t = TUNNEL_START_T + dt
        place(mix, pan(thud(0.14, 150, 70, 10 + k) * 0.35, -0.2 + 0.1 * (dt - 0.8)), step_t)
    place(mix, pan(vibes(m2f(79), 0.5, r, 0.45) * 0.5, -0.25), ORCHARD_START_T + 0.1)
    place(mix, pan(qr_beep_and_shimmer(20) * 0.75, 0.1), QR_SCAN_T)
    for k in range(3):
        place(mix, pan(glock(m2f(84 + k * 4), 0.5, r, 0.45) * 0.35, 0.15 * (k - 1)), QR_SCAN_T + 0.3 + k * 0.25)
    place(mix, pan(metallic_lock(31) * 0.9, 0.0), VAULT_LOCK_T)
    place(mix, pan(thud(0.25, 95, 38, 32) * 0.7, 0.0), VAULT_LOCK_T + 0.02)
    place(mix, pan(vibes(m2f(72), 0.6, r, 0.6) * 0.45, -0.1), PALM_START_T + 0.1)
    place(mix, pan(thud(0.45, 105, 34, 41) * 1.0, 0.0), EUDR_SLAM_T)
    place(mix, pan(metallic_lock(42) * 0.65, 0.05), EUDR_SLAM_T + 0.03)
    place(mix, pan(whoosh(0.55, 250, 1600, 51) * 0.5, 0.0), SAT_START_T)
    place(mix, pan(radar_ping() * 0.8, 0.15), ALERT_PING_T)
    place(mix, pan(radar_ping() * 0.55, 0.15), ALERT_PING_T + 1.0)
    for k, note in enumerate([72, 76, 79, 84]):
        place(mix, pan(glock(m2f(note), 0.6, r, 0.6) * 0.45, -0.2 + k * 0.15), CERT_START_T + 0.2 + k * 0.12)
    place(mix, pan(whoosh(0.45, 500, 2800, 71) * 0.45, 0.0), XRAY_START_T + 0.6)
    place(mix, pan(qr_beep_and_shimmer(72) * 0.8, 0.0), XRAY_STAMP_T)
    place(mix, pan(thud(0.25, 110, 45, 73) * 0.75, 0.0), XRAY_STAMP_T + 0.02)
    place(mix, pan(brass(m2f(60), 0.45, 0.7, r, "stab") * 0.4, -0.2), PORT_START_T + 0.1)
    place(mix, pan(brass(m2f(67), 0.45, 0.7, r, "stab") * 0.4, 0.2), PORT_START_T + 0.1)

    return mix
