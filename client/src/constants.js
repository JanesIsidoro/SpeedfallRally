export const LANE_COUNT = 4;
export const MATCH_DURATION_SEC = 180;
export const JUMP_DURATION_MS = 500; // mirrors server/src/constants.js JUMP_DURATION_MS, for the hop animation

export const PLAYER_COLORS = [
  '#ff3d5a',
  '#3dd8ff',
  '#ffc93d',
  '#7dff8f',
  '#c07dff',
  '#ff9d3d',
  '#3dffc9',
  '#ff6bd6',
];

export function colorForIndex(i) {
  return PLAYER_COLORS[i % PLAYER_COLORS.length];
}
