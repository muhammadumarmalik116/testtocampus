// The picture on the home page: an answer sheet whose filled bubbles make the path to campus.
// It is drawn with SVG shapes (about 3 KB, no image to download) and plays once, in CSS.
const COLS = 15;
const GAP = 52;
const PATH = [3, 3, 2, 3, 2, 1, 2, 2, 1, 2, 1, 0, 1, 1, 0];   // the row (A to D) filled in each question
const x = (c: number) => 34 + c * GAP;
const y = (r: number) => 78 + r * 44;

export default function CampusPath() {
  const line = PATH.map((r, c) => `${c ? "L" : "M"}${x(c)} ${y(r)}`).join("") + `L${x(COLS - 1) + 62} ${y(0) + 66}`;
  return (
    <svg className="campus-path" viewBox="0 0 1100 260" aria-hidden="true" focusable="false">
      {PATH.map((filled, c) => [0, 1, 2, 3].map((r) => (
        <circle key={`${c}-${r}`} className="cp-empty" cx={x(c)} cy={y(r)} r="13" opacity={r === filled ? 0 : undefined} />
      )))}
      <path className="cp-line" d={line} pathLength={1} />
      {PATH.map((r, c) => <circle key={c} className="cp-dot" cx={x(c)} cy={y(r)} r="13" style={{ animationDelay: `${0.35 + c * 0.09}s` }} />)}

      <g className="cp-campus" transform="translate(812 30)">
        <rect className="cp-wall" x="14" y="118" width="246" height="92" />
        <rect className="cp-wall-front" x="92" y="86" width="90" height="124" />
        <path className="cp-dome" d="M97 86a40 40 0 0 1 80 0z" />
        <rect className="cp-trim" x="84" y="82" width="106" height="8" rx="2" />
        <rect className="cp-trim" x="8" y="114" width="80" height="7" rx="2" />
        <rect className="cp-trim" x="186" y="114" width="80" height="7" rx="2" />
        <path className="cp-door" d="M117 210v-54q0-20 20-32 20 12 20 32v54z" />
        {[26, 50, 74, 194, 218, 242].map((wx, i) => <path key={wx} className="cp-window" style={{ animationDelay: `${1.95 + i * 0.07}s` }} d={`M${wx - 7} 186v-32q0-10 7-15 7 5 7 15v32z`} />)}
        <path className="cp-trim" d="M0 210h274v8H0z" />
        <path className="cp-pole" d="M137 46V4" />
        <path className="cp-flag" d="M137 5q12-6 22 0t20 0v17q-10 6-20 0t-22 0z" />
      </g>
    </svg>
  );
}
