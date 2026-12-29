// The island that rises out of the sea while something is loaded (rise.css). Plain markup, so that the first page of the game shows it before any script is there (site/shell.js).

/** One wave is 100 wide; the strip shows eight and moves by four, so nobody sees where it begins again */
const sea = (name, high) => `<i class="sea ${name}"><svg viewBox="0 0 800 100" preserveAspectRatio="none"><path fill="currentColor" d="M0 ${high}${`q25 ${-high} 50 0t50 0`.repeat(8)}V100H0Z"/></svg></i>`;
const GULL = '<i class="gull"><svg viewBox="0 0 40 18"><path fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M3 6Q13 1 20 13Q27 1 37 6"/></svg></i>';
const ISLE = `<i class="isle"><svg viewBox="0 0 160 112">
<path fill="#5d7434" d="M34 112Q40 62 66 38Q82 22 98 40Q124 66 134 112Z"/><path fill="#8fa845" d="M8 112Q18 78 44 70Q72 62 92 84Q104 98 108 112Z"/><path fill="#7c9640" d="M84 112Q96 76 122 80Q146 84 152 112Z"/><path fill="#d9c393" d="M0 112Q30 96 80 98T160 112Z"/>
<path fill="#f3ead8" d="M62 36H102V41H62ZM64 18H70V36H64ZM74 18H80V36H74ZM84 18H90V36H84ZM94 18H100V36H94Z"/><path fill="#b8623c" d="M58 18L82 4L106 18Z"/>
<path fill="#f3ead8" d="M26 78H42V94H26ZM114 86H128V100H114Z"/><path fill="#b8623c" d="M22 79L34 68L46 79ZM110 87L121 77L132 87Z"/><path fill="#4a5f2c" d="M55 92Q50 72 56 60Q62 72 57 92ZM139 98Q135 84 140 74Q145 84 141 98Z"/>
</svg></i>`;

export const RISE = `<span class="rise" aria-hidden="true"><i class="sun"></i>${GULL}${GULL}${sea('far', 12)}${ISLE}${sea('mid', 12)}${sea('near', 14)}</span>`;
