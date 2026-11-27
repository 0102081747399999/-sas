/**
 * Central POS - Hardware Barcode Scanner Engine & Audio Feedback
 * قارئ الباركود للأجهزة والمؤثرات الصوتية للكاشير
 */

let scannerBuffer = '';
let lastKeyTime = Date.now();
const SCANNER_SPEED_THRESHOLD = 50; // ms between keystrokes typical of USB/Bluetooth scanners

// Audio Synthesizer for POS Beep (Zero external files needed)
function playScannerBeep(isSuccess = true) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    if (isSuccess) {
      // Crisp high-pitch POS beep
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1800, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else {
      // Low buzz error
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    }
  } catch (e) {
    // Audio might require user interaction first
  }
}

// Global Hardware Scanner Listener
window.addEventListener('keydown', (e) => {
  const currentTime = Date.now();
  const timeDiff = currentTime - lastKeyTime;
  lastKeyTime = currentTime;

  // Ignore control keys, Alt, Shift, etc.
  if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') {
    return;
  }

  // Handle Enter key (End of barcode scan)
  if (e.key === 'Enter') {
    if (scannerBuffer.length > 2 && (timeDiff < SCANNER_SPEED_THRESHOLD || scannerBuffer.length >= 6)) {
      const scannedCode = scannerBuffer.trim();
      scannerBuffer = '';

      // Check if user is currently typing in an input with class or id for barcode
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.id === 'barcode-checkout-input' || activeEl.classList.contains('barcode-field'))) {
        // Let normal form submit handle it or trigger process
        return;
      }

      // If outside, trigger global cashier quick scan!
      if (window.handleGlobalBarcodeScan) {
        window.handleGlobalBarcodeScan(scannedCode);
      }
    }
    scannerBuffer = '';
    return;
  }

  // Accumulate printable characters
  if (e.key.length === 1) {
    if (timeDiff > 250) {
      scannerBuffer = ''; // Reset buffer if typing too slow
    }
    scannerBuffer += e.key;
  }
});

// Shortcut Key: Press F2 or Ctrl+B to focus scanner
window.addEventListener('keydown', (e) => {
  if (e.key === 'F2' || (e.ctrlKey && e.key.toLowerCase() === 'b')) {
    e.preventDefault();
    const input = document.getElementById('barcode-checkout-input');
    if (input) {
      input.focus();
      input.select();
    }
  }
});

window.BarcodeEngine = {
  playScannerBeep
};
