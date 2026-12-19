{
// ---------- helpers ----------
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const CFG = window.APP_CONFIG || {};
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const dayNumber = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
const pick = (list, offset) => list[(dayNumber() + offset) % list.length];

async function getJSON(url, ms = 9000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
async function getText(url, ms = 9000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error(r.status); return await r.text(); }
  finally { clearTimeout(t); }
}

// ---------- words in two languages ----------
const T = {
  en: {
    morning: "Good morning", afternoon: "Good afternoon", evening: "Good evening", night: "Good night",
    translate: "Translate", translateHelp: "Choose a language. Google will translate the page.",
    translateFallback: "If no list appears, use your browser's own Translate option in its menu.",
    msgTitle: "Today's message", listen: "Listen", hearIt: "Hear it",
    todoTitle: "My to-do list", todoPlaceholder: "Write something to remember…", add: "Add",
    todoEmpty: "Nothing yet. When you remember something, write it here.",
    clearDone: "Remove finished items", undo: "Undo", removed: "Removed", del: "Delete",
    zhTitle: "Chinese word of the day", soundsLike: "Sounds like", means: "means",
    exTitle: "Today's gentle exercise", exDone: "I did it", exDoneYes: "Done today. Well done!",
    exNote: "Move slowly and stay in a comfortable range. Stop if anything hurts.",
    areas: { neck: "Neck", shoulders: "Shoulders", arms: "Arms", hands: "Hands", wrists: "Wrists", posture: "Posture", breathing: "Breathing", core: "Core", legs: "Legs", balance: "Balance", hips: "Hips", eyes: "Eyes" },
    trafficTitle: "Traffic", clear: "Moving well", noProblems: "No problems reported",
    some: "Some slowdowns", heavy: "Heavy delays", seeMap: "See live map", between: "Between",
    and: "and", delay: "min delay", updated: "Updated", trafficTap: "Tap to see live traffic on the map",
    trafficErr: "Live traffic is not available right now.",
    newsTitle: "News", refresh: "Refresh",
    tabs: { good: "Good News", peru: "Peru", sfl: "South Florida", us: "U.S. & Politics", world: "World" },
    loading: "Loading…", newsErr: "The news couldn't load right now. Check the internet connection and tap Refresh.",
    footer: "Weather by Open-Meteo. News from Google News, Good News Network, Positive News and Reasons to be Cheerful. Traffic by TomTom.",
    high: "High", low: "low", rain: "Rain", wxErr: "Weather unavailable", noVoice: "This device has no voice for that language."
  },
  es: {
    morning: "Buenos días", afternoon: "Buenas tardes", evening: "Buenas noches", night: "Buenas noches",
    translate: "Traducir", translateHelp: "Elige un idioma. Google traducirá la página.",
    translateFallback: "Si no aparece la lista, usa la opción Traducir del menú de tu navegador.",
    msgTitle: "Mensaje del día", listen: "Escuchar", hearIt: "Escúchala",
    todoTitle: "Mis pendientes", todoPlaceholder: "Escribe algo para recordar…", add: "Añadir",
    todoEmpty: "Nada todavía. Cuando te acuerdes de algo, escríbelo aquí.",
    clearDone: "Quitar lo terminado", undo: "Deshacer", removed: "Eliminado", del: "Eliminar",
    zhTitle: "Palabra china del día", soundsLike: "Suena como (leído en inglés)", means: "significa",
    exTitle: "Ejercicio suave del día", exDone: "Lo hice", exDoneYes: "Hecho hoy. ¡Muy bien!",
    exNote: "Muévete despacio y dentro de un rango cómodo. Detente si algo duele.",
    areas: { neck: "Cuello", shoulders: "Hombros", arms: "Brazos", hands: "Manos", wrists: "Muñecas", posture: "Postura", breathing: "Respiración", core: "Abdomen", legs: "Piernas", balance: "Equilibrio", hips: "Caderas", eyes: "Ojos" },
    trafficTitle: "Tráfico", clear: "Fluye bien", noProblems: "Sin problemas reportados",
    some: "Algo lento", heavy: "Retrasos fuertes", seeMap: "Ver mapa en vivo", between: "Entre",
    and: "y", delay: "min de retraso", updated: "Actualizado", trafficTap: "Toca para ver el tráfico en vivo en el mapa",
    trafficErr: "El tráfico en vivo no está disponible ahora.",
    newsTitle: "Noticias", refresh: "Actualizar",
    tabs: { good: "Buenas noticias", peru: "Perú", sfl: "Sur de Florida", us: "EE. UU. y política", world: "Mundo" },
    loading: "Cargando…", newsErr: "No se pudieron cargar las noticias. Revisa la conexión a internet y toca Actualizar.",
    footer: "Clima de Open-Meteo. Noticias de Google News. Tráfico de TomTom.",
    high: "Máx.", low: "mín.", rain: "Lluvia", wxErr: "Clima no disponible", noVoice: "Este dispositivo no tiene voz para ese idioma."
  }
};
let lang = store.get("lang", (navigator.language || "en").toLowerCase().startsWith("es") ? "es" : "en");
const t = k => T[lang][k] ?? T.en[k];
const locale = () => (lang === "es" ? "es-US" : "en-US");

function applyStatic() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-t]").forEach(el => { el.textContent = t(el.dataset.t); });
  document.querySelectorAll("[data-tp]").forEach(el => { el.placeholder = t(el.dataset.tp); });
  $("lang-en").setAttribute("aria-pressed", lang === "en");
  $("lang-es").setAttribute("aria-pressed", lang === "es");
}

