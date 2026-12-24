import { useState } from 'react'


function App() {
  const [audio, setAudio] = useState(null);
  const [result, setResult] = useState(null);
const [loading, setLoading] = useState(false);
const [error, setError] = useState('');
async function handleTranscribe() {
  if (!audio) return;

  const formData = new FormData();
  formData.append('audio', audio);
  setLoading(true);
  setError('');
  setResult(null);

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
  setResult(prev => ({
    ...prev,
    report: { ...prev.report, [field]: value }
  }));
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
        onChange={(e) => setAudio(e.target.files[0])}
      />

      {audio && <p>Selected: {audio.name}</p>}
      <button onClick={handleTranscribe} disabled={!audio || loading}>
  {loading ? 'Transcribing...' : 'Transcribe'}
</button>
{error && <p>{error}</p>}
{result && (
  <section>
    <h2>Transcript</h2>
    <p>{result.transcript}</p>
    <h2>Review your report</h2>

    <label htmlFor="visits">Visits</label>
    <input id="visits" type="number" min="0"
      value={result.report.visits ?? ''}
      onChange={e => updateReport('visits', e.target.value === '' ? null : Number(e.target.value))}
    />

    <label htmlFor="volunteers">Volunteers</label>
    <input id="volunteers" type="number" min="0"
      value={result.report.volunteers ?? ''}
      onChange={e => updateReport('volunteers', e.target.value === '' ? null : Number(e.target.value))}
    />

    <label htmlFor="follow-up">Follow-up action</label>
    <textarea id="follow-up"
      value={result.report.follow_up ?? ''}
      onChange={e => updateReport('follow_up', e.target.value)}
    />
  </section>
)}
    </main>
  );
}

export default App;