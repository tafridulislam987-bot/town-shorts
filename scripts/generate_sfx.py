"""Generate a subtle procedural SFX bed synced to voice timings.

Reads voice/timings.json (or out/timings.json) and the voice wav duration, then
writes out/sfx.wav containing a low night-ambient hum, door/creak and wet-squelch
bursts, heavy stomp thuds, and a gentle morning ambience near the end. All cues
are placed from word timestamps so they stay aligned with the narration.
"""

import json
import math
import os
import struct
import sys
import wave
from pathlib import Path

SR = 48000


def read_timings(path: str):
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    return data.get("words", [])


def wav_duration(path: str):
    with wave.open(path, "rb") as w:
        frames = w.getnframes()
        rate = w.getframerate()
        return frames / float(rate), rate


def find_word_times(words, targets):
    out = []
    for w in words:
        text = (w.get("word") or "").lower().strip(".,!?;:'\"")
        if text in targets:
            out.append((w["start"], w.get("end", w["start"])))
    return out


def add_tone(buf, start_s, dur, freq, amp, decay=8.0):
    start = int(start_s * SR)
    n = int(dur * SR)
    for i in range(n):
        idx = start + i
        if idx < 0 or idx >= len(buf):
            continue
        t = i / SR
        env = math.exp(-decay * t)
        buf[idx] += amp * env * math.sin(2 * math.pi * freq * (start_s + t))


def add_noise_burst(buf, start_s, dur, amp, decay=12.0, seed=1):
    start = int(start_s * SR)
    n = int(dur * SR)
    state = seed
    for i in range(n):
        idx = start + i
        if idx < 0 or idx >= len(buf):
            continue
        t = i / SR
        state = (state * 1103515245 + 12345) & 0x7FFFFFFF
        noise = (state / 0x7FFFFFFF) * 2 - 1
        env = math.exp(-decay * t)
        buf[idx] += amp * env * noise


def main():
    timings_path = sys.argv[1] if len(sys.argv) > 1 else "voice/timings.json"
    voice_path = sys.argv[2] if len(sys.argv) > 2 else "voice/voice.wav"
    out_path = sys.argv[3] if len(sys.argv) > 3 else "out/sfx.wav"

    words = read_timings(timings_path)
    dur, _ = wav_duration(voice_path)
    total = int((dur + 2.0) * SR)
    buf = [0.0] * total

    # Night ambient hum throughout.
    for i in range(total):
        t = i / SR
        buf[i] += 0.018 * math.sin(2 * math.pi * 55 * t)
        buf[i] += 0.010 * math.sin(2 * math.pi * 110 * t)
        buf[i] += 0.006 * math.sin(2 * math.pi * 82.5 * t + 0.3 * math.sin(0.05 * t))

    # Door knob / creak cues.
    for s, e in find_word_times(words, {"turned", "creaked", "knob", "door"}):
        add_noise_burst(buf, s, 0.35, 0.18, decay=6.0, seed=7)
        add_tone(buf, s, 0.4, 320, 0.08, decay=5.0)

    # Wet squelch cue.
    for s, e in find_word_times(words, {"squelch"}):
        add_noise_burst(buf, s, 0.25, 0.25, decay=10.0, seed=13)
        add_tone(buf, s, 0.2, 180, 0.12, decay=8.0)

    # Heavy stomp / thump cues.
    for s, e in find_word_times(words, {"stomp", "thump", "shook", "boots"}):
        add_tone(buf, s, 0.18, 48, 0.35, decay=6.0)
        add_tone(buf, s, 0.12, 96, 0.18, decay=8.0)
        add_noise_burst(buf, s, 0.12, 0.12, decay=14.0, seed=3)

    # Footstep thumps for "footprints"/"footsteps".
    for s, e in find_word_times(words, {"footprints", "footsteps"}):
        add_tone(buf, s, 0.1, 70, 0.12, decay=10.0)

    # Morning ambience in the last 8 seconds: gentle high chirps.
    morning_start = max(0.0, dur - 8.0)
    for k in range(6):
        ts = morning_start + k * 1.1
        add_tone(buf, ts, 0.12, 880 + k * 120, 0.06, decay=12.0)
        add_tone(buf, ts + 0.18, 0.08, 1320 + k * 90, 0.04, decay=14.0)

    # Soft limiter / normalize.
    peak = max(abs(x) for x in buf) or 1.0
    scale = 0.5 / peak
    buf = [x * scale for x in buf]

    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    with wave.open(out_path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        for x in buf:
            val = int(max(-32767, min(32767, x * 32767)))
            w.writeframes(struct.pack("<h", val))
    print(f"Wrote {out_path}: {len(buf)/SR:.2f}s")


if __name__ == "__main__":
    main()