// ---------- text size ----------
const SIZES = [0.9, 1, 1.15, 1.3, 1.5];
let sizeIx = store.get("size", 1);
function applySize() {
  document.documentElement.style.setProperty("--scale", SIZES[sizeIx]);
  $("smaller").disabled = sizeIx === 0; $("bigger").disabled = sizeIx === SIZES.length - 1;
}

// ---------- date & sky ----------
function renderDate() {
  const now = new Date(), h = now.getHours();
  const part = h < 5 ? "night" : h < 12 ? "morning" : h < 17 ? "afternoon" : h < 21 ? "evening" : "night";
  $("greet").textContent = t(part);
  document.body.classList.remove("t-day", "t-evening", "t-night");
  if (h >= 11 && h < 17) document.body.classList.add("t-day");
  else if (h >= 17 && h < 20) document.body.classList.add("t-evening");
  else if (h >= 20 || h < 6) document.body.classList.add("t-night");
  const wd = new Intl.DateTimeFormat(locale(), { weekday: "long" }).format(now);
  $("day").textContent = wd.charAt(0).toUpperCase() + wd.slice(1);
  const parts = new Intl.DateTimeFormat(locale(), { month: "long", day: "numeric", year: "numeric" }).formatToParts(now);
  $("date").innerHTML = parts.map(p => p.type === "month" ? `<b>${esc(p.value)}</b>` : esc(p.value)).join("");
}

