export const STUDIO_ROOMS = 5;
const ROOM_HOLD = 0.23;
const WORK_ROOM = 2;
const PRACTICE_ROOM = 3;
const WORK_DWELL = 0.6;
const PRACTICE_DWELL = 0.58;
const FLOW_LENGTH = STUDIO_ROOMS - 1 + WORK_DWELL + PRACTICE_DWELL;
const WORK_START = WORK_ROOM - ROOM_HOLD;
const WORK_END = WORK_ROOM + ROOM_HOLD + WORK_DWELL;
const PRACTICE_START = PRACTICE_ROOM + WORK_DWELL - ROOM_HOLD;
const PRACTICE_END = PRACTICE_ROOM + WORK_DWELL + ROOM_HOLD + PRACTICE_DWELL;

export const STUDIO_HEIGHT_SVH = 100 + 107.5 * FLOW_LENGTH;

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => value * value * (3 - 2 * value);

export function studioRoomProgress(index: number) {
  if (index === WORK_ROOM) return studioWorkProgress(0.27);
  if (index === PRACTICE_ROOM) return studioPracticeProgress(0.27);
  return (index + (index > PRACTICE_ROOM ? WORK_DWELL + PRACTICE_DWELL : 0)) / FLOW_LENGTH;
}

export function studioWorkProgress(stopOffset: number) {
  return (WORK_START + (WORK_END - WORK_START) * stopOffset) / FLOW_LENGTH;
}

export function studioPracticeProgress(stopOffset: number) {
  return (PRACTICE_START + (PRACTICE_END - PRACTICE_START) * stopOffset) / FLOW_LENGTH;
}

/** The rail holds at each exhibit and follows the same track in both directions. */
export function studioFrame(progress: number) {
  const flow = clamp(progress) * FLOW_LENGTH;
  const work = clamp((flow - WORK_START) / (WORK_END - WORK_START));
  const practice = clamp((flow - PRACTICE_START) / (PRACTICE_END - PRACTICE_START));
  // Ease the separate scenery track through each extended reading interval.
  const depth = flow - WORK_DWELL * ease(work) - PRACTICE_DWELL * ease(practice);
  const room = Math.floor(depth);
  const change = clamp((depth - room - ROOM_HOLD) / (1 - 2 * ROOM_HOLD));
  return {
    depth,
    position: room + ease(change),
    work,
    practice,
  };
}

/** The entire sequence is scrubbed from geometry. It has no replay clock. */
export function workSceneFrame(progress: number) {
  const liftStarts = [0, 0.31, 0.62];
  return {
    stage: Math.min(liftStarts.length - 1, Math.floor(progress / 0.31)),
    lifts: liftStarts.map(start => ease(clamp((progress - start) / 0.27))),
  };
}
