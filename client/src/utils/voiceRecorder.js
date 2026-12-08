/**
 * Lightweight browser voice-note recorder using native MediaRecorder.
 * Produces compact base64 WebM/Opus data URLs (kept under Firestore/Express limits).
 */

function pickSupportedMimeType() {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || '';
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to encode audio clip.'));
    reader.readAsDataURL(blob);
  });
}

export async function startVoiceRecording({ maxSeconds = 22, onAutoStop } = {}) {
  if (!navigator?.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    throw new Error('Voice recording is not supported in this browser.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeType = pickSupportedMimeType();
  const options = { audioBitsPerSecond: 24000 };
  if (mimeType) options.mimeType = mimeType;

  const recorder = new MediaRecorder(stream, options);
  const chunks = [];
  const startedAt = Date.now();
  let cancelled = false;
  let maxTimer = null;

  const stopTracks = () => {
    stream.getTracks().forEach((track) => track.stop());
    if (maxTimer) {
      clearTimeout(maxTimer);
      maxTimer = null;
    }
  };

  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data);
  };

  const resultPromise = new Promise((resolve, reject) => {
    recorder.onerror = () => {
      stopTracks();
      reject(new Error('Voice recording failed.'));
    };

    recorder.onstop = async () => {
      stopTracks();
      if (cancelled) {
        resolve(null);
        return;
      }
      try {
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const dataUrl = await blobToDataUrl(blob);
        if (dataUrl.length > 480000) {
          reject(new Error('Voice clip exceeded limit. Keep voice notes under 20 seconds.'));
          return;
        }
        const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        resolve({ dataUrl, durationSec });
      } catch (err) {
        reject(err);
      }
    };
  });

  recorder.start(250);

  if (maxSeconds > 0) {
    maxTimer = window.setTimeout(() => {
      if (recorder.state === 'recording') {
        recorder.stop();
        if (typeof onAutoStop === 'function') {
          resultPromise.then(onAutoStop).catch(() => {});
        }
      }
    }, maxSeconds * 1000);
  }

  return {
    stop: async () => {
      if (recorder.state === 'recording') {
        recorder.stop();
      }
      return resultPromise;
    },
    cancel: () => {
      cancelled = true;
      if (recorder.state === 'recording') {
        recorder.stop();
      } else {
        stopTracks();
      }
    },
  };
}