// ---------- weather ----------
const CITIES = [
  { name: "Pembroke Pines", lat: 26.0078, lon: -80.2963 },
  { name: "Miami", lat: 25.7617, lon: -80.1918 },
  { name: "Fort Lauderdale", lat: 26.1224, lon: -80.1373 }
];
const WX = {
  en: { 0: "Sunny", 1: "Mostly sunny", 2: "Partly cloudy", 3: "Cloudy", 45: "Foggy", 51: "Light drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain", 80: "Showers", 95: "Thunderstorms", night0: "Clear", night1: "Mostly clear" },
  es: { 0: "Soleado", 1: "Mayormente soleado", 2: "Parcialmente nublado", 3: "Nublado", 45: "Neblina", 51: "Llovizna", 61: "Lluvia ligera", 63: "Lluvia", 65: "Lluvia fuerte", 80: "Chubascos", 95: "Tormentas", night0: "Despejado", night1: "Mayormente despejado" }
};
function wxGroup(c) {
  if (c <= 1) return c; if (c === 2) return 2; if (c === 3) return 3; if (c <= 48) return 45;
  if (c <= 57) return 51; if (c <= 61) return 61; if (c <= 63) return 63; if (c <= 67) return 65;
  if (c <= 77) return 63; if (c <= 82) return 80; return 95;
}
function wxIcon(g, isDay) {
  const sun = '<circle class="sun" cx="24" cy="24" r="9"/><g stroke="#ffb020" stroke-width="3"><path d="M24 6v4M24 38v4M6 24h4M38 24h4M11.3 11.3l2.8 2.8M33.9 33.9l2.8 2.8M11.3 36.7l2.8-2.8M33.9 14.1l2.8-2.8"/></g>';
  const moon = '<path class="moon" d="M30 8a14 14 0 1 0 10 22A12 12 0 0 1 30 8Z"/>';
  const cloud = (cls = "cloud", y = 0) => `<path class="${cls}" transform="translate(0 ${y})" d="M14 38h22a8 8 0 0 0 0-16 11 11 0 0 0-21-2 8 8 0 0 0-1 18Z"/>`;
  const small = (isDay ? '<g transform="translate(-6 -6) scale(.8)">' + sun + "</g>" : '<g transform="translate(-4 -4) scale(.75)">' + moon + "</g>");
  let inner;
  if (g === 0) inner = isDay ? sun : moon;
  else if (g === 1 || g === 2) inner = small + cloud();
  else if (g === 3 || g === 45) inner = cloud("cloud2", -4) + cloud("cloud", 2);
  else if (g === 95) inner = cloud("cloud2", -6) + '<path class="bolt" d="M24 30l-5 9h5l-2 8 8-11h-5l3-6z"/>';
  else inner = cloud("cloud2", -6) + '<path class="drop" d="M17 38l-2 5M25 38l-2 5M33 38l-2 5"/>';
  return `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;
}
let wxData = store.get("wx", null);
function renderWeather() {
  const box = $("weather");
  if (!wxData) return;
  if (wxData.error) { box.innerHTML = `<p class="muted">${esc(t("wxErr"))}</p>`; return; }
  box.innerHTML = wxData.list.map((d, i) => {
    const g = wxGroup(d.code);
    const desc = (!d.isDay && g <= 1) ? WX[lang]["night" + g] : WX[lang][g];
    return `<div class="wx"><p class="city">${esc(CITIES[i].name)}</p>${wxIcon(g, d.isDay)}<p class="temp">${Math.round(d.temp)}°</p>
      <p class="desc"><span>${esc(desc)}.</span> ${esc(t("high"))} ${Math.round(d.hi)}°, ${esc(t("low"))} ${Math.round(d.lo)}°. ${esc(t("rain"))} ${d.rain ?? 0}%</p></div>`;
  }).join("");
}
async function loadWeather(force) {
  if (!force && wxData && !wxData.error && Date.now() - wxData.at < 20 * 60e3) return renderWeather();
  const q = new URLSearchParams({
    latitude: CITIES.map(c => c.lat).join(","), longitude: CITIES.map(c => c.lon).join(","),
    current: "temperature_2m,weather_code,is_day",
    daily: "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    temperature_unit: "fahrenheit", timezone: "America/New_York", forecast_days: "1"
  });
  try {
    let j = await getJSON("https://api.open-meteo.com/v1/forecast?" + q);
    if (!Array.isArray(j)) j = [j];
    wxData = { at: Date.now(), list: j.map(x => ({ temp: x.current.temperature_2m, code: x.current.weather_code, isDay: !!x.current.is_day, hi: x.daily.temperature_2m_max[0], lo: x.daily.temperature_2m_min[0], rain: x.daily.precipitation_probability_max[0] })) };
    store.set("wx", wxData);
  } catch { if (!wxData) wxData = { error: true }; }
  renderWeather();
}

// ---------- daily message, Chinese word, exercise ----------
const L = () => (lang === "es" ? 1 : 0);
function renderDaily() {
  const m = pick(window.MESSAGES, 0);
  $("message").textContent = m[L()];
  const w = pick(window.WORDS, 17);
  $("zh-hanzi").textContent = w[0];
  $("zh-pinyin").textContent = w[1];
  $("zh-sounds").textContent = w[2];
  $("zh-meaning").textContent = lang === "es" ? w[4] : w[3];
  [$("zh-hanzi"), $("zh-pinyin"), $("zh-sounds")].forEach(e => e.classList.add("notranslate"));
  const e = pick(window.EXERCISES, 5);
  $("ex-area").textContent = t("areas")[e.a] || e.a;
  $("ex-name").textContent = e.n[L()];
  $("ex-steps").innerHTML = e.s[L()].map(s => `<li>${esc(s)}</li>`).join("");
  $("ex-reps").textContent = e.r[L()];
  const done = store.get("exDone", "") === todayKey();
  $("ex-done").setAttribute("aria-pressed", done);
  $("ex-done").querySelector("span").textContent = done ? t("exDoneYes") : t("exDone");
}

// ---------- speaking ----------
function speak(text, langCode) {
  if (!("speechSynthesis" in window)) return toast(t("noVoice"));
  const voices = speechSynthesis.getVoices();
  const base = langCode.split("-")[0];
  const v = voices.find(v => v.lang.replace("_", "-") === langCode) || voices.find(v => v.lang.toLowerCase().startsWith(base));
  if (voices.length && !v) return toast(t("noVoice"));
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = langCode; if (v) u.voice = v; u.rate = langCode.startsWith("zh") ? 0.7 : 0.9;
  speechSynthesis.speak(u);
}
if ("speechSynthesis" in window) speechSynthesis.getVoices();

// ---------- to-do ----------
let todos = store.get("todos", []);
let lastRemoved = null;
function saveTodos() { store.set("todos", todos); }
function renderTodos() {
  $("todo-list").innerHTML = todos.map(it => `
    <li class="${it.done ? "done" : ""}" data-id="${esc(it.id)}">
      <label><input type="checkbox" ${it.done ? "checked" : ""}><span>${esc(it.text)}</span></label>
      <button class="del" type="button" aria-label="${esc(t("del"))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </li>`).join("");
  $("todo-empty").hidden = todos.length > 0;
  $("todo-clear").hidden = !todos.some(x => x.done);
}
$("todo-form").addEventListener("submit", e => {
  e.preventDefault();
  const v = $("todo-input").value.trim(); if (!v) return;
  todos.unshift({ id: Date.now().toString(36), text: v, done: false, at: Date.now() });
  $("todo-input").value = ""; saveTodos(); renderTodos();
});
$("todo-list").addEventListener("change", e => {
  const li = e.target.closest("li"); const it = todos.find(x => x.id === li.dataset.id);
  if (it) { it.done = e.target.checked; saveTodos(); renderTodos(); }
});
$("todo-list").addEventListener("click", e => {
  const b = e.target.closest(".del"); if (!b) return;
  const id = b.closest("li").dataset.id;
  lastRemoved = todos.slice(); todos = todos.filter(x => x.id !== id);
  saveTodos(); renderTodos(); toast(t("removed"), true);
});
$("todo-clear").addEventListener("click", () => {
  lastRemoved = todos.slice(); todos = todos.filter(x => !x.done);
  saveTodos(); renderTodos(); toast(t("removed"), true);
});

