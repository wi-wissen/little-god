// Words for the time of day, for the dial and for the hand that turns the sky.

/** Night is the last fifth of the day (render/dayTime.js) */
export const NIGHT = 0.8;
/** Share of the day at which each part ends */
const TIMES = [['morning', 0.25], ['noon', 0.5], ['afternoon', 0.7], ['evening', NIGHT], ['night', 1]];
/** Text key. @param {number} share of the day, 0 … 1 */
export const timeKey = (share) => `ui.time.${(TIMES.find(([, end]) => share < end) ?? TIMES[0])[0]}`;
