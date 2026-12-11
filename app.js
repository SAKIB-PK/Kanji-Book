// questions.js এর প্রতিটি লাইন থেকে শব্দ ও Furigana তৈরি
const W = QUESTIONS.map((q, i) => {
  let w = "",
    h = "";
  for (const t of q.ruby.split(" ")) {
    const [base, rt] = t.split(":");
    w += base;
    h += rt ? `<ruby>${base}<rt>${rt}</rt></ruby>` : base;
  }
  return { i, w, h, r: q.reading, bn: q.bn, en: q.en };
});
const $ = (s) => document.querySelector(s),
  v = $("#v"),
  P = 15;
const shuf = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const KEY = "kanji-exam";
let S = { hist: [], wrong: [] },
  note = "এই ব্রাউজারে সেভ হচ্ছে";
try {
  S = Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {});
} catch (e) {}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) {
    note = "এই ব্রাউজারে সেভ করা যাচ্ছে না";
  }
}
let tab = "exam",
  Q = null;
const parts = () =>
  Array.from(
    { length: Math.ceil(W.length / P) },
    (_, p) =>
      `<option value="${p}">Part ${p + 1} (শব্দ ${p * P + 1}–${Math.min(p * P + P, W.length)})</option>`,
  ).join("");
function go(t) {
  tab = t;
  document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("on", b.dataset.t == t));
  ({ exam: () => (Q ? ask() : setup()), card: cards, hist })[t]();
}
document.querySelectorAll("nav button").forEach((b) => (b.onclick = () => go(b.dataset.t)));
function setup() {
  v.innerHTML = `<label for="md">উত্তর দেওয়ার ধরন</label><select id="md"><option value="r">Furigana (読み方) বাছাই</option><option value="b">বাংলা অর্থ বাছাই</option><option value="s">বাক্যে শূন্যস্থান পূরণ (শব্দ ১–৪৫)</option><option value="t">Furigana লিখে উত্তর</option></select>
<h2>সব শব্দ থেকে (Shuffle)</h2><label for="n">প্রশ্ন সংখ্যা</label><select id="n"><option>5</option><option>10</option><option>20</option><option>50</option><option>100</option><option value="${W.length}">${W.length} (সব)</option></select><div class="row"><button class="go" id="a">পরীক্ষা শুরু</button></div>
<h2>Part অনুযায়ী</h2><select id="p" aria-label="Part">${parts()}</select><div class="row"><button class="go" id="b">এই Part-এর পরীক্ষা</button></div>
${S.wrong.length ? `<div class="row"><button id="c">ভুল করা শব্দ আবার দিন (${S.wrong.length})</button></div>` : ""}`;
  const md = () => $("#md").value;
  $("#a").onclick = () => start(shuf(W).slice(0, +$("#n").value), md(), "সব শব্দ");
  $("#b").onclick = () => {
    const p = +$("#p").value;
    start(shuf(W.slice(p * P, p * P + P)), md(), "Part " + (p + 1));
  };
  if ($("#c")) $("#c").onclick = () => start(shuf(S.wrong.map((i) => W[i])), md(), "ভুল শব্দ");
}
function start(list, mode, name) {
  if (mode == "s") list = list.filter((q) => SENTENCES[q.i]);
  if (!list.length) return alertBox("বাক্যের পরীক্ষা এখন শুধু প্রথম ৪৫টি শব্দে (Part ১–৩) আছে।");
  Q = { list, mode, name, k: 0, res: [] };
  prep();
  ask();
}
function alertBox(text) {
  let p = $("#msg");
  if (!p) v.prepend((p = Object.assign(document.createElement("p"), { id: "msg", role: "alert" })));
  p.textContent = text;
  p.scrollIntoView();
}
function prep() {
  const q = Q.list[Q.k],
    f = Q.mode == "b" ? "bn" : Q.mode == "s" ? "w" : "r";
  Q.done = null;
  if (Q.mode == "t") return;
  const seen = new Set([q[f]]),
    o = [q];
  for (const x of shuf(Q.mode == "s" ? W.filter((y) => SENTENCES[y.i]) : W)) {
    if (o.length == 4) break;
    if (x.w != q.w && !seen.has(x[f])) {
      seen.add(x[f]);
      o.push(x);
    }
  }
  Q.opts = shuf(o);
}
const norm = (s) =>
  s
    .normalize("NFKC")
    .replace(/[\s・･、,]/g, "")
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
// উত্তর দেওয়ার পর শূন্যস্থানে Furigana সহ শব্দটি বসে
function sentence(q, d) {
  const [jp, bn] = SENTENCES[q.i];
  return `<p class="jp sent">${d ? jp.replace("＿＿", `<b>${q.h}</b>`) : jp}</p><p class="m">${bn}</p>`;
}
function ask() {
  const q = Q.list[Q.k],
    t = Q.mode == "t",
    f = Q.mode == "b" ? "bn" : Q.mode == "s" ? "w" : "r",
    d = Q.done;
  v.innerHTML = `<p class="m">${Q.name}: প্রশ্ন ${Q.k + 1} / ${Q.list.length} । সঠিক ${Q.res.filter((x) => x.ok).length}</p><div class="box">${Q.mode == "s" ? sentence(q, d) : `<div class="jp big">${q.w}</div>`}${d ? `<div class="stamp" style="color:var(--${d.ok ? "ok" : "no"})">${d.ok ? "○" : "×"}</div><p><b>${d.ok ? "সঠিক!" : "ভুল"}</b></p><p>সঠিক উত্তর: <span class="jp">${Q.mode == "s" ? `${q.w}（${q.r}）` : q.r}</span></p><p>${q.bn} <span class="m">(${q.en})</span></p>` : ""}</div>
${
  t
    ? `<div class="row"><input id="in" lang="ja" autocomplete="off" aria-label="Furigana" placeholder="হিরাগানায় লিখুন" ${d ? "disabled" : ""}></div>${d ? "" : '<div class="row"><button class="go" id="s">উত্তর দিন</button></div>'}`
    : `<div class="opts">${Q.opts.map((o, i) => `<button class="${f != "bn" ? "jp" : ""} ${d ? (o === q ? "ok" : i === d.pick ? "no" : "") : ""}" data-i="${i}" ${d ? "disabled" : ""}>${o[f]}${d && o === q ? " ✓" : d && i === d.pick ? " ✗" : ""}</button>`).join("")}</div>`
}
<div class="row"><button id="x">পরীক্ষা বন্ধ</button>${d ? `<button class="go" id="nx">${Q.k + 1 < Q.list.length ? "পরের প্রশ্ন" : "ফলাফল দেখুন"}</button>` : ""}</div>`;
  if (t) {
    const inp = $("#in");
    inp.value = d ? d.text : "";
    if (!d) {
      const sub = () => {
        if (inp.value.trim()) answer(norm(inp.value) == norm(q.r), null, inp.value);
      };
      $("#s").onclick = sub;
      inp.onkeydown = (e) => {
        if (e.key == "Enter" && !e.isComposing) sub();
      };
      inp.focus();
    }
  } else
    v.querySelectorAll(".opts button").forEach(
      (b) =>
        (b.onclick = () => {
          const i = +b.dataset.i;
          answer(Q.opts[i] === q, i);
        }),
    );
  $("#x").onclick = () => {
    Q = null;
    setup();
  };
  if (d) {
    $("#nx").onclick = () => {
      if (++Q.k < Q.list.length) {
        prep();
        ask();
      } else finish();
    };
    $("#nx").focus();
  }
}
function answer(ok, pick, text) {
  const q = Q.list[Q.k];
  Q.done = { ok, pick, text };
  Q.res.push({ q, ok });
  const s = new Set(S.wrong);
  ok ? s.delete(q.i) : s.add(q.i);
  S.wrong = [...s];
  S.at = Date.now();
  save();
  ask();
}
function finish() {
  const n = Q.res.length,
    c = Q.res.filter((x) => x.ok).length,
    bad = Q.res.filter((x) => !x.ok).map((x) => x.q),
    { mode, name } = Q;
  S.hist.unshift({ t: Date.now(), name, mode, c, n });
  S.hist = S.hist.slice(0, 100);
  S.at = Date.now();
  save();
  Q = null;
  v.innerHTML = `<div class="box"><p>${name}</p><div class="big">${c} / ${n}</div><p>${Math.round((c / n) * 100)}% সঠিক, ভুল ${n - c}টি</p></div>
<div class="row"><button id="h">নতুন পরীক্ষা</button>${bad.length ? '<button class="go" id="re">ভুলগুলো আবার</button>' : ""}</div>
${bad.length ? "<h2>ভুল হওয়া শব্দের সঠিক উত্তর</h2><ul>" + bad.map((q) => `<li><span class="jp">${q.w}（${q.r}）</span><br>${q.bn} <span class="m">${q.en}</span></li>`).join("") + "</ul>" : ""}`;
  $("#h").onclick = setup;
  if (bad.length) $("#re").onclick = () => start(shuf(bad), mode, "ভুল শব্দ");
}
let deck = null,
  k = 0,
  sel = "all";