let toastTimer;
function toast(msg, withUndo) {
  const el = $("toast");
  el.innerHTML = `<span>${esc(msg)}</span>` + (withUndo ? `<button type="button" id="toast-undo">${esc(t("undo"))}</button>` : "");
  el.hidden = false;
  if (withUndo) $("toast-undo").onclick = () => { if (lastRemoved) { todos = lastRemoved; lastRemoved = null; saveTodos(); renderTodos(); } el.hidden = true; };
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 6000);
}

// ---------- traffic ----------
const ROADS = [
  { id: "I-95", label: "95", match: ["I-95", "I95"], map: "https://www.google.com/maps/@26.02,-80.17,11z/data=!5m1!1e1" },
  { id: "I-595", label: "595", match: ["I-595", "I595", "SR-862"], map: "https://www.google.com/maps/@26.095,-80.24,12z/data=!5m1!1e1" }
];
let trafficData = null;
function roadIncidents(road) {
  if (!trafficData || trafficData.error) return null;
  return trafficData.list.filter(i => (i.roads || []).some(r => road.match.includes(r.replace(/\s/g, "").toUpperCase())));
}
function renderTraffic() {
  const hasKey = !!CFG.tomtomKey;
  $("traffic-list").innerHTML = ROADS.map(road => {
    let status = "", items = "";
    if (!hasKey) {
      status = `<span class="muted">${esc(t("trafficTap"))}</span>`;
    } else if (!trafficData) {
      status = `<span class="muted">${esc(t("loading"))}</span>`;
    } else if (trafficData.error) {
      status = `<span class="status"><i class="dot none"></i>${esc(t("trafficErr"))}</span>`;
    } else {
      const inc = roadIncidents(road).sort((a, b) => b.mag - a.mag);
      const worst = inc.reduce((m, i) => Math.max(m, i.mag), 0);
      const [cls, word] = !inc.length ? ["", t("noProblems")] : worst >= 3 ? ["bad", t("heavy")] : worst >= 2 ? ["warn", t("some")] : ["", t("clear")];
      status = `<span class="status"><i class="dot ${cls}"></i>${esc(word)}</span>`;
      items = inc.length ? `<ul class="incs">${inc.slice(0, 4).map(i => `<li class="${i.mag >= 3 ? "bad" : i.mag >= 2 ? "warn" : ""}">${esc(i.desc)}${i.from ? `<br><small>${esc(t("between"))} ${esc(i.from)} ${esc(t("and"))} ${esc(i.to)}${i.delay > 60 ? ` · ${Math.round(i.delay / 60)} ${esc(t("delay"))}` : ""}</small>` : ""}</li>`).join("")}</ul>` : "";
    }
    return `<div class="road"><div class="road-top"><span class="shield" aria-label="${esc(road.id)}">${esc(road.label)}</span>${status}</div>${items}
      <a class="maplink" href="${road.map}" target="_blank" rel="noopener">${esc(t("seeMap"))} →</a></div>`;
  }).join("");
  $("traffic-time").textContent = trafficData && trafficData.at && !trafficData.error
    ? `${t("updated")} ${new Intl.DateTimeFormat(locale(), { hour: "numeric", minute: "2-digit" }).format(trafficData.at)}` : "";
}
async function loadTraffic() {
  if (!CFG.tomtomKey) return renderTraffic();
  const fields = "{incidents{properties{iconCategory,magnitudeOfDelay,events{description},from,to,delay,roadNumbers}}}";
  const q = new URLSearchParams({
    key: CFG.tomtomKey, bbox: "-80.45,25.70,-80.05,26.40", fields,
    language: lang === "es" ? "es-ES" : "en-US", timeValidityFilter: "present"
  });
  try {
    const j = await getJSON("https://api.tomtom.com/traffic/services/5/incidentDetails?" + q);
    trafficData = { at: Date.now(), list: (j.incidents || []).map(x => {
      const p = x.properties || {};
      return { roads: p.roadNumbers || [], mag: p.magnitudeOfDelay ?? 0, desc: (p.events && p.events[0] && p.events[0].description) || "", from: p.from, to: p.to, delay: p.delay || 0 };
    }) };
  } catch { trafficData = { error: true }; }
  renderTraffic();
}

