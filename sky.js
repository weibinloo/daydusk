// The dayFall landscape, drawn from the time of day. The app has the same drawing in Swift.
// ---------- time logic: work left = time until finish, minus breaks ----------
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], TODAY = 3;
const mk = (on, start, end, breaks) => ({ on, start, end, breaks });
const week = [mk(1, 540, 1080, [[720, 780]]), mk(1, 540, 1080, [[720, 780]]), mk(1, 600, 1140, [[780, 840]]), mk(1, 540, 1080, [[720, 780]]), mk(1, 540, 900, [[720, 750]]), mk(0, 540, 1080, []), mk(0, 540, 1080, [])];
const copy = d => mk(d.on, d.start, d.end, d.breaks.map(b => [...b]));
function clean(d) { // clip breaks to working hours and join overlaps
  const out = [];
  d.breaks.map(([a, b]) => [Math.max(a, d.start), Math.min(b, d.end)]).filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0])
    .forEach(b => { const l = out[out.length - 1]; if (l && b[0] <= l[1]) l[1] = Math.max(l[1], b[1]); else out.push([...b]); });
  return out;
}
const len = (a, b) => Math.max(0, b - a);
const work = (d, a, b) => len(Math.max(a, d.start), Math.min(b, d.end)) - clean(d).reduce((n, [s, e]) => n + len(Math.max(s, a), Math.min(e, b)), 0);
const total = d => work(d, d.start, d.end);
const hhmm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
const parts = m => m >= 60 ? [[Math.floor(m / 60), "h"], [String(m % 60).padStart(2, "0"), "m"]] : [[m, "m"]];
const dur = m => parts(m).map(x => x.join("")).join(" ");
const short = m => dur(m).replace(" 00m", "");
const big = m => parts(m).map(([v, u]) => `${v}<i>${u}</i>`).join("");
function at(now, d) {
  const br = clean(d), all = total(d), left = now < d.start ? all : work(d, now, d.end), brk = br.find(([s, e]) => now >= s && now < e);
  const state = !d.on ? "off" : now < d.start ? "before" : now >= d.end ? "done" : brk ? "break" : left <= 60 ? "last" : "work";
  return { now, d, br, all, left, brk, state, p: all ? 1 - left / all : 1, next: br.find(([s]) => s > now) };
}
const label = s => ({ before: "Work starts in", work: "Work left", break: "On a break, work left", last: "Work left", done: "That’s the day", off: "Enjoy it" })[s.state];
const number = s => ({ before: big(s.d.start - s.now), done: "Done", off: "Day off" })[s.state] || big(s.left);
const upNext = () => { for (let i = 1; i < 8; i++) { const j = (TODAY + i) % 7; if (week[j].on) return { i, day: DAYS[j], d: week[j] }; } return null; };
const back = (time = true) => { const n = upNext(); return n ? `Back ${n.day}${time ? " " + hhmm(n.d.start) : ""}` : "No workdays set"; };
const tiny = s => s.state === "before" ? "Starts " + hhmm(s.d.start) : s.state === "break" ? "Break until " + hhmm(s.brk[1]) : s.state === "done" || s.state === "off" ? back(false) : "Ends " + hhmm(s.d.end);

// ---------- colour ----------
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * clamp(t)).toString(16).padStart(2, "0")).join("");
const STOPS = [0, .5, .7, .86];
const KEYS = [ // progress, four sky colours from top to horizon, land
  [-.12, "#0f1538", "#2c2f68", "#6b4f83", "#c07f8c", "#2b3050"], [0, "#2a3a80", "#67528c", "#cf7689", "#ffc79e", "#3c4a66"],
  [.06, "#1b6189", "#2c7690", "#83bdb4", "#ffe6c4", "#2f6a68"], [.3, "#175ea8", "#2a78bb", "#7ebae4", "#e4f3f3", "#2f7560"],
  [.5, "#1359ad", "#2874c4", "#74b3ea", "#dcf0fb", "#2f7850"], [.64, "#2b5798", "#7d7089", "#e6ac74", "#ffe2a4", "#6b7040"],
  [.78, "#4b4a88", "#ac6350", "#ee9f4c", "#ffd77f", "#7a5a35"], [.9, "#33276b", "#93406a", "#ec6f4c", "#ffb066", "#5a3348"],
  [.97, "#1a1646", "#4f2c66", "#a84a6a", "#e88a6a", "#33284a"], [1, "#070b24", "#141a44", "#2a2c63", "#4b4684", "#141a38"],
];
function palette(p) {
  p = clamp(p, KEYS[0][0], 1); let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = (p - a[0]) / (b[0] - a[0]); return [1, 2, 3, 4, 5].map(k => mix(a[k], b[k], t));
}

