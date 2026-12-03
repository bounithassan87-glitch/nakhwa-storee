import{c as l,j as e,g as r}from"./index-BqhCxB5d.js";import{C as m}from"./Card-pt_2aoJe.js";/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const p=l("TrendingDown",[["polyline",{points:"22 17 13.5 8.5 8.5 13.5 2 7",key:"1r2t7k"}],["polyline",{points:"16 17 22 17 22 11",key:"11uiuu"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const g=l("TrendingUp",[["polyline",{points:"22 7 13.5 15.5 8.5 10.5 2 17",key:"126l90"}],["polyline",{points:"16 7 22 7 22 13",key:"kwv8wd"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const b=l("Wallet",[["path",{d:"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1",key:"18etb6"}],["path",{d:"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4",key:"xoc0q4"}]]),f={brand:"bg-brand-soft text-brand",gold:"bg-gold-soft text-[#8a5a00]",info:"bg-info-soft text-info",danger:"bg-danger-soft text-danger"};function j({label:c,value:o,icon:d,hint:t,delta:s,accent:x="brand",loading:n=!1}){const a=s!=null&&Number.isFinite(s),i=a&&s>=0;return e.jsxs(m,{className:"p-5",children:[e.jsxs("div",{className:"flex items-center justify-between gap-3",children:[e.jsx("p",{className:"text-sm font-medium text-muted",children:c}),e.jsx("span",{className:r("grid h-9 w-9 shrink-0 place-items-center rounded-xl",f[x]),children:e.jsx(d,{className:"h-[18px] w-[18px]"})})]}),n?e.jsx("div",{className:"mt-3 h-8 w-28 animate-pulse rounded-lg bg-line/70"}):e.jsx("p",{className:"mt-2 text-[1.65rem] font-semibold leading-tight tracking-tight text-ink",children:o}),(t||a&&!n)&&e.jsxs("div",{className:"mt-2 flex items-center gap-2 text-xs",children:[a&&!n&&e.jsxs("span",{className:r("inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium",i?"bg-success-soft text-success":"bg-danger-soft text-danger"),dir:"ltr",children:[i?e.jsx(g,{className:"h-3.5 w-3.5"}):e.jsx(p,{className:"h-3.5 w-3.5"}),(i?"+":"")+Math.round(s*100)+"%"]}),t&&e.jsx("span",{className:"text-faint",children:t})]})]})}export{j as S,g as T,b as W};
