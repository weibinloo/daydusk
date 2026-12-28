// Brings the page to life with sky.js: the panel you can try, and every picture of the sky.
{
  const el = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)];
  const base = copy(week[TODAY]); // Thursday, 9:00 to 18:00 with lunch at 12:00

  // ---------- working time in sky colours, with breaks as gaps ----------
  const stretches = d => { const c = [d.start, ...clean(d).flat(), d.end], out = []; for (let i = 0; i < c.length; i += 2) if (c[i + 1] > c[i]) out.push([c[i], c[i + 1]]); return out; };
  const slice = (d, a, b) => { const D = d.end - d.start, n = b - a; return `--full:${D / n * 100}%;--pos:${D === n ? 0 : (a - d.start) / (D - n) * 100}%`; };
  const bar = (d, now) => {
    const pc = m => (m - d.start) / (d.end - d.start) * 100, pieces = [];
    stretches(d).forEach(([a, b]) => now > a && now < b ? pieces.push([a, now, 1], [now, b, 0]) : pieces.push([a, b, now >= b]));
    return pieces.map(([a, b, gone]) => `<i class="${gone ? "gone" : ""}" style="left:${pc(a)}%;width:${pc(b) - pc(a)}%;${slice(d, a, b)}"></i>`).join("")
      + clean(d).filter(([a, b]) => pc(b) - pc(a) > 3.3).map(([a, b]) => `<u style="left:calc(${pc(a)}% + 4px);width:calc(${pc(b) - pc(a)}% - 8px)"></u>`).join("")
      + (now >= d.start ? `<em style="left:${pc(now)}%"></em>` : "");
  };

  // ---------- the panel, as the app draws it ----------
  const quiet = s => s.state === "done" || s.state === "off";
  const picture = (box, s, foot, name = label(s)) => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    box.innerHTML = scene(w, h, s, { side: w / h > 1.6 }) + `<div class="txt"><div class="lab">${name}</div><div class="num">${number(s)}</div></div><div class="foot">${foot}</div>`;
  };
  const menuItem = s => glyph(s) + (quiet(s) ? "" : `<span>${s.state === "before" ? "in " + dur(s.d.start - s.now) : dur(s.left)}</span>`);
  function controls(s, edited, still = false) { // still: a picture of the buttons, not buttons
    const d = s.d, now = s.now, button = (what, text, off, name) => still ? `<span class="key ${what.includes("step") ? "step" : ""}">${text}</span>` : `<button type="button" ${what} ${off ? "disabled" : ""} ${name ? `aria-label="${name}"` : ""}>${text}</button>`;
    const row = (text, buttons) => `<div class="line"><span>${text}</span><span class="grp">${buttons}</span></div>`;
    const last = `<div class="line last"><span>${edited ? "Changed for today only" : "Tomorrow 9:00–15:00"}</span>${edited && !still ? `<button type="button" class="link" data-do="reset">Undo changes</button>` : `<span class="link">${edited ? "Undo changes" : "Settings…"}</span>`}</div>`;
    if (s.state === "off") return row("Not working today", button(`data-do="on"`, "Work today")) + last;
    if (s.state === "done") return row(`Finished at ${hhmm(d.end)}`, button(`data-do="more"`, "Still working", now + 30 > LATEST)) + last;
    const pc = m => (m - d.start) / (d.end - d.start) * 100, hours = []; for (let h = Math.ceil(d.start / 60); h * 60 <= d.end; h++) hours.push(h);
    return `<div class="tl"><div class="bar">${bar(d, now)}</div><div class="hours">${hours.map(h => `<span style="left:${pc(h * 60)}%">${h}</span>`).join("")}</div></div>`
      + row("Finish", button(`class="step" data-do="less"`, "−", d.end - 15 <= Math.max(now, d.start), "Finish 15 minutes earlier") + `<b>${hhmm(d.end)}</b>` + button(`class="step" data-do="plus"`, "+", d.end >= LATEST, "Finish 15 minutes later"))
      + (s.state === "before" ? row("Early today?", button(`data-do="start"`, "Start now") + button(`data-do="off"`, "Day off"))
        : s.brk ? row(`Break until ${hhmm(s.brk[1])}`, button(`data-do="back"`, "End break"))
        : row("Break now", [15, 30, 60].map(m => button(`data-break="${m}"`, m === 60 ? "1h" : m + "m", now + m >= d.end, m === 60 ? "Take a 1 hour break" : `Take a ${m} minute break`)).join("")))
      + last;
  }

  // ---------- the live day at the top ----------
  const LATEST = 1200, clock = el("clock"), sky = el("sky"), LOWER = [0, .56, .74, .9];
  let today = copy(base), edited = false;
  el("panel").innerHTML = `<div class="sky"></div><div></div>`;
  const [view, keys] = el("panel").children;
  function draw() {
    clock.max = today.end + 30;
    const now = +clock.value, s = at(now, today), done = s.state === "done";
    sky.innerHTML = scene(sky.clientWidth, sky.clientHeight, s, { side: sky.clientWidth > 860, arc: false, sun: false, moon: 0, plain: sky.clientWidth < sky.clientHeight, stops: LOWER });
    picture(view, s, s.state === "off" ? `<span></span><span>Back Friday 9:00</span><span></span>` : `<span>${hhmm(today.start)}</span><span>${done ? short(s.all) + " done" : Math.round(s.p * 100) + "% done"}</span><span>${hhmm(today.end)}</span>`);
    el("item").innerHTML = menuItem(s); el("item").classList.toggle("dim", s.state === "break");
    el("bartime").textContent = el("time").textContent = hhmm(now);
    keys.innerHTML = controls(s, edited);
    clock.setAttribute("aria-valuetext", `${hhmm(now)}. ${label(s)} ${quiet(s) ? "" : dur(s.state === "before" ? today.start - now : s.left)}`);
  }
  keys.addEventListener("click", e => {
    const hit = e.target.closest("button"); if (!hit) return;
    const what = hit.dataset.do, now = +clock.value; stop();
    edited = what !== "reset";
    if (hit.dataset.break) today.breaks.push([now, now + +hit.dataset.break]);
    if (what === "less") today.end -= 15;
    if (what === "plus") today.end += 15;
    if (what === "more") today.end = Math.ceil((now + 30) / 15) * 15;
    if (what === "start") today.start = now;
    if (what === "off" || what === "on") today.on = what === "on";
    if (what === "back") today.breaks = clean(today).map(([a, b]) => now >= a && now < b ? [a, now] : [a, b]);
    if (what === "reset") today = copy(base);
    draw();
    // The buttons were redrawn, so give the keyboard its place back and say what changed.
    const same = [...keys.querySelectorAll("button:enabled")]; (same.find(b => what ? b.dataset.do === what : b.dataset.break === hit.dataset.break) || same[0])?.focus({ preventScroll: true });
    const s = at(now, today); el("said").textContent = `${label(s)} ${quiet(s) ? "" : dur(s.left)}. Finish ${hhmm(today.end)}.`;
  });
  clock.addEventListener("input", () => { stop(); draw(); });

  // On arrival the morning runs by once, up to 15:18.
  let running = 0; const stop = () => { cancelAnimationFrame(running); running = 0; };
  const goal = +clock.value;
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && !document.hidden) {
    const from = 535, length = 2600; let began;
    clock.value = from;
    const step = t => { began ??= t; const x = Math.min(1, (t - began) / length); clock.value = Math.round(from + (goal - from) * (1 - (1 - x) ** 3)); draw(); running = x < 1 ? requestAnimationFrame(step) : 0; };
    running = requestAnimationFrame(step);
  }

  // ---------- the still pictures further down ----------
  function stills() {
    all(".sky[data-at]").forEach(box => {
      const s = at(+box.dataset.at, base), w = box.clientWidth, h = box.clientHeight;
      if ("bare" in box.dataset) box.innerHTML = scene(w, h, s, { side: w / h > 2, arc: s.state !== "done" }); else picture(box, s, `<span>${hhmm(s.now)}</span>`);
    });
  }
  all("[data-bar]").forEach(box => box.insertAdjacentHTML("afterbegin", menuItem(at(+box.dataset.bar, base))));
  const early = copy(base); early.end = 1020;
  el("change").innerHTML = controls(at(918, early), true, true);
  const shifts = [mk(1, 540, 1080, [[720, 780]]), mk(1, 420, 900, [[660, 690]]), mk(0, 0, 0, []), mk(1, 780, 1320, [[1020, 1080]]), mk(1, 540, 900, [[720, 750]]), mk(0, 0, 0, []), mk(0, 0, 0, [])];
  el("week").innerHTML = shifts.map((d, i) => {
    const y = m => (m - 360) / 1020 * 100;
    return `<div><span>${DAYS[i].slice(0, 3)}</span><span class="col">${d.on ? stretches(d).map(([a, b]) => `<i style="top:${y(a)}%;height:${y(b) - y(a)}%;${slice(d, a, b)}"></i>`).join("") : ""}</span><span>${d.on ? short(total(d)).replace("h 30m", "½h") : "Off"}</span></div>`;
  }).join("");

  const watch = new ResizeObserver(() => { if (!running) draw(); stills(); });
  watch.observe(sky); draw(); stills();

  // A phone can't install a Mac app, so offer to pass the page on.
  if (!/Macintosh/.test(navigator.userAgent) || navigator.maxTouchPoints > 1) {
    const send = el("send"); el("away").hidden = false;
    send.textContent = navigator.share ? "Send this page to my Mac" : "Copy the link";
    send.addEventListener("click", async () => {
      const url = location.href.split("#")[0] + "#get";
      try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); send.textContent = "Copied"; } } catch { /* closed without choosing */ }
    });
  }
}