// ---------- landscape ----------
const STARS = Array.from({ length: 46 }, (_, i) => [(i * 61.8) % 100, (i * 37.3 + (i % 5) * 7) % 60, .5 + (i % 3) * .32]);
let uid = 0;
const f1 = n => n.toFixed(1), poly = (pts, fill, o = "") => `<polygon points="${pts.map(q => f1(q[0]) + "," + f1(q[1])).join(" ")}" fill="${fill}" ${o}/>`;
function geometry(w, h, side) {
  const hy = h * .79, cx = side ? w * .68 : w / 2, rx = side ? w * .275 : Math.min(w * .41, h * 1.2), ry = hy - Math.max(20, h * .13);
  return { hy, cx, rx, ry, pt: p => [cx - rx * Math.cos(Math.PI * p), hy - ry * Math.sin(Math.PI * p)] };
}
const arcPath = (g, a, b) => Array.from({ length: 41 }, (_, i) => { const [x, y] = g.pt(a + (b - a) * i / 40); return (i ? "L" : "M") + f1(x) + " " + f1(y); }).join("");
// sun: false leaves out the sun, plain leaves out the clouds and the house, and stops move the sky's colours up or down.
function scene(w, h, s, { side = false, arc = true, moon = s.state === "done" ? 1 : 0, mono = false, sun = true, plain = false, stops = STOPS } = {}) {
  const id = "g" + uid++, g = geometry(w, h, side), { hy } = g, night = s.state === "done", pre = s.state === "before", off = s.state === "off", rich = w > 200;
  const t = off ? .2 : pre ? Math.max(-.12, -(s.d.start - s.now) / 300) : s.p, r = Math.max(5.5, h * .036), [sx, sy] = g.pt(off ? .3 : clamp(s.p));
  const showArc = arc && !night && !off, dots = showArc ? s.br.map(([a]) => g.pt(work(s.d, s.d.start, a) / s.all)) : [];
  const hill = (y, amp, f, ph) => x => y + Math.sin(x / w * f + ph) * amp * h + Math.sin(x / w * f * 2.3 + ph * 2) * amp * .4 * h;
  const land = (fn, fill, o = "") => `<path d="M0 ${f1(fn(0))}${Array.from({ length: 30 }, (_, i) => { const x = w * (i + 1) / 30; return `L${f1(x)} ${f1(fn(x))}`; }).join("")}V${h}H0Z" fill="${fill}" ${o}/>`;
  const track = `<path d="${arcPath(g, 0, 1)}" fill="none" stroke="#fff" stroke-opacity="${mono ? .6 : .5}" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round"/>${s.p > 0 ? `<path d="${arcPath(g, 0, s.p)}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>` : ""}`;
  const crescent = (x, y, k) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${k})"><circle r="2.7" fill="#dfe4ff" opacity=".07"/><circle r="2" fill="#dfe4ff" opacity=".07"/><path d="M.5-1.25A1.35 1.35 0 1 0 1.25.6 1.1 1.1 0 0 1 .5-1.25Z" fill="#f4f2ff"/></g>`;
  const open = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">`;
  if (mono) return `${open}${showArc ? track + dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r * .6}" fill="#6d7b92" stroke="#fff" stroke-width="1.8"/>`).join("") : ""}${night ? crescent(g.cx, hy - g.ry + r * .5, r) : pre || off ? "" : `<circle cx="${sx}" cy="${sy}" r="${r * 1.1}" fill="#fff"/>`}<path d="M${w * .06} ${hy + h * .035}H${w * .94}" stroke="#fff" stroke-opacity=".6" stroke-width="1.5" stroke-linecap="round"/></svg>`;

  const [c1, c2, c3, c4, ground] = palette(t), low = 1 - Math.sin(Math.PI * clamp(t)), dark = night ? 1 : pre ? .8 : clamp((t - .62) / .34);
  const lit = night || pre || t > .86, starA = night ? .95 : pre ? .6 : clamp((t - .88) * 6) * .8;
  const front = mix(ground, "#0a0f24", .72), near = mix(ground, "#0a0f24", .3), mid = mix(ground, c4, .22), far = mix(ground, c4, .5);
  const nearY = hill(hy + h * .035, .016, 7, side ? 1.2 : .4), midY = hill(hy - h * .025, .022, 5, 2.1), frontY = hill(h * .885, .008, 6, .9);
  const by = hy + h * .05, lightL = clamp(1 - t * 1.7), lightR = clamp(t * 1.9 - .8) * (night ? 0 : 1);
  const peaks = side ? [[.79, .2, .12], [.6, .27, .13], [.7, .15, .1], [.2, .08, .2]] : [[.72, .19, .15], [.27, .22, .16], [.5, .1, .15]];
  const mountains = peaks.map(([x, H, W]) => {
    const X = x * w, T = by - H * h, L = X - W * w, R = X + W * w, mx = k => X + k * w, y = k => by - H * h * k;
    const seam = [[X, T], [mx(.018), y(.72)], [mx(-.012), y(.45)], [mx(.02), y(.2)], [mx(.0), by]], sun = mix(c4, "#ffffff", .25), shade = mix(far, "#141a3c", .22);
    const cap = k => [X + (k < 0 ? L - X : R - X) * .27, T + H * h * .27], snow = mix(mix("#ffffff", c4, .35), c2, night ? .72 : dark * .4);
    return poly([[L, by], ...seam], mix(shade, sun, lightL * .5)) + poly([[R, by], ...seam], mix(shade, sun, lightR * .5))
      + (H > .16 ? poly([[X, T], cap(-1), [mx(-W * .12), T + H * h * .2], [mx(-.004), T + H * h * .33], [mx(W * .12), T + H * h * .21], cap(1)], snow, 'opacity=".85"') : "");
  }).join("");
  const cloud = (x, y, k, o) => `<g opacity="${o}" fill="${mix("#ffffff", c3, clamp(low * .8 - .1))}" transform="translate(${f1(x)} ${f1(y)}) scale(${f1(k * 10) / 10})"><rect x="-22" y="-5" width="44" height="10" rx="5"/><circle cx="-7" cy="-6" r="8"/><circle cx="6" cy="-9" r="10.5"/><circle cx="15" cy="-3" r="6"/></g>`;
  const cA = night ? .07 : pre ? .16 : .3 + .4 * (1 - low), k = h / 260, drift = clamp(t) * .1;
  const clouds = (plain ? [] : side ? [[.42, .17, .8], [.9, .36, 1]] : rich ? [[.1, .2, 1.1], [.84, .15, .9], [.93, .42, 1.2]] : [[.88, .17, 1]]).map(([x, y, z]) => cloud((x + drift) * w - w * .05, y * h, z * k * (w > 700 ? .8 : 1), cA)).join("");
  const mist = pre ? .4 : clamp(1 - t / .2) * .75;
  const tree = (x, z) => { const y = nearY(x * w) + 1, H = h * .085 * z, W = H * .3, X = x * w; return poly([[X - W, y], [X, y - H * .72], [X + W, y]], mix(front, near, .25)) + poly([[X - W * .72, y - H * .38], [X, y - H], [X + W * .72, y - H * .38]], mix(front, near, .25)); };
  const trees = (side ? [.05, .085, .13, .44, .475, .93, .965] : rich ? [.05, .09, .125, .34, .375, .86, .9, .955] : [.07, .13, .9]).map((x, i) => tree(x, .8 + (i % 3) * .25)).join("");
  const hx = w * (side ? .32 : .74), hw = Math.max(13, h * .092), hyy = nearY(hx) + 2, top = hyy - hw * .62;
  const wall = mix("#f6ecdf", front, dark * .82), roof = mix("#a54f3d", front, dark * .8), pane = lit ? "#ffd987" : mix("#6d8797", front, dark * .6);
  const home = `${lit ? `<circle cx="${f1(hx - hw * .22)}" cy="${f1(top + hw * .3)}" r="${f1(hw * 1.5)}" fill="url(#${id}w)"/>` : ""}
    <rect x="${f1(hx + hw * .22)}" y="${f1(top - hw * .5)}" width="${f1(hw * .15)}" height="${f1(hw * .42)}" fill="${roof}"/>
    ${lit ? `<path d="M${f1(hx + hw * .3)} ${f1(top - hw * .56)}q${f1(hw * .2)} ${f1(-hw * .25)} 0 ${f1(-hw * .5)}t${f1(hw * .06)} ${f1(-hw * .5)}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="${f1(hw * .1)}" stroke-linecap="round"/>` : ""}
    <rect x="${f1(hx - hw * .52)}" y="${f1(top)}" width="${f1(hw * 1.04)}" height="${f1(hw * .7)}" fill="${wall}"/>${poly([[hx - hw * .68, top + 1], [hx - hw * .34, top - hw * .42], [hx + hw * .34, top - hw * .42], [hx + hw * .68, top + 1]], roof)}
    <rect x="${f1(hx - hw * .36)}" y="${f1(top + hw * .15)}" width="${f1(hw * .28)}" height="${f1(hw * .28)}" rx="1" fill="${pane}"/><rect x="${f1(hx + hw * .1)}" y="${f1(top + hw * .15)}" width="${f1(hw * .22)}" height="${f1(hw * .47)}" rx="1" fill="${mix(roof, front, .35)}"/>`;
  const villA = night ? 1 : clamp((t - .93) * 14), village = villA && rich ? (side ? [.5, .53, .57, .86, .89] : [.17, .2, .235, .52, .555, .59]).map((x, i) => `<rect x="${f1(x * w)}" y="${f1(midY(x * w) + h * (.012 + (i % 2) * .012))}" width="${f1(h * .011)}" height="${f1(h * .013)}" fill="#ffd987" opacity="${villA * .9}"/>`).join("") : "";
  const birdA = !pre && !night && t < .34 && rich ? .8 : 0, bird = (x, y, z) => `<path d="M${f1(x - 5 * z)} ${f1(y - 2 * z)}q${2.6 * z} ${-1.6 * z} ${5 * z} ${2 * z}q${2.4 * z} ${-3.6 * z} ${5 * z} ${-2 * z}" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity="${birdA}"/>`;
  const birds = birdA ? bird(w * (side ? .62 : .66) + t * w * .3, h * .3, k) + bird(w * (side ? .67 : .73) + t * w * .3, h * .26, k * .8) + bird(w * (side ? .66 : .71) + t * w * .3, h * .35, k * .7) : "";
  const sunC = mix("#fffdf0", t > .5 ? "#ffb765" : "#ffe0ae", low), moonY = hy - g.ry + r * .5 + (1 - moon) * h * .3;
  return `${open}<defs>
    <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${[c1, c2, c3, c4].map((c, i) => `<stop offset="${stops[i]}" stop-color="${c}"/>`).join("")}</linearGradient>
    <radialGradient id="${id}s"><stop offset="0" stop-color="${sunC}" stop-opacity=".9"/><stop offset="1" stop-color="${sunC}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}w"><stop offset="0" stop-color="#ffcf73" stop-opacity=".6"/><stop offset="1" stop-color="#ffcf73" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c4}" stop-opacity="0"/><stop offset=".6" stop-color="${mix(c4, "#ffffff", .4)}"/><stop offset="1" stop-color="${c4}" stop-opacity="0"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#${id})"/>
    ${starA ? `<g fill="#fff" opacity="${starA}">${STARS.map(([x, y, q]) => `<circle cx="${f1(x * w / 100)}" cy="${f1(y * h / 100)}" r="${q}"/>`).join("")}</g>` : ""}
    ${clouds}${birds}${showArc ? track : ""}
    ${moon ? `<g opacity="${moon}">${crescent(g.cx, moonY, r)}</g>` : ""}
    ${night || pre || !sun ? "" : `<circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(r * (3.2 + low * 2))}" fill="url(#${id}s)"/><circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(r * (1 + low * .25))}" fill="${mix(sunC, "#ffffff", .35)}"/>`}
    ${dots.map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * .62)}" fill="${c1}" stroke="#fff" stroke-width="1.8" ${Math.hypot(x - sx, y - sy) < r ? 'opacity="0"' : ""}/>`).join("")}
    ${mountains}${mist ? `<rect y="${f1(hy - h * .14)}" width="${w}" height="${f1(h * .2)}" fill="url(#${id}m)" opacity="${mist}"/>` : ""}
    ${land(midY, mid)}${village}${land(nearY, near)}${trees}${plain ? "" : home}${land(frontY, front)}</svg>`;
}
function glyph(s) {
  if (s.state === "done" || s.state === "off") return `<svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true"><path d="M9.2 1.2A6 6 0 1 0 14 9.4 4.9 4.9 0 0 1 9.2 1.2Z" fill="currentColor"/></svg>`;
  const p = clamp(s.p), x = 10 - 7.5 * Math.cos(Math.PI * p), y = 11 - 8 * Math.sin(Math.PI * p);
  return `<svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true"><path d="M2.5 11A7.5 8 0 0 1 17.5 11" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="1.3"/><path d="M.5 12.6h19" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="2.7" fill="currentColor"/></svg>`;
}
