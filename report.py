import re


def extract_visits(transcript):
    match = re.search(r"(\d+)\s+visits\b", transcript)
    return int(match.group(1)) if match else None


transcript = "We had 16 visits and 3 volunteers."

def extract_volunteers(transcript):
    match = re.search(r"(\d+)\s+volunteers\b", transcript)
    return int(match.group(1)) if match else None
def build_report(transcript):
    return {
        "visits": extract_visits(transcript),
        "volunteers": extract_volunteers(transcript)
    }

print(build_report(transcript))