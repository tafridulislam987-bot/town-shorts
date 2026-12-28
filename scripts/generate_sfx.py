"""Generate a procedural SFX bed synced to voice timings.

Reads a timings JSON file (faster-whisper word timestamps) and the voice wav
duration, then writes out/sfx.wav. The bed contains soft night ambience, heavy
boot thumps, a door creak, a wet squelch, a heavy stomp and quiet morning
ambience near the end. All cues are placed from word timestamps so they stay
aligned with the narration.

Works with the Python standard library only, but uses numpy when available for
faster ambient generation. Output sample rate matches the voice wav so FFmpeg can
mix the two tracks without resampling.
"""

import json
import math
import struct
import sys
import wave
from pathlib import Path

try:
    import numpy as np

    HAS_NUMPY = True
except Exception:
    np = None
    HAS_NUMPY = False


def read_timings(path):
    if not path or not Path(path).is_file():
        return []
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except (OSError, ValueError):
        return []
    return data.get("words", []) or []


def wav_info(path):
    with wave.open(path, "rb") as w:
        return w.getnframes(), w.getframerate(), w.getsampwidth(), w.getnchannels()


def find_word_times(words, targets):
    out = []
    for w in words:
        text = (w.get("word") or "").lower().strip(".,!?;:'\"")
        if text in targets:
            s = float(w.get("start", 0.0))
            e = float(w.get("end", s))
            out.append((s, e))
    return out


def add_tone(buf, start_s, dur, freq, amp, decay=8.0, sr=48000):
    start = int(start_s * sr)
    n = int(dur * sr)
    length = len(buf)
    for i in range(n):
        idx = start + i
        if idx < 0 or idx >= length:
            continue
        t = i / sr
        env = math.exp(-decay * t)
        buf[idx] += amp * env * math.sin(2.0 * math.pi * freq * (start_s + t))


def add_noise_burst(buf, start_s, dur, amp, decay=12.0, seed=1, sr=48000):
    start = int(start_s * sr)
    n = int(dur * sr)
    length = len(buf)
    state = seed
    for i in range(n):
        idx = start + i
        if idx < 0 or idx >= length:
            continue
        t = i / sr
        state = (state * 1103515245 + 12345) & 0x7FFFFFFF
        noise = (state / 0x7FFFFFFF) * 2.0 - 1.0
        env = math.exp(-decay * t)
        buf[idx] += amp * env * noise


def add_thump(buf, start_s, sr=48000):
    add_tone(buf, start_s, 0.22, 42, 0.42, decay=5.0, sr=sr)
    add_tone(buf, start_s, 0.14, 84, 0.22, decay=7.0, sr=sr)
    add_tone(buf, start_s, 0.08, 168, 0.10, decay=10.0, sr=sr)
    add_noise_burst(buf, start_s, 0.10, 0.16, decay=16.0, seed=3, sr=sr)


def add_door_creak(buf, start_s, sr=48000):
    add_tone(buf, start_s, 0.5, 260, 0.10, decay=3.0, sr=sr)
    add_tone(buf, start_s, 0.5, 390, 0.07, decay=3.5, sr=sr)
    add_tone(buf, start_s, 0.4, 520, 0.05, decay=4.0, sr=sr)
    add_noise_burst(buf, start_s, 0.45, 0.14, decay=4.0, seed=7, sr=sr)


def add_squelch(buf, start_s, sr=48000):
    add_tone(buf, start_s, 0.22, 150, 0.14, decay=6.0, sr=sr)
    add_tone(buf, start_s, 0.18, 95, 0.12, decay=7.0, sr=sr)
    add_noise_burst(buf, start_s, 0.25, 0.28, decay=9.0, seed=13, sr=sr)


def add_stomp(buf, start_s, sr=48000):
    add_thump(buf, start_s, sr=sr)
    add_tone(buf, start_s, 0.35, 36, 0.25, decay=3.5, sr=sr)
    add_noise_burst(buf, start_s, 0.15, 0.20, decay=12.0, seed=17, sr=sr)


def main():
    timings_path = sys.argv[1] if len(sys.argv) > 1 else "voice/timings.json"
    voice_path = sys.argv[2] if len(sys.argv) > 2 else "voice/voice.wav"
    out_path = sys.argv[3] if len(sys.argv) > 3 else "out/sfx.wav"

    words = read_timings(timings_path)

    dur = 10.0
    sr = 48000
    if Path(voice_path).is_file():
        try:
            frames, rate, _sw, _ch = wav_info(voice_path)
            dur = frames / float(rate)
            sr = int(rate)
        except Exception as exc:
            print("Could not read voice wav (%s); using defaults." % exc)

    total_seconds = dur + 2.0
    total = int(total_seconds * sr)

    if HAS_NUMPY:
        buf = np.zeros(total, dtype=np.float64)
    else:
        buf = [0.0] * total

    if HAS_NUMPY:
        t = np.arange(total, dtype=np.float64) / sr
        buf += 0.016 * np.sin(2.0 * math.pi * 55.0 * t)
        buf += 0.009 * np.sin(2.0 * math.pi * 110.0 * t)
        buf += 0.005 * np.sin(2.0 * math.pi * 82.5 * t + 0.3 * np.sin(0.05 * t))
        rng = np.random.default_rng(42)
        buf += 0.003 * rng.normal(size=total)
    else:
        for i in range(total):
            t = i / sr
            buf[i] += 0.016 * math.sin(2.0 * math.pi * 55.0 * t)
            buf[i] += 0.009 * math.sin(2.0 * math.pi * 110.0 * t)
            buf[i] += 0.005 * math.sin(2.0 * math.pi * 82.5 * t + 0.3 * math.sin(0.05 * t))

    for s, _e in find_word_times(words, {"boots", "footprints", "footsteps", "thump", "heavy"}):
        add_thump(buf, s, sr=sr)

    for s, _e in find_word_times(words, {"door", "knob", "turned", "creaked", "open", "creak"}):
        add_door_creak(buf, s, sr=sr)

    for s, _e in find_word_times(words, {"squelch", "wet"}):
        add_squelch(buf, s, sr=sr)

    for s, _e in find_word_times(words, {"stomp", "shook", "echoed", "threshold", "slammed"}):
        add_stomp(buf, s, sr=sr)

    for s, _e in find_word_times(words, {"walking", "walked", "paced", "dragging"}):
        add_thump(buf, s, sr=sr)

    morning_start = max(0.0, dur - 8.0)
    for k in range(7):
        ts = morning_start + k * 1.05
        add_tone(buf, ts, 0.14, 880 + k * 110, 0.05, decay=13.0, sr=sr)
        add_tone(buf, ts + 0.2, 0.10, 1320 + k * 80, 0.035, decay=15.0, sr=sr)
        add_tone(buf, ts + 0.38, 0.08, 1760 + k * 60, 0.025, decay=17.0, sr=sr)

    if HAS_NUMPY:
        peak = float(np.max(np.abs(buf))) if buf.size else 1.0
    else:
        peak = max((abs(x) for x in buf), default=1.0)
    if peak <= 0:
        peak = 1.0
    scale = 0.55 / peak
    if HAS_NUMPY:
        buf = buf * scale
    else:
        buf = [x * scale for x in buf]

    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    with wave.open(out_path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        for x in buf:
            val = int(max(-32767, min(32767, x * 32767)))
            w.writeframes(struct.pack("<h", val))
    print("Wrote %s: %.2fs at %d Hz (%s)" % (out_path, len(buf) / sr, sr, "numpy" if HAS_NUMPY else "stdlib"))


if __name__ == "__main__":
    main()
