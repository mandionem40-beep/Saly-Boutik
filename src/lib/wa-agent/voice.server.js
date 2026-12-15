// Vocal : transcription (ElevenLabs Scribe, gère le wolof) et voix de réponse
// (ElevenLabs, avec la voix choisie par Mandione).

const API = "https://api.elevenlabs.io/v1";

export async function transcribe(config, buffer, mime) {
  if (!config.elevenKey) throw new Error("ELEVENLABS_API_KEY manquante : impossible de lire les vocaux.");
  const form = new FormData();
  form.append("model_id", config.sttModel);
  form.append("file", new Blob([buffer], { type: mime || "audio/ogg" }), "vocal.ogg");
  form.append("tag_audio_events", "false");
  const response = await fetch(`${API}/speech-to-text`, { method: "POST", headers: { "xi-api-key": config.elevenKey }, body: form });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Transcription refusée (${response.status}) ${JSON.stringify(data?.detail || "").slice(0, 200)}`);
  return { text: String(data.text || "").trim(), language: String(data.language_code || "") };
}

async function tts(config, text, format) {
  const response = await fetch(`${API}/text-to-speech/${encodeURIComponent(config.voiceId)}?output_format=${format}`, {
    method: "POST",
    headers: { "xi-api-key": config.elevenKey, "Content-Type": "application/json", Accept: "audio/*" },
    body: JSON.stringify({ text: String(text).slice(0, 2500), model_id: config.ttsModel }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Voix refusée (${response.status}) ${detail.slice(0, 200)}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

// Note vocale WhatsApp = OGG/Opus. Repli en MP3 (envoyé comme fichier audio).
export async function synthesize(config, text) {
  if (!config.elevenKey || !config.voiceId) return null;
  try {
    return { buffer: await tts(config, text, "opus_48000_64"), mime: "audio/ogg", filename: "reponse.ogg", voice: true };
  } catch {
    return { buffer: await tts(config, text, "mp3_44100_128"), mime: "audio/mpeg", filename: "reponse.mp3", voice: false };
  }
}