// ---------- news ----------
const gn = (q, l) => `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&` + (l === "es" ? "hl=es-419&gl=US&ceid=US:es-419" : "hl=en-US&gl=US&ceid=US:en");
const FEEDS = {
  en: {
    good: [["https://www.goodnewsnetwork.org/feed/", "Good News Network"], ["https://www.positive.news/feed/", "Positive News"], ["https://reasonstobecheerful.world/feed/", "Reasons to be Cheerful"]],
    peru: [[gn("Peru when:3d", "en")]],
    sfl: [[gn('("South Florida" OR Miami OR "Fort Lauderdale" OR "Pembroke Pines" OR Broward) when:2d', "en")]],
    us: [["https://news.google.com/rss/headlines/section/topic/NATION?hl=en-US&gl=US&ceid=US:en"], [gn("(Congress OR \"White House\" OR Senate) when:1d", "en")]],
    world: [["https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-US&gl=US&ceid=US:en"]]
  },
  es: {
    good: [[gn('("buenas noticias" OR celebra OR "logra" OR rescatan OR inauguran) when:3d', "es")]],
    peru: [["https://news.google.com/rss?hl=es-419&gl=PE&ceid=PE:es-419"]],
    sfl: [[gn('(Miami OR "Fort Lauderdale" OR "Pembroke Pines" OR Broward OR "sur de Florida") when:2d', "es")]],
    us: [["https://news.google.com/rss/headlines/section/topic/NATION?hl=es-419&gl=US&ceid=US:es-419"]],
    world: [["https://news.google.com/rss/headlines/section/topic/WORLD?hl=es-419&gl=US&ceid=US:es-419"]]
  }
};
const TAB_IDS = ["good", "peru", "sfl", "us", "world"];
let tab = store.get("tab", "good");