function cards() {
  const load = (mix) => {
    deck = sel == "all" ? [...W] : W.slice(sel * P, sel * P + P);
    if (mix) deck = shuf(deck);
    k = 0;
  };
  if (!deck) load();
  v.innerHTML = `<select id="cp" aria-label="Part"><option value="all">সব ${W.length}টি শব্দ</option>${parts()}</select><div class="flip" tabindex="0" role="button" aria-label="কার্ড উল্টান"><div class="in"><div class="face box"></div><div class="face back box"></div></div></div><p class="m" id="c"></p><div class="row"><button id="pv">আগের</button><button id="mx">Shuffle</button><button class="go" id="nx">পরের</button></div>`;
  const fl = $(".flip"),
    [a, b] = v.querySelectorAll(".face"),
    sh = () => {
      const q = deck[k];
      fl.classList.remove("f");
      a.innerHTML = `<div class="jp big">${q.w}</div><p class="m">উত্তর দেখতে চাপুন</p>`;
      b.innerHTML = "";
      $("#c").textContent = `কার্ড ${k + 1} / ${deck.length}`;
    };
  const flip = () => {
    const q = deck[k];
    b.innerHTML = `<div class="jp big">${q.h}</div><p style="font-size:1.4rem">${q.bn}</p><p class="m">${q.en}</p>`;
    fl.classList.toggle("f");
  };
  fl.onclick = flip;
  fl.onkeydown = (e) => {
    if (e.key == "Enter" || e.key == " ") {
      e.preventDefault();
      flip();
    }
  };
  $("#cp").value = sel;
  $("#cp").onchange = (e) => {
    sel = e.target.value;
    load();
    sh();
  };
  $("#pv").onclick = () => {
    k = (k - 1 + deck.length) % deck.length;
    sh();
  };
  $("#nx").onclick = () => {
    k = (k + 1) % deck.length;
    sh();
  };
  $("#mx").onclick = () => {
    load(true);
    sh();
  };
  sh();
}
function hist() {
  v.innerHTML = `<p class="m">${note}</p>${S.hist.length ? "<ul>" + S.hist.map((h) => `<li><b>${+h.c} / ${+h.n}</b> (${Math.round((h.c / h.n) * 100)}%)<br><span class="m" data-n></span></li>`).join("") + "</ul>" : "<p>এখনো কোনো রেকর্ড নেই। একটি পরীক্ষা শেষ করলে এখানে দেখা যাবে।</p>"}`;
  v.querySelectorAll("[data-n]").forEach((e, i) => {
    const h = S.hist[i];
    e.textContent =
      h.name +
      " । " +
      ({ s: "বাক্য", r: "Furigana", b: "বাংলা অর্থ", t: "লিখে" }[h.mode] || "") +
      " । " +
      new Date(h.t).toLocaleString("bn-BD");
  });
}
go("exam");
