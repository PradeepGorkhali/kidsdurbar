let audioContext;
let pendingSound = false;

const getAudioContext = () => {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return null;
  if (!audioContext) audioContext = new AudioContextConstructor();
  return audioContext;
};

const playTone = (context) => {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const start = context.currentTime;
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(880, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + 0.25);
};

export async function enableNotificationSound() {
  try {
    const context = getAudioContext();
    if (!context) return;
    await context.resume();
    if (pendingSound) {
      pendingSound = false;
      playTone(context);
    }
  } catch (error) {
    console.warn('Notification sound could not be enabled:', error);
  }
}

export function playNotificationSound() {
  try {
    const context = getAudioContext();
    if (!context) return;
    if (context.state !== 'running') {
      pendingSound = true;
      return;
    }
    playTone(context);
  } catch (error) {
    console.warn('Notification sound could not be played:', error);
  }
}
