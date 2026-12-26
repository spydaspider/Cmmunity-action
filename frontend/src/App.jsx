import { useState, useRef, useEffect, useCallback } from 'react';

function App() {
  const [audio, setAudio] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [error, setError] = useState('');
  const [recording, setRecording] = useState(false);
  const [starting, setStarting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState(null);
  const [reports, setReports] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState('');

  const recorderRef = useRef(null);
  const busy = recording || loading || starting || saving;
  const locked = saving || savedId !== null;

  // Audio playback
  useEffect(() => {
    if (!audio) {
      setAudioUrl('');
      return;
    }
    const url = URL.createObjectURL(audio);
    setAudioUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [audio]);

  // Load saved reports
  const loadReports = useCallback(async () => {
    try {
      const response = await fetch('/reports', {
        cache: 'no-store'
      });

      if (!response.ok) {
        throw new Error('Failed to load reports');
      }

      setReports(await response.json());
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  // Reset the current report
  function resetReport() {
    setResult(null);
    setReviewed(false);
    setSavedId(null);
  }

  // Start recording
  async function startRecording() {
    if (busy) return;

    let stream;
    setStarting(true);
    setError('');

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true
      });

      const recorder = new MediaRecorder(stream);
      const chunks = [];
      let failed = false;

      recorderRef.current = recorder;

      recorder.ondataavailable = event => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onerror = () => {
        failed = true;
        setError('Recording failed. Please try again.');
        stream.getTracks().forEach(track => track.stop());
        recorderRef.current = null;
        setRecording(false);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        recorderRef.current = null;
        setRecording(false);

        if (failed) return;

        if (!chunks.length) {
          setError('No audio was recorded.');
          return;
        }

        const type = recorder.mimeType;
        const extension = type.includes('mp4')
          ? 'm4a'
          : type.includes('ogg')
          ? 'ogg'
          : 'webm';

        setAudio(
          new File(chunks, `recording.${extension}`, { type })
        );

        resetReport();
      };

      recorder.start();
      setAudio(null);
      resetReport();
      setRecording(true);
    } catch (err) {
      stream?.getTracks().forEach(track => track.stop());
      setError('Unable to start recording: ' + err.message);
    } finally {
      setStarting(false);
    }
  }

  // Stop recording
  function stopRecording() {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    }
  }

  // Transcribe audio
  async function handleTranscribe() {
    if (!audio || busy) return;

    const formData = new FormData();
    formData.append('audio', audio);

    setLoading(true);
    setError('');
    resetReport();

    try {
      const response = await fetch('/reports/transcribe', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error('Transcription failed');
      }

      setResult(await response.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Edit the extracted report
  function updateReport(field, value) {
    if (locked) return;

    setReviewed(false);

    setResult(prev => prev ? ({
      ...prev,
      report: {
        ...prev.report,
        [field]: value
      }
    }) : prev);
  }

  // Save a reviewed report
  async function saveReport() {
    if (!result || !reviewed || busy || savedId !== null) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      const response = await fetch('/reports/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          report: result.report,
          reviewed
        })
      });

      if (!response.ok) {
        throw new Error('Failed to save report');
      }

      const data = await response.json();
      setSavedId(data.id);

      // Show the saved report if it falls outside the selected month.
      if (selectedMonth && !result.report.activity_date?.startsWith(selectedMonth + '-')) {
        setSelectedMonth('');
      }

      // Refresh the dashboard after saving.
      await loadReports();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Export the reviewed report
  async function exportReport() {
    if (!result || !reviewed || busy) return;

    setError('');

    try {
      const response = await fetch('/reports/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          report: result.report,
          reviewed
        })
      });

      if (!response.ok) {
        throw new Error('Failed to export report');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = 'activity_report.csv';

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  // Filter reports by the selected activity month
  const filteredReports = selectedMonth
    ? reports.filter(report =>
        report.activity_date?.startsWith(selectedMonth + '-')
      )
    : reports;

  // Dashboard calculations
  const totalVisits = filteredReports.reduce(
    (total, report) => total + (report.visits ?? 0),
    0
  );

  const totalVolunteers = filteredReports.reduce(
    (total, report) => total + (report.volunteers ?? 0),
    0
  );
  // Delete a saved report
  async function deleteSavedReport(reportId) {
    if (busy) return;

    const confirmed = window.confirm(
      'Permanently delete this report?'
    );

    if (!confirmed) return;

    setError('');

    try {
      const response = await fetch(`/reports/${reportId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('Failed to delete report');
      }

      if (savedId === reportId) resetReport();
      await loadReports();
    } catch (err) {
      setError(err.message);
    }
  }
  // Export the selected month
  async function exportMonthlyReport() {
    if (!selectedMonth || busy) return;

    setError('');

    try {
      const response = await fetch(
        `/reports/monthly-export?month=${encodeURIComponent(selectedMonth)}`
      );

      if (!response.ok) {
        throw new Error('Monthly export failed');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `monthly-report-${selectedMonth}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  
  return (
    <main>
      <header className="hero">
        <div>
          <h1>Community Action</h1>
          <p>Less paperwork. More time for your community.</p>
        </div>
        <span className="local-badge">● Local workspace</span>
      </header>

      <div className="workspace">
        <div className="capture-column">
          <section className="voice-card">
            <span className="eyebrow">01 / CAPTURE</span>
            <h2>New voice note</h2>
            <p>Record an activity or upload an existing voice note.</p>

            <label htmlFor="audio">Upload a recording</label>
            <input
              id="audio"
              type="file"
              accept="audio/*,.m4a"
              disabled={busy}
              onChange={e => {
                setAudio(e.target.files[0] ?? null);
                resetReport();
                setError('');
              }}
            />

            <div className="recording-actions">
              <button
                className="record-button"
                onClick={startRecording}
                disabled={busy}
              >
                {starting ? 'Requesting microphone...' : '● Start recording'}
              </button>
              <button onClick={stopRecording} disabled={!recording}>
                Stop
              </button>
            </div>

            {recording && <p role="status">🔴 Recording...</p>}
            {audio && <p>Selected: {audio.name}</p>}
            {audioUrl && <audio controls src={audioUrl} />}

            <button
              className="transcribe-button"
              onClick={handleTranscribe}
              disabled={!audio || busy}
            >
              {loading ? 'Transcribing...' : 'Transcribe voice note'}
            </button>
          </section>

          {error && <p role="alert">{error}</p>}

          {result && (
            <section className="review-card">
              <span className="eyebrow">02 / REVIEW</span>
              <h2>Check your report</h2>

              <div className="transcript-box">
                <h3>Transcript</h3>
                <p>{result.transcript}</p>
              </div>

              <label htmlFor="activity-name">Activity name</label>
              <input
                id="activity-name"
                type="text"
                maxLength={120}
                value={result.report.activity_name ?? ''}
                onChange={e => updateReport('activity_name', e.target.value)}
                disabled={locked}
              />

              <label htmlFor="activity-date">Activity date</label>
              <input
                id="activity-date"
                type="date"
                value={result.report.activity_date ?? ''}
                onChange={e => updateReport('activity_date', e.target.value || null)}
                disabled={locked}
              />

              <div className="count-fields">
                <div>
                  <label htmlFor="visits">Visits</label>
                  <input
                    id="visits"
                    type="number"
                    min="0"
                    value={result.report.visits ?? ''}
                    onChange={e => updateReport(
                      'visits',
                      e.target.value === '' ? null : Number(e.target.value)
                    )}
                    disabled={locked}
                  />
                </div>
                <div>
                  <label htmlFor="volunteers">Volunteers</label>
                  <input
                    id="volunteers"
                    type="number"
                    min="0"
                    value={result.report.volunteers ?? ''}
                    onChange={e => updateReport(
                      'volunteers',
                      e.target.value === '' ? null : Number(e.target.value)
                    )}
                    disabled={locked}
                  />
                </div>

                <div>
                  <label htmlFor="volunteer-hours">Volunteer hours</label>
                  <input
                    id="volunteer-hours"
                    type="number"
                    min="0"
                    step="any"
                    value={result.report.volunteer_hours ?? ''}
                    disabled={locked}
                    onChange={e => updateReport(
                      'volunteer_hours',
                      e.target.value === '' ? null : Number(e.target.value)
                    )}
                  />
                </div>
              </div>

              <label htmlFor="follow-up">Follow-up action</label>
              <textarea
                id="follow-up"
                value={result.report.follow_up ?? ''}
                onChange={e => updateReport('follow_up', e.target.value)}
                disabled={locked}
              />
              <label htmlFor="activity-summary">Activity summary</label>
              <textarea
                id="activity-summary"
                rows={3}
                maxLength={2000}
                value={result.report.activity_summary ?? ''}
                disabled={locked}
                onChange={e => updateReport('activity_summary', e.target.value)}
              />

              <label htmlFor="outcome">Outcome</label>
              <textarea
                id="outcome"
                rows={3}
                maxLength={2000}
                value={result.report.outcome ?? ''}
                disabled={locked}
                onChange={e => updateReport('outcome', e.target.value)}
              />

              <label className="review-confirmation">
                <input
                  type="checkbox"
                  checked={reviewed}
                  onChange={e => setReviewed(e.target.checked)}
                  disabled={locked}
                />
                I have reviewed and confirmed this report.
              </label>

              <button onClick={exportReport} disabled={!reviewed || busy}>
                Export CSV
              </button>
              <button
                onClick={saveReport}
                disabled={!reviewed || busy || savedId !== null}
              >
                {saving ? 'Saving...' : savedId !== null ? 'Report saved' : 'Save report'}
              </button>

              {savedId !== null && (
                <p role="status">Report #{savedId} saved successfully.</p>
              )}
            </section>
          )}
        </div>

        <section className="history-card">
          <span className="eyebrow">03 / IMPACT</span>
          <h2>Activity overview</h2>

          <div className="metrics">
            <div><strong>{filteredReports.length}</strong><span>Reports</span></div>
            <div><strong>{totalVisits}</strong><span>Recorded visits</span></div>
            <div><strong>{totalVolunteers}</strong><span>Volunteer participations</span></div>
          </div>

          <div className="filter-bar">
            <label htmlFor="month">Activity month</label>
            <input
              id="month"
              type="month"
              value={selectedMonth}
              onChange={e => setSelectedMonth(e.target.value)}
            />
            <button onClick={() => setSelectedMonth('')}>All reports</button>
            <button
              onClick={exportMonthlyReport}
              disabled={!selectedMonth || busy}
            >
              Download monthly CSV
            </button>
            <button onClick={loadReports} disabled={busy}>
              Refresh
            </button>
          </div>

          {selectedMonth && (
            <p>Showing {selectedMonth}. Undated activities are excluded.</p>
          )}

          <h3>Report history</h3>

          {filteredReports.length === 0 && <p>No reports found.</p>}

          {filteredReports.map(report => (
            <article key={report.id} className="report-card">
              <h3>{report.activity_name || `Report #${report.id}`}</h3>
              <p>Activity date: {report.activity_date ?? 'Not recorded'}</p>
              <div className="report-numbers">
                <span>{report.visits ?? '—'} visits</span>
                <span>{report.volunteers ?? '—'} volunteers</span>
                <span>{report.volunteer_hours ?? '—'} volunteer hours</span>
              </div>
              <p><strong>Activity summary:</strong> {report.activity_summary ?? 'Not recorded'}</p>
              <p><strong>Outcome:</strong> {report.outcome ?? 'Not recorded'}</p>
              <p><strong>Next action:</strong> {report.follow_up ?? 'Not recorded'}</p>
              <p className="created">Created: {report.created_at} UTC</p>
              <button
                onClick={() => deleteSavedReport(report.id)}
                disabled={busy}
              >
                Delete report
              </button>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}

export default App;