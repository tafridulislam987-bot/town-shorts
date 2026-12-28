"""Generate a zero-shot cloned voice track and word timings.

Loads Sopro V2 Turbo once, synthesizes each line in voice_lines.json separately
using Umbrella.mp3 as the reference clip, stitches the lines with the requested
pauseAfter silence gaps into out/voice_raw.wav, speeds the result up with FFmpeg
atempo=1.12 into out/voice.wav (pitch-preserving), then runs faster-whisper
(small, CPU) on the sped-up out/voice.wav to write word-by-word timestamps to
out/timings.json.
"""

import json
import subprocess
import sys
from pathlib import Path

import torch

REF_CANDIDATES = ["Umbrella.mp3", "public/audio/Umbrella.mp3"]


def find_ref_audio() -> str:
    for candidate in REF_CANDIDATES:
        if Path(candidate).is_file():
            return candidate
    raise FileNotFoundError(
        "Reference clip not found. Expected Umbrella.mp3 in repo root or "
        "public/audio/Umbrella.mp3."
    )


def audio_duration(path: str) -> float:
    result = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            path,
        ],
        text=True,
    ).strip()
    return float(result)


def trim_reference(src: str, dst: str = "out/ref_15s.wav") -> str:
    Path("out").mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-ss",
            "0",
            "-t",
            "15",
            "-i",
            src,
            "-ar",
            "24000",
            "-ac",
            "1",
            dst,
        ],
        check=True,
    )
    return dst


def main() -> None:
    Path("out").mkdir(parents=True, exist_ok=True)

    ref_path = find_ref_audio()
    duration = audio_duration(ref_path)
    if duration > 20.0:
        print(f"Reference clip is {duration:.2f}s (>20s); trimming to 15s.")
        ref_for_tts = trim_reference(ref_path)
    else:
        ref_for_tts = ref_path
    print(f"Using reference audio: {ref_for_tts}")

    from sopro import SoproTTS

    tts = SoproTTS.from_pretrained(
        "samuel-vitorino/sopro-v2-turbo", device="cpu"
    )

    with open("voice_lines.json", "r", encoding="utf-8") as f:
        lines = json.load(f)

    parts = []
    sample_rate = tts.sample_rate
    for entry in lines:
        text = entry["text"]
        pause_after = float(entry.get("pauseAfter", 0.0) or 0.0)
        print(f"Synthesizing: {text!r}")
        wav = tts.synthesize(text, ref_audio_path=ref_for_tts, lang="en", steps=8)
        wav = wav.detach().cpu()
        parts.append(wav)
        if pause_after > 0:
            silence = torch.zeros(int(round(pause_after * sample_rate)))
            parts.append(silence)

    if not parts:
        raise RuntimeError("No audio generated from voice_lines.json")

    final_wav = torch.cat(parts)
    raw_path = "out/voice_raw.wav"
    tts.save_wav(raw_path, final_wav)
    print(f"Wrote {raw_path} ({final_wav.shape[-1] / sample_rate:.2f}s)")

    # Speed up pacing for Shorts (pitch-preserving).
    out_path = "out/voice.wav"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            raw_path,
            "-filter:a",
            "atempo=1.12",
            out_path,
        ],
        check=True,
    )
    print(f"Wrote {out_path}")

    # Word-by-word timestamps via faster-whisper on the sped-up audio.
    from faster_whisper import WhisperModel

    whisper = WhisperModel("small", device="cpu", compute_type="int8")
    segments, info = whisper.transcribe(out_path, word_timestamps=True)

    words = []
    for segment in segments:
        for w in segment.words or []:
            words.append(
                {
                    "word": (w.word or "").strip(),
                    "start": float(w.start),
                    "end": float(w.end),
                    "probability": float(w.probability),
                }
            )

    timings = {
        "words": words,
        "language": info.language,
        "language_probability": float(info.language_probability),
    }
    with open("out/timings.json", "w", encoding="utf-8") as f:
        json.dump(timings, f, indent=2)
    print(f"Wrote out/timings.json ({len(words)} words)")


if __name__ == "__main__":
    main()
