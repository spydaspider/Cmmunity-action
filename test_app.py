from fastapi.testclient import TestClient
from app import app

client = TestClient(app)


def test_export_requires_review():
    response = client.post("/reports/export", json={
        "report": {
            "visits": 15,
            "volunteers": 3,
            "follow_up": "Confirm equipment."
        },
        "reviewed": False
    })
    assert response.status_code == 400
def test_export_preserves_corrected_report():
    response = client.post("/reports/export", json={
        "report": {
            "visits": 15,
            "volunteers": 3,
            "follow_up": "Confirm equipment."
        },
        "reviewed": True
    })

    assert response.status_code == 200
    assert "15,3,Confirm equipment." in response.text
    assert "attachment" in response.headers["content-disposition"]