const NEG = /\b(kill|killed|killing|kills|dead|death|deaths|dies|died|dying|murder\w*|shoot\w*|shot|stabb\w*|war|wars|attack\w*|bomb\w*|crash\w*|fatal\w*|injur\w*|arrest\w*|charged|lawsuit|sued|fraud|scandal|abuse\w*|assault\w*|rape\w*|victim\w*|traged\w*|tragic|disaster\w*|fire|fires|blaze|flood\w*|hurricane|earthquake|terror\w*|hostage\w*|missing|kidnap\w*|violen\w*|threat\w*|fear\w*|crisis|collapse\w*|recession|layoff\w*|outbreak|overdose|suicide|riot\w*|clash\w*|indict\w*|guilty|prison|jail\w*|sentenced|accused|crime\w*|gun|guns|gunman|explosion|deadly|devastat\w*|horrific|brutal|slain|massacre|genocide|famine|evacuat\w*|strike[sd]?|airstrike\w*|missile\w*|invasion|shooting|homicide|manslaughter|trial|probe|investigation|landslides?|mudslides?|quakes?|dengue|epidemic|pandemic|virus|emergency|drought|funeral|mourn\w*|fatally|beaten|awful|injury|injuries|outage|cancell?ations?|troubled|ban|banning|far-right|extremis\w*|tension\w*|condemn\w*|sanction\w*|tariffs?|shutdown|deport\w*|raids?|detain\w*|lawsuits?|impeach\w*|feud|slams?|blasts?|accus\w*|warns?|warning|danger\w*|toxic|cancer|disease|illness|sick|hospitali[sz]ed|wildfires?|tornado\w*|storms?|ceasefire|military|troops|weapons?|nuclear|hamas|gaza|ukraine|russia)\b|deslizamiento|huaico|dengue|epidemia|emergencia|sequía|funeral|duelo|enfermedad|cáncer|hospitaliz|tormenta|militar|tropas|arma|deport|redada|sanci|aranceles|advierte|peligro|tensión|ucrania|rusia|gaza|muert|muere|murió|asesin|homicid|balacer|disparo|tiroteo|guerra|ataque|bomba|choque|accidente|herid|detenid|arrest|captur|fraude|escándalo|abuso|violencia|violación|víctima|tragedia|desastre|incendio|inundación|huracán|sismo|terremoto|terroris|secuestr|desaparecid|amenaza|crisis|colapso|delincuen|crimen|robo|asalto|cárcel|prisión|condena|acusad|extorsi|explosión|mortal|cadáver|masacre|enfrentamiento|narco|sicari|fallec|feminicid/i;
const POS = /\b(rescue\w*|saves?|saved|celebrat\w*|wins?|won|award\w*|honou?r\w*|record|breakthrough|cure[sd]?|discover\w*|opens?|launch\w*|help\w*|donat\w*|volunteer\w*|kind\w*|joy\w*|happ\w*|smil\w*|reunit\w*|bab(y|ies)|born|festival\w*|holiday\w*|christmas|art|artist\w*|music|garden\w*|parks?|restor\w*|recover\w*|thriv\w*|hope\w*|inspir\w*|communit\w*|gift\w*|grant\w*|scholarship\w*|graduat\w*|champion\w*|success\w*|boost\w*|improv\w*|growth|protect\w*|wildlife|animals?|dogs?|cats?|birds?|turtles?|manatees?|first|new)\b|rescat|celebr|gana|ganó|premi|récord|logr|descubr|inaugur|ayuda|donac|voluntari|alegr|feliz|reencuentr|festival|navidad|arte|música|parque|recuper|esperanza|inspir|comunidad|beca|campe|éxito|crece|mejora|turismo|gastronom|cultura|patrimonio|nuev/i;

