import re
import csv
import io


def extract_visits(transcript):
    match = re.search(r"(\d+)\s+visits\b", transcript)
    return int(match.group(1)) if match else None


transcript = "We had 16 visits and 3 volunteers. Next action: Confirm equipment."

def extract_volunteers(transcript):
    match = re.search(r"(\d+)\s+volunteers\b", transcript)
    return int(match.group(1)) if match else None
def extract_follow_up(transcript):
    match = re.search(r"\bnext action\b\s*[:.,-]?\s*(.+)", transcript, re.IGNORECASE)
    return match.group(1).strip() if match else None
def build_report(transcript):
    return {
        "visits": extract_visits(transcript),
        "volunteers": extract_volunteers(transcript),
         "follow_up": extract_follow_up(transcript)
    }
def export_csv(report, filename):
    with open(filename, "w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=report.keys())
        writer.writeheader()
        writer.writerow(report)
def generate_csv(report):
    output = io.StringIO()

    writer = csv.DictWriter(output, fieldnames=report.keys())
    writer.writeheader()
    writer.writerow(report)

    return output.getvalue()     

if __name__ == "__main__":
    transcript = "We had 16 visits and 3 volunteers. Next action: Confirm equipment."
    report = build_report(transcript)
    print(report)
    print(generate_csv(report))
    export_csv(report, "activity_report.csv")