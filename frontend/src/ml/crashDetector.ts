import weights from './modelWeights.json';

export interface SensorSample {
  peakG: number;
  gyroDegS: number;
  speedBeforeKmh: number;
  speedDropKmh: number;
}

export interface DetectionResult {
  isCrash: boolean;
  probability: number;
  severityScore: number;
  severity: 'minor' | 'moderate' | 'critical';
}

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

/**
 * In-browser crash detector matching Python ml/train.py.
 * Severity Score (0-100):
 *   45% * normalized(peakG, 2..12g)
 * + 20% * normalized(speedBefore, 20..110 km/h)
 * + 20% * normalized(speedDrop, 10..90 km/h)
 * + 15% * normalized(gyroDegS, 50..450 deg/s)
 */
export function detectCrash(sample: SensorSample): DetectionResult {
  const x = [
    sample.peakG,
    sample.gyroDegS,
    sample.speedBeforeKmh,
    sample.speedDropKmh,
  ];

  let z = weights.intercept;
  for (let i = 0; i < x.length; i++) {
    const scaled = (x[i] - weights.mean[i]) / weights.scale[i];
    z += scaled * weights.coef[i];
  }
  const prob = sigmoid(z);

  // Speed gate prevents stationary phone drops / bike falls onto seat
  const passesSpeedGate = sample.speedBeforeKmh >= 15 && sample.speedDropKmh >= 12;
  const isCrash = passesSpeedGate && (prob >= 0.5 || sample.peakG >= 4.5);

  const norm = (val: number, min: number, max: number) =>
    Math.min(1, Math.max(0, (val - min) / (max - min)));

  const severityScore = Number(
    (
      45 * norm(sample.peakG, 2, 12) +
      20 * norm(sample.speedBeforeKmh, 20, 110) +
      20 * norm(sample.speedDropKmh, 10, 90) +
      15 * norm(sample.gyroDegS, 50, 450)
    ).toFixed(1)
  );

  let severity: 'minor' | 'moderate' | 'critical' = 'minor';
  if (severityScore >= 70 || sample.peakG >= 7.5) {
    severity = 'critical';
  } else if (severityScore >= 42 || sample.peakG >= 4.5) {
    severity = 'moderate';
  }

  return {
    isCrash,
    probability: Number(prob.toFixed(3)),
    severityScore,
    severity,
  };
}
