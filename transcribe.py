from faster_whisper import WhisperModel
from report import build_report
from functools import lru_cache
@lru_cache(maxsize=1)
@lru_cache(maxsize=1)
@lru_cache(maxsize=1)
def get_model():
    return WhisperModel(
        "small.en",
        device="cpu",
        compute_type="int8"
    )
def transcribe_audio(file_path):
    model = get_model()
    segments, info = model.transcribe(file_path, language="en")

    return " ".join(segment.text.strip() for segment in segments)


if __name__ == "__main__":
    transcript = transcribe_audio("Recording.m4a")
    report = build_report(transcript)

    print(transcript)
    print(report)