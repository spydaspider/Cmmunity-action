import { useState } from 'react';

function App() {
  const [audio, setAudio] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [error, setError] = useState('');

  async function handleTranscribe() {
    if (!audio) return;

    const formData = new FormData();
    formData.append('audio', audio);

    setLoading(true);
    setError('');
    setResult(null);
    setReviewed(false);

    try {
      const response = await fetch('/reports/transcribe', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) throw new Error('Transcription failed');

      setResult(await response.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function updateReport(field, value) {
    setReviewed(false);

    setResult(prev => prev ? ({
      ...prev,
      report: { ...prev.report, [field]: value }
    }) : prev);
  }

  async function exportReport() {
    if (!result || !reviewed) return;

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

      if (!response.ok) throw new Error('Failed to export report');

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

  return (
    <main>
      <h1>Community Action</h1>
      <p>Turn your voice notes into activity reports.</p>

      <label htmlFor="audio">Upload a voice recording</label>
      <input
        id="audio"
        type="file"
        accept="audio/*,.m4a"
        disabled={loading}
        onChange={e => {
          setAudio(e.target.files[0] ?? null);
          setResult(null);
          setReviewed(false);
          setError('');
        }}
      />

      {audio && <p>Selected: {audio.name}</p>}

      <button onClick={handleTranscribe} disabled={!audio || loading}>
        {loading ? 'Transcribing...' : 'Transcribe'}
      </button>

      {error && <p role="alert">{error}</p>}

      {result && (
        <section>
          <h2>Transcript</h2>
          <p>{result.transcript}</p>

          <h2>Review your report</h2>

          <label htmlFor="visits">Visits</label>
          <input
            id="visits"
            type="number"
            min="0"
            value={result.report.visits ?? ''}
            onChange={e => updateReport('visits',
              e.target.value === '' ? null : Number(e.target.value))}
          />

          <label htmlFor="volunteers">Volunteers</label>
          <input
            id="volunteers"
            type="number"
            min="0"
            value={result.report.volunteers ?? ''}
            onChange={e => updateReport('volunteers',
              e.target.value === '' ? null : Number(e.target.value))}
          />

          <label htmlFor="follow-up">Follow-up action</label>
          <textarea
            id="follow-up"
            value={result.report.follow_up ?? ''}
            onChange={e => updateReport('follow_up', e.target.value)}
          />

          <div style={{ marginTop: '20px' }}>
            <label>
              <input
                type="checkbox"
                checked={reviewed}
                onChange={e => setReviewed(e.target.checked)}
              />
              I have reviewed and confirmed this report.
            </label>
          </div>

          <button
            onClick={exportReport}
            disabled={!reviewed}
            style={{ marginTop: '15px' }}
          >
            Export CSV
          </button>
        </section>
      )}
    </main>
  );
}

export default App;