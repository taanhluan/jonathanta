const settleStart = 1560;
export const greetingDuration = 2350;

function smoothStep(value: number) {
  const unit = Math.max(0, Math.min(1, value));
  return unit * unit * (3 - 2 * unit);
}

// Elbow swing, wrist angle, palm turn, and bend toward the camera.
export const restPose = [-0.07, -0.12, 0.28, 0.33] as const;

export function greetingPose(elapsed: number): readonly [number, number, number, number] {
  if (elapsed <= 0 || elapsed >= greetingDuration) return restPose;
  if (elapsed < 520) {
    const lift = smoothStep(elapsed / 520);
    const follow = smoothStep((elapsed - 65) / 455);
    return [restPose[0] * (1 - lift), restPose[1] * (1 - follow), restPose[2] * (1 - follow), restPose[3] * (1 - lift)];
  }
  if (elapsed >= settleStart) {
    const settle = smoothStep((elapsed - settleStart) / (greetingDuration - settleStart));
    const follow = smoothStep((elapsed - settleStart - 60) / (greetingDuration - settleStart - 60));
    return [restPose[0] * settle, restPose[1] * follow, restPose[2] * follow, restPose[3] * settle];
  }

  const phase = (elapsed - 520) / (settleStart - 520);
  const ease = smoothStep(phase / .17) * smoothStep((1 - phase) / .22);
  const swing = Math.sin(phase * Math.PI * 4 - .45) * ease * (1 - phase * .3);
  return [0.047 * swing, 0.23 * swing, 0.15 * Math.sin(phase * Math.PI * 4 + .3) * ease, .065 * swing];
}

/** Torso yaw and pitch, then independent head yaw and pitch, in radians. */
export function portraitTurn(elapsed: number, still: boolean): readonly [number, number, number, number] {
  if (still) return [0, 0, 0, 0];

  const lean = smoothStep(elapsed / 690);
  const turnBack = smoothStep((elapsed - 790) / 930);
  const settle = smoothStep((elapsed - 1720) / (greetingDuration - 1720));
  const headLean = smoothStep((elapsed - 95) / 680);
  const headSettle = smoothStep((elapsed - 1090) / (greetingDuration - 1090));
  const nod = headLean * (1 - headSettle);
  return [
    -.185 * lean + .287 * turnBack - .102 * settle,
    .031 * lean - .048 * turnBack + .017 * settle,
    -.069 * nod,
    .029 * nod,
  ];
}
