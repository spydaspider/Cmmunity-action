import re
import csv
import io


def extract_activity_name(transcript):
    match = re.search(
        r"\bactivity name\b\s*[:.,-]?\s*([^,.!?\n]+)",
        transcript,
        re.IGNORECASE
    )

    if match:
        name = match.group(1).strip()
        return name if len(name) <= 120 else None

    first_phrase = re.split(
        r"[,.!?\n]", transcript, maxsplit=1
    )[0].strip()

    if (
        2 <= len(first_phrase.split()) <= 10
        and len(first_phrase) <= 120
        and not re.search(
            r"\d|\b(we|today|visits|volunteers|next action)\b",
            first_phrase,
            re.IGNORECASE
        )
    ):
        return first_phrase

    return None


def extract_visits(transcript):
    match = re.search(r"(\d+)\s+visits\b", transcript)
    return int(match.group(1)) if match else None


def extract_volunteers(transcript):
    match = re.search(r"(\d+)\s+volunteers\b", transcript)
    return int(match.group(1)) if match else None


def extract_follow_up(transcript):
    match = re.search(
        r"\bnext action\b\s*[:.,-]?\s*(.+)",
        transcript,
        re.IGNORECASE
    )
    return match.group(1).strip() if match else None

def extract_volunteer_hours(transcript):
    match = re.search(
        r"\b(\d+(?:\.\d+)?)\s+volunteer\s+hours?\b",
        transcript,
        re.IGNORECASE
    )
    return float(match.group(1)) if match else None

def extract_section(transcript, label):
    pattern = (
        rf"\b{re.escape(label)}\b\s*[:.,-]?\s*"
        r"(.*?)(?=\b(?:activity summary|outcome|next action)\b|$)"
    )
    match = re.search(pattern, transcript, re.IGNORECASE | re.DOTALL)
    return match.group(1).strip() or None if match else None
def build_report(transcript):
    return {
        "visits": extract_visits(transcript),
        "volunteers": extract_volunteers(transcript),
        "follow_up": extract_follow_up(transcript),
        "activity_name": extract_activity_name(transcript),
        "volunteer_hours": extract_volunteer_hours(transcript),
        "activity_summary": extract_section(transcript, "activity summary"),
        "outcome": extract_section(transcript, "outcome"),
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

def generate_monthly_csv(reports):
    output = io.StringIO()

    fields = [
    "activity_date",
    "activity_name",
    "visits",
    "volunteers",
    "volunteer_hours",
    "follow_up"
]

    writer = csv.DictWriter(output, fieldnames=fields)
    writer.writeheader()

    for report in reports:
        row = {field: report.get(field) for field in fields}

        # Prevent spreadsheet formula injection
        for field, value in row.items():
            if isinstance(value, str) and value.lstrip().startswith(
                ("=", "+", "-", "@")
            ):
                row[field] = "'" + value

        writer.writerow(row)

    return output.getvalue()


if __name__ == "__main__":
    transcript = (
        "Food distribution event. "
        "We had 24 visits and 6 volunteers. "
        "We recorded 18.5 volunteer hours. "
        "Activity summary: Distributed food parcels to local residents. "
        "Outcome: 12 families received enough food for the weekend. "
        "Next action: Order more food."
    )
    report = build_report(transcript)
    print(report)
    print(generate_csv(report))