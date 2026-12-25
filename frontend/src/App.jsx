import { useState, useRef, useEffect } from 'react';

function App() {
  const [audio, setAudio] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [error, setError] = useState('');
  const [recording, setRecording] = useState(false);
  const [starting, setStarting] = useState(false);
  const [audioUrl, setAudioUrl] = useState('');
  const [saving, setSaving] = useState(false);
const [savedId, setSavedId] = useState(null);
  const recorderRef = useRef(null);

  //Use Effect to make users listen to their recording

  useEffect(() => {
  if (!audio) {
    setAudioUrl('');
    return;
  }

  const url = URL.createObjectURL(audio);
  setAudioUrl(url);

  return () => URL.revokeObjectURL(url);
}, [audio]);

  async function startRecording() {
    let stream;
    setStarting(true);
    setError('');

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      let failed = false;

      recorderRef.current = recorder;

      recorder.ondataavailable = event => {
        if (event.data.size > 0) chunks.push(event.data);
      };

      recorder.onerror = () => {
        failed = true;
        setError('Recording failed. Please try again.');
        stream.getTracks().forEach(track => track.stop());
        setRecording(false);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        setRecording(false);
        recorderRef.current = null;

        if (failed) return;
        if (!chunks.length) {
          setError('No audio was recorded.');
          return;
        }

        const type = recorder.mimeType;
        const extension = type.includes('mp4') ? 'm4a'
          : type.includes('ogg') ? 'ogg' : 'webm';

        setAudio(new File(chunks, `recording.${extension}`, { type }));
        setResult(null);
        setReviewed(false);
      };

      recorder.start();
      setAudio(null);
      setResult(null);
      setReviewed(false);
      setRecording(true);
    } catch (err) {
      stream?.getTracks().forEach(track => track.stop());
      setError('Unable to start recording: ' + err.message);
    } finally {
      setStarting(false);
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    }
  }

  async function handleTranscribe() {
    if (!audio || recording) return;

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
        headers: { 'Content-Type': 'application/json' },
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

  const busy = recording || loading || starting;

  async function saveReport() {
  if (!result || !reviewed || saving || savedId) return;

  setSaving(true);
  setError('');

  try {
    const response = await fetch('/reports/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        report: result.report,
        reviewed
      })
    });

    if (!response.ok) throw new Error('Failed to save report');

    const data = await response.json();
    setSavedId(data.id);
  } catch (err) {
    setError(err.message);
  } finally {
    setSaving(false);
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
        disabled={busy}
        onChange={e => {
          setAudio(e.target.files[0] ?? null);
          setResult(null);
          setReviewed(false);
          setError('');
        }}
      />

      <div style={{ marginTop: '16px' }}>
        <button onClick={startRecording} disabled={busy}>
          {starting ? 'Requesting microphone...' : 'Start recording'}
        </button>
        <button onClick={stopRecording} disabled={!recording}>
          Stop recording
        </button>
        {recording && <p role="status">🔴 Recording...</p>}
      </div>

      {audio && <p>Selected: {audio.name}</p>}
      {audioUrl && <audio controls src={audioUrl} />}

      <button onClick={handleTranscribe} disabled={!audio || busy}>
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

          <button onClick={exportReport} disabled={!reviewed || busy}>
            Export CSV
          </button>
        </section>
      )}
    </main>
  );
}

export default App;