function parseXML(text, fallbackSource) {
  const doc = new DOMParser().parseFromString(text, "text/xml");
  return [...doc.querySelectorAll("item")].map(it => ({
    title: it.querySelector("title")?.textContent || "",
    link: it.querySelector("link")?.textContent || "",
    date: it.querySelector("pubDate")?.textContent || "",
    source: it.querySelector("source")?.textContent || fallbackSource || ""
  }));
}
let ownRelay = location.hostname.endsWith("netlify.app") || location.protocol === "https:" ? null : false;
async function fetchFeed(url, name) {
  const key = "feed:" + url;
  const cached = store.get(key, null);
  if (cached && Date.now() - cached.at < 30 * 60e3) return cached.items;
  const enc = encodeURIComponent(url);
  const tries = [
    // 1. the app's own relay (works when the site is on Netlify; see netlify/functions/feed.mjs)
    async () => { if (ownRelay === false) throw 0; try { return parseXML(await getText("/.netlify/functions/feed?url=" + enc, 12000), name); } catch (e) { ownRelay = false; throw e; } },
    // 2-3. free public relays, as backups
    async () => parseXML(await getText("https://api.allorigins.win/raw?url=" + enc, 12000), name),
    async () => { const j = await getJSON("https://api.rss2json.com/v1/api.json?rss_url=" + enc); if (j.status !== "ok") throw 0; return j.items.map(i => ({ title: i.title, link: i.link, date: i.pubDate ? i.pubDate.replace(" ", "T") + "Z" : "", source: name || "" })); }
  ];
  for (const go of tries) {
    try { const items = await go(); if (items.length) { store.set(key, { at: Date.now(), items }); return items; } } catch {}
  }
  if (cached) return cached.items; // older copy is better than nothing
  throw new Error("feed failed");
}
function clean(item) {
  let { title, source } = item;
  title = new DOMParser().parseFromString(title, "text/html").documentElement.textContent.trim();
  // Google News titles end with " - Source": move that to the source line
  const m = title.match(/^(.*\S)\s+[-–|]\s+([^-–|]{2,60})$/);
  if (m && (!source || source.trim() === m[2].trim())) { title = m[1]; source = m[2].trim(); }
  const time = Date.parse(item.date) || 0;
  return { title, source, link: item.link, time };
}
function choose(items) {
  const seen = new Set(), out = [];
  const fresh = items.map(clean).filter(i => i.title && /^https?:/.test(i.link) && (!i.time || Date.now() - i.time < 4 * 864e5)
    && !/facebook|instagram|youtube|tiktok|\(\.gov\)|\.gov$/i.test(i.source) && i.title.length > 25);
  for (const i of fresh) {
    const k = i.title.toLowerCase().replace(/\W+/g, " ").slice(0, 60);
    if (seen.has(k)) continue; seen.add(k);
    const txt = i.title;
    i.neg = NEG.test(txt); i.pos = (txt.match(new RegExp(POS.source, "gi")) || []).length;
    out.push(i);
  }
  const calm = out.filter(i => !i.neg).sort((a, b) => (b.pos - a.pos) || (b.time - a.time));
  const serious = out.filter(i => i.neg).sort((a, b) => b.time - a.time);
  // happy and neutral first, then at most one serious story
  const picked = calm.slice(0, 9);
  if (serious.length) picked.splice(Math.min(3, picked.length), 0, serious[0]);
  return picked.slice(0, 10);
}
function ago(ms) {
  if (!ms) return "";
  const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: "auto" });
  const m = Math.round((ms - Date.now()) / 60000);
  if (Math.abs(m) < 60) return rtf.format(m, "minute");
  const h = Math.round(m / 60); if (Math.abs(h) < 24) return rtf.format(h, "hour");
  return rtf.format(Math.round(h / 24), "day");
}
function renderTabs() {
  $("tabs").innerHTML = TAB_IDS.map(id => `<button class="tab" role="tab" id="tab-${id}" data-tab="${id}" aria-selected="${id === tab}">${esc(t("tabs")[id])}</button>`).join("");
}
let newsReq = 0;
async function loadNews(force) {
  const req = ++newsReq;
  const list = $("news-list");
  list.innerHTML = Array.from({ length: 4 }, () => '<div class="sk"></div>').join("");
  const feeds = FEEDS[lang][tab];
  if (force) feeds.forEach(([u]) => { try { localStorage.removeItem("feed:" + u); } catch {} });
  const results = await Promise.allSettled(feeds.map(([u, n]) => fetchFeed(u, n)));
  if (req !== newsReq) return;
  let all = [];
  if (tab === "good" && lang === "en") {
    // take turns between the good-news sites so each gets a voice
    const lists = results.map(r => r.status === "fulfilled"
      ? r.value.map(clean).filter(i => i.title && /^https?:/.test(i.link) && !NEG.test(i.title) && (!i.time || Date.now() - i.time < 10 * 864e5)).sort((a, b) => b.time - a.time)
      : []);
    for (let i = 0; i < 6; i++) lists.forEach(l => l[i] && all.push(l[i]));
    return renderNews(all.length ? all.slice(0, 12) : null);
  }
  results.forEach(r => { if (r.status === "fulfilled") all = all.concat(r.value); });
  renderNews(all.length ? choose(all) : null);
}
function renderNews(items) {
  const list = $("news-list");
  if (!items || !items.length) { list.innerHTML = `<p class="news-msg">${esc(t("newsErr"))}</p>`; return; }
  list.innerHTML = items.map((i, n) => `
    <a class="story${n === 0 ? " lead" : ""}" href="${esc(i.link)}" target="_blank" rel="noopener">
      <h3>${esc(i.title)}</h3>
      <p>${esc(i.source)}${i.source && i.time ? " · " : ""}${esc(ago(i.time))}</p>
    </a>`).join("");
}
$("tabs").addEventListener("click", e => {
  const b = e.target.closest(".tab"); if (!b) return;
  tab = b.dataset.tab; store.set("tab", tab); renderTabs(); loadNews();
});
$("tabs").addEventListener("keydown", e => {
  if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  const i = TAB_IDS.indexOf(tab) + (e.key === "ArrowRight" ? 1 : -1);
  tab = TAB_IDS[(i + TAB_IDS.length) % TAB_IDS.length]; store.set("tab", tab); renderTabs(); $("tab-" + tab).focus(); loadNews();
});
$("news-refresh").addEventListener("click", () => loadNews(true));

