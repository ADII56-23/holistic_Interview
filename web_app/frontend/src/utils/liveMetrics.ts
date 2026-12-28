export interface VideoAnalyzerState {
  prevCentroidX: number | null;
  prevCentroidY: number | null;
  prevLuma: number | null;
  smoothEye: number;
  smoothPosture: number;
}

export function createVideoAnalyzerState(): VideoAnalyzerState {
  return {
    prevCentroidX: null,
    prevCentroidY: null,
    prevLuma: null,
    smoothEye: 78,
    smoothPosture: 82,
  };
}

export interface VisualMetricsResult {
  eyeContact: number;
  posture: number;
  eyeStatus: 'Good' | 'Poor';
  postureStatus: 'Good' | 'Needs Correction';
  hasSubject: boolean;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function ema(prev: number, next: number, alpha = 0.35): number {
  return Math.round(prev * (1 - alpha) + next * alpha);
}

/**
 * Real-time Computer Vision fallback (when MediaPipe WASM/CDN isn't active):
 * Uses YCbCr skin-region centroid, left-right facial symmetry, upper-frame posture height,
 * and motion stability across the canvas frame.
 */
export function analyzeVideoFrameCV(
  video: HTMLVideoElement,
  offCtx: CanvasRenderingContext2D,
  offCanvas: HTMLCanvasElement,
  state: VideoAnalyzerState
): VisualMetricsResult {
  const w = offCanvas.width;
  const h = offCanvas.height;
  offCtx.drawImage(video, 0, 0, w, h);
  const data = offCtx.getImageData(0, 0, w, h).data;

  let skinCount = 0;
  let sumX = 0;
  let sumY = 0;
  let totalLuma = 0;
  let lumaSq = 0;

  // Skin pixel bounding box in normalized coordinates
  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      totalLuma += luma;
      lumaSq += luma * luma;

      // Standard YCbCr skin-tone chrominance detector (lighting-tolerant for webcam faces)
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
      if (luma > 38 && cb >= 76 && cb <= 129 && cr >= 132 && cr <= 175) {
        skinCount++;
        sumX += x;
        sumY += y;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const totalPixels = w * h;
  const avgLuma = totalLuma / totalPixels;
  const lumaStd = Math.sqrt(Math.max(0, lumaSq / totalPixels - avgLuma * avgLuma));
  const skinRatio = skinCount / totalPixels;

  // Require real subject contrast & a visible face/skin cluster (not covered cam or blank wall)
  const hasSubject = avgLuma > 22 && lumaStd > 10 && skinRatio > 0.012;

  if (!hasSubject) {
    state.smoothEye = ema(state.smoothEye, 22, 0.4);
    state.smoothPosture = ema(state.smoothPosture, 32, 0.4);
    state.prevCentroidX = null;
    state.prevCentroidY = null;
    state.prevLuma = avgLuma;
    return {
      eyeContact: state.smoothEye,
      posture: state.smoothPosture,
      eyeStatus: 'Poor',
      postureStatus: 'Needs Correction',
      hasSubject: false,
    };
  }

  const cx = sumX / skinCount / w; // 0..1
  const cy = sumY / skinCount / h; // 0..1

  // Measure left/right symmetry around the horizontal center of the detected face box
  let leftSkin = 0;
  let rightSkin = 0;
  const midPx = Math.round(sumX / skinCount);
  const topPx = Math.max(0, minY);
  const botPx = Math.min(h - 1, maxY);
  const leftBound = Math.max(0, minX);
  const rightBound = Math.min(w - 1, maxX);

  for (let y = topPx; y <= botPx; y++) {
    for (let x = leftBound; x <= rightBound; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
      if (luma > 38 && cb >= 76 && cb <= 129 && cr >= 132 && cr <= 175) {
        if (x < midPx) leftSkin++;
        else if (x > midPx) rightSkin++;
      }
    }
  }

  const sideBalance =
    leftSkin + rightSkin > 0
      ? 1 - Math.abs(leftSkin - rightSkin) / (leftSkin + rightSkin)
      : 0.7;

  // Frame-to-frame motion magnitude (normalized)
  const dx = state.prevCentroidX === null ? 0 : Math.abs(cx - state.prevCentroidX);
  const dy = state.prevCentroidY === null ? 0 : Math.abs(cy - state.prevCentroidY);
  const motion = (dx + dy) * 100;
  state.prevCentroidX = cx;
  state.prevCentroidY = cy;
  state.prevLuma = avgLuma;

  // Eye contact: centered horizontally, symmetric face (facing camera), steady gaze
  const centerOffsetX = Math.abs(cx - 0.5);
  const yawPenalty = Math.max(0, (0.88 - sideBalance) * 85);
  const rawEye = clamp(
    96 - centerOffsetX * 145 - yawPenalty - Math.min(20, motion * 2.0),
    24,
    97
  );

  // Posture: centered & upright vertical position (ideal cy between 0.24 and 0.58)
  let verticalPenalty = 0;
  if (cy > 0.6) verticalPenalty = (cy - 0.6) * 130; // slouching low in frame
  else if (cy < 0.2) verticalPenalty = (0.2 - cy) * 90; // cut off high
  const leanPenalty = Math.max(0, centerOffsetX - 0.08) * 110;
  const rawPosture = clamp(
    96 - verticalPenalty - leanPenalty - Math.min(22, motion * 2.2),
    28,
    98
  );

  state.smoothEye = ema(state.smoothEye, rawEye, 0.35);
  state.smoothPosture = ema(state.smoothPosture, rawPosture, 0.35);

  return {
    eyeContact: state.smoothEye,
    posture: state.smoothPosture,
    eyeStatus: state.smoothEye >= 62 ? 'Good' : 'Poor',
    postureStatus: state.smoothPosture >= 65 ? 'Good' : 'Needs Correction',
    hasSubject: true,
  };
}

/**
 * MediaPipe Holistic geometric landmark scorer (uses 3D yaw, pitch, iris centering, and shoulder tilt).
 */
export function analyzeMediaPipeMetrics(
  results: { poseLandmarks?: any[]; faceLandmarks?: any[] },
  state: VideoAnalyzerState
): VisualMetricsResult {
  let rawPosture = 84;
  let rawEye = 80;
  let hasFace = false;

  if (results.poseLandmarks && results.poseLandmarks.length > 12) {
    const ls = results.poseLandmarks[11];
    const rs = results.poseLandmarks[12];
    const nosePose = results.poseLandmarks[0];
    if (ls && rs) {
      const shoulderTilt = Math.abs(ls.y - rs.y);
      const shoulderMidX = (ls.x + rs.x) / 2;
      const centerLean = Math.abs(shoulderMidX - 0.5);
      const slouchOffset = nosePose ? Math.max(0, nosePose.y - 0.62) : 0;
      rawPosture = clamp(
        97 - shoulderTilt * 420 - Math.max(0, centerLean - 0.07) * 130 - slouchOffset * 120,
        32,
        98
      );
    }
  }

  if (results.faceLandmarks && results.faceLandmarks.length > 454) {
    hasFace = true;
    const nose = results.faceLandmarks[1];
    const leftCheek = results.faceLandmarks[234];
    const rightCheek = results.faceLandmarks[454];
    const forehead = results.faceLandmarks[10];
    const chin = results.faceLandmarks[152];
    const leftEye = results.faceLandmarks[33];
    const rightEye = results.faceLandmarks[263];

    if (nose && leftCheek && rightCheek && forehead && chin) {
      const faceWidth = Math.max(0.05, Math.abs(rightCheek.x - leftCheek.x));
      const faceMidX = (leftCheek.x + rightCheek.x) / 2;
      const yawRatio = Math.abs(nose.x - faceMidX) / faceWidth; // ~0 when facing straight ahead

      const faceHeight = Math.max(0.05, Math.abs(chin.y - forehead.y));
      const noseRelY = (nose.y - forehead.y) / faceHeight; // ~0.52-0.60 normal straight gaze
      const pitchOffset = Math.abs(noseRelY - 0.56);

      const frameOffset = Math.abs(nose.x - 0.5);
      rawEye = clamp(
        98 - yawRatio * 140 - pitchOffset * 115 - Math.max(0, frameOffset - 0.14) * 90,
        25,
        98
      );

      // Head tilt also informs posture
      if (leftEye && rightEye) {
        const headTilt = Math.abs(leftEye.y - rightEye.y) / faceWidth;
        rawPosture = Math.min(rawPosture, clamp(96 - headTilt * 140, 35, 98));
      }
    }
  } else {
    rawEye = 25;
  }

  state.smoothEye = ema(state.smoothEye, rawEye, 0.4);
  state.smoothPosture = ema(state.smoothPosture, rawPosture, 0.4);

  return {
    eyeContact: state.smoothEye,
    posture: state.smoothPosture,
    eyeStatus: state.smoothEye >= 62 ? 'Good' : 'Poor',
    postureStatus: state.smoothPosture >= 65 ? 'Good' : 'Needs Correction',
    hasSubject: hasFace,
  };
}

export interface AudioMetricsResult {
  volume: number;
  voiceStability: number;
  voiceClarity: number;
  isSpeaking: boolean;
  speechDetected: boolean;
}

/**
 * Computes smoothed vocal level and true voice stability over a sliding time window
 * instead of flickering 0% <-> 45% between individual syllables.
 */
export class AudioStabilityTracker {
  private windowSamples: number[] = [];
  private activeSpeechSamples: number[] = [];
  private smoothVolume = 0;
  private smoothStability = 0;
  private hasHeardSpeech = false;

  reset() {
    this.windowSamples = [];
    this.activeSpeechSamples = [];
    this.smoothVolume = 0;
    this.smoothStability = 0;
    this.hasHeardSpeech = false;
  }

  updateFromTimeDomain(dataArray: Uint8Array, liveWpm = 0, wordCount = 0): AudioMetricsResult {
    let sumSq = 0;
    for (let i = 0; i < dataArray.length; i++) {
      const norm = (dataArray[i] - 128) / 128;
      sumSq += norm * norm;
    }
    const rms = Math.sqrt(sumSq / dataArray.length);
    const instantLevel = clamp(Math.round(rms * 420), 0, 100);

    this.smoothVolume = Math.round(this.smoothVolume * 0.65 + instantLevel * 0.35);
    this.windowSamples.push(instantLevel);
    if (this.windowSamples.length > 90) this.windowSamples.shift();

    const isSpeaking = instantLevel >= 5;
    if (isSpeaking) {
      this.hasHeardSpeech = true;
      this.activeSpeechSamples.push(instantLevel);
      if (this.activeSpeechSamples.length > 45) this.activeSpeechSamples.shift();
    }

    let targetStability = 0;
    if (this.activeSpeechSamples.length >= 4) {
      const mean =
        this.activeSpeechSamples.reduce((a, b) => a + b, 0) /
        this.activeSpeechSamples.length;
      const variance =
        this.activeSpeechSamples.reduce((acc, v) => acc + (v - mean) ** 2, 0) /
        this.activeSpeechSamples.length;
      const std = Math.sqrt(variance);
      // Coefficient of variation: moderate dynamics good, wild spikes or ultra-quiet bad
      const cv = mean > 1 ? std / mean : 1;
      const steadiness = clamp(96 - Math.max(0, cv - 0.18) * 65, 38, 96);
      const projectionBonus = mean >= 14 && mean <= 82 ? 4 : mean < 8 ? -14 : -6;
      targetStability = clamp(Math.round(steadiness + projectionBonus), 25, 97);
    } else if (this.hasHeardSpeech) {
      targetStability = 68;
    }

    if (this.hasHeardSpeech) {
      this.smoothStability =
        this.smoothStability === 0
          ? targetStability
          : Math.round(this.smoothStability * 0.8 + targetStability * 0.2);
    } else {
      this.smoothStability = 0;
    }

    // Pace bonus once transcript words accumulate
    const paceScore =
      wordCount >= 3
        ? clamp(Math.round(98 - Math.abs(liveWpm - 135) * 0.42), 50, 97)
        : this.hasHeardSpeech
          ? this.smoothStability
          : 0;

    const voiceClarity = this.hasHeardSpeech
      ? Math.round(this.smoothStability * 0.65 + paceScore * 0.35)
      : 0;

    return {
      volume: this.smoothVolume,
      voiceStability: this.smoothStability,
      voiceClarity,
      isSpeaking,
      speechDetected: this.hasHeardSpeech,
    };
  }
}

export function computeLiveConfidence(params: {
  eyeContact: number;
  posture: number;
  voiceScore: number;
  speechDetected: boolean;
  wordCount: number;
  liveWpm: number;
}): number {
  const { eyeContact, posture, voiceScore, speechDetected, wordCount, liveWpm } = params;
  const effectiveVoice = speechDetected ? voiceScore : Math.round((eyeContact + posture) * 0.38);
  const paceComponent =
    wordCount >= 4
      ? clamp(Math.round(96 - Math.abs(liveWpm - 135) * 0.38), 50, 96)
      : speechDetected
        ? 76
        : 58;

  return clamp(
    Math.round(
      eyeContact * 0.30 +
      posture * 0.25 +
      effectiveVoice * 0.27 +
      paceComponent * 0.18
    ),
    15,
    98
  );
}
