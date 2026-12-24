from faster_whisper import WhisperModel
from report import build_report

def transcribe_audio(file_path):
    model = WhisperModel("base.en", device="cpu", compute_type="int8")

    segments, info = model.transcribe(file_path, language="en")

    return " ".join(segment.text.strip() for segment in segments)


if __name__ == "__main__":
    transcript = transcribe_audio("Recording.m4a")
    report = build_report(transcript)

    print(transcript)
    print(report)