// ---------- translate (any language) ----------
let gtLoaded = false;
$("translate").addEventListener("click", () => {
  const p = $("translate-panel"); p.hidden = !p.hidden;
  if (p.hidden || gtLoaded) return;
  gtLoaded = true;
  window.googleTranslateElementInit = () => {
    new google.translate.TranslateElement({ pageLanguage: lang, autoDisplay: false }, "google_translate_element");
  };
  const s = document.createElement("script");
  s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  s.onerror = () => { $("translate-fallback").hidden = false; };
  document.body.appendChild(s);
  setTimeout(() => { if (!document.querySelector("#google_translate_element select")) $("translate-fallback").hidden = false; }, 7000);
});

// ---------- controls ----------
function setLang(l) {
  if (l === lang) return;
  lang = l; store.set("lang", l);
  renderAll(); loadNews(); if (CFG.tomtomKey) loadTraffic();
}
$("lang-en").addEventListener("click", () => setLang("en"));
$("lang-es").addEventListener("click", () => setLang("es"));
$("smaller").addEventListener("click", () => { sizeIx = Math.max(0, sizeIx - 1); store.set("size", sizeIx); applySize(); });
$("bigger").addEventListener("click", () => { sizeIx = Math.min(SIZES.length - 1, sizeIx + 1); store.set("size", sizeIx); applySize(); });
$("msg-listen").addEventListener("click", () => speak($("message").textContent, lang === "es" ? "es-US" : "en-US"));
$("zh-listen").addEventListener("click", () => speak($("zh-hanzi").textContent, "zh-CN"));
$("ex-done").addEventListener("click", () => {
  const done = store.get("exDone", "") === todayKey();
  store.set("exDone", done ? "" : todayKey()); renderDaily();
});

function renderAll() {
  applyStatic(); renderDate(); renderDaily(); renderWeather(); renderTodos(); renderTabs(); renderTraffic();
}

// ---------- start ----------
applySize();
renderAll();
loadWeather();
loadTraffic();
loadNews();

// keep things fresh while the app stays open, and roll over at midnight
let shownDay = todayKey();
setInterval(() => {
  renderDate();
  if (todayKey() !== shownDay) { shownDay = todayKey(); renderDaily(); loadWeather(true); }
}, 60e3);
setInterval(() => loadWeather(true), 20 * 60e3);
setInterval(loadTraffic, 5 * 60e3);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  renderDate();
  if (todayKey() !== shownDay) { shownDay = todayKey(); renderDaily(); }
  loadWeather(); loadTraffic();
});

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
