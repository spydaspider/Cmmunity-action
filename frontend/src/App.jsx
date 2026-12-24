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
{result && <pre>{JSON.stringify(result, null, 2)}</pre>}
    </main>
  );
}

export default App;