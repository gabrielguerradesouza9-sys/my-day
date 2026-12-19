{
// ---------- helpers ----------
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};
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
    zhTitle: "Chinese word of the day", soundsLike: "Sounds like",
    exTitle: "Today's gentle exercise", exDone: "I did it", exDoneYes: "Done today. Well done!",
    exNote: "Move slowly and stay in a comfortable range. Stop if anything hurts.",
    areas: { neck: "For the neck", shoulders: "For the shoulders", arms: "For the arms", hands: "For the hands", wrists: "For the wrists", posture: "For posture", breathing: "For calm breathing", core: "For the core", legs: "For the legs", balance: "For balance", hips: "For the hips", eyes: "For the eyes" },
    newsTitle: "News", refresh: "Refresh",
    tabs: { good: "Good News", peru: "Peru", sfl: "South Florida", us: "U.S. & Politics", world: "World" },
    newsErr: "The news couldn't load right now. Check the internet connection and tap Refresh.",
    footer: "Weather by Open-Meteo. News from Bing News, Google News, Good News Network, Positive News and Reasons to be Cheerful.",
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
    zhTitle: "Palabra china del día", soundsLike: "Suena como (leído en inglés)",
    exTitle: "Ejercicio suave del día", exDone: "Lo hice", exDoneYes: "Hecho hoy. ¡Muy bien!",
    exNote: "Muévete despacio y dentro de un rango cómodo. Detente si algo duele.",
    areas: { neck: "Para el cuello", shoulders: "Para los hombros", arms: "Para los brazos", hands: "Para las manos", wrists: "Para las muñecas", posture: "Para la postura", breathing: "Para respirar con calma", core: "Para el abdomen", legs: "Para las piernas", balance: "Para el equilibrio", hips: "Para las caderas", eyes: "Para los ojos" },
    newsTitle: "Noticias", refresh: "Actualizar",
    tabs: { good: "Buenas noticias", peru: "Perú", sfl: "Sur de Florida", us: "EE. UU. y política", world: "Mundo" },
    newsErr: "No se pudieron cargar las noticias. Revisa la conexión a internet y toca Actualizar.",
    footer: "Clima de Open-Meteo. Noticias de Bing News y Google News.",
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

// ---------- date ----------
function renderDate() {
  const now = new Date(), h = now.getHours();
  $("greet").textContent = t(h < 5 ? "night" : h < 12 ? "morning" : h < 18 ? "afternoon" : "evening");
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
  const sun = '<circle class="sun" cx="24" cy="24" r="9"/><path class="ray" d="M24 6v4M24 38v4M6 24h4M38 24h4M11.3 11.3l2.8 2.8M33.9 33.9l2.8 2.8M11.3 36.7l2.8-2.8M33.9 14.1l2.8-2.8"/>';
  const moon = '<path class="moon" d="M30 8a14 14 0 1 0 10 22A12 12 0 0 1 30 8Z"/>';
  const cloud = (cls = "cloud", y = 0) => `<path class="${cls}" transform="translate(0 ${y})" d="M14 38h22a8 8 0 0 0 0-16 11 11 0 0 0-21-2 8 8 0 0 0-1 18Z"/>`;
  const small = isDay ? '<g transform="translate(-6 -6) scale(.8)">' + sun + "</g>" : '<g transform="translate(-4 -4) scale(.75)">' + moon + "</g>";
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
  if (wxData.error) { box.innerHTML = `<p class="soft">${esc(t("wxErr"))}</p>`; return; }
  box.innerHTML = wxData.list.map((d, i) => {
    const g = wxGroup(d.code);
    const desc = (!d.isDay && g <= 1) ? WX[lang]["night" + g] : WX[lang][g];
    return `<div class="wx"><p class="city">${esc(CITIES[i].name)}</p>${wxIcon(g, d.isDay)}<p class="temp">${Math.round(d.temp)}°</p>
      <p class="desc"><b>${esc(desc)}.</b> ${esc(t("high"))} ${Math.round(d.hi)}°, ${esc(t("low"))} ${Math.round(d.lo)}°. ${esc(t("rain"))} ${d.rain ?? 0}%</p></div>`;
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
  $("message").textContent = pick(window.MESSAGES, 0)[L()];
  const w = pick(window.WORDS, 17);
  $("zh-hanzi").textContent = w[0];
  $("zh-pinyin").textContent = w[1];
  $("zh-sounds").textContent = w[2];
  $("zh-meaning").textContent = lang === "es" ? w[4] : w[3];
  const e = pick(window.EXERCISES, 5);
  $("ex-area").textContent = t("areas")[e.a] || "";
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

// ---------- news ----------
// Bing News feeds come with a picture for each story; Google News fills in when Bing is short.
// Bing works best with short, plain searches (no OR). "week" widens the window for smaller places.
const bing = (q, l, week) => `https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&qft=interval%3d%22${week ? 8 : 7}%22&setlang=${l}&mkt=${l === "es" ? "es-US" : "en-US"}&cc=US`;
const gn = (q, l) => `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&` + (l === "es" ? "hl=es-419&gl=US&ceid=US:es-419" : "hl=en-US&gl=US&ceid=US:en");
const FEEDS = {
  en: {
    good: [["https://www.goodnewsnetwork.org/feed/", "Good News Network"], ["https://www.positive.news/feed/", "Positive News"], ["https://reasonstobecheerful.world/feed/", "Reasons to be Cheerful"]],
    peru: [[bing("Peru", "en", 1)], [bing("Peruvian", "en", 1)], [bing('"Lima, Peru"', "en", 1)], [gn("Peru when:3d", "en")]],
    sfl: [[bing('"South Florida"', "en")], [bing("Miami", "en")], [bing('"Fort Lauderdale"', "en")], [bing('"Pembroke Pines"', "en", 1)], [gn('("South Florida" OR Miami OR "Fort Lauderdale" OR "Pembroke Pines") when:2d', "en")]],
    us: [[bing('"White House"', "en")], [bing("Congress", "en")], ["https://news.google.com/rss/headlines/section/topic/NATION?hl=en-US&gl=US&ceid=US:en"]],
    world: [[bing('"United Nations"', "en")], [bing("Europe", "en")], [bing("Asia", "en")], ["https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-US&gl=US&ceid=US:en"]]
  },
  es: {
    good: [[bing('"buenas noticias"', "es")], [bing("solidaridad", "es")], [gn('("buenas noticias" OR celebra OR logra OR inauguran) when:3d', "es")]],
    peru: [[bing("Perú", "es", 1)], [bing("peruanos", "es", 1)], [bing('"Lima"', "es", 1)], ["https://news.google.com/rss?hl=es-419&gl=PE&ceid=PE:es-419"]],
    sfl: [[bing('"sur de Florida"', "es")], [bing("Miami", "es")], [bing('"Fort Lauderdale"', "es", 1)], [gn('(Miami OR "Fort Lauderdale" OR "Pembroke Pines" OR "sur de Florida") when:2d', "es")]],
    us: [[bing('"Casa Blanca"', "es")], [bing('"Congreso de Estados Unidos"', "es")], ["https://news.google.com/rss/headlines/section/topic/NATION?hl=es-419&gl=US&ceid=US:es-419"]],
    world: [[bing('"Naciones Unidas"', "es")], [bing("Europa", "es")], [bing('"América Latina"', "es")], ["https://news.google.com/rss/headlines/section/topic/WORLD?hl=es-419&gl=US&ceid=US:es-419"]]
  }
};
const TAB_IDS = ["good", "peru", "sfl", "us", "world"];
let tab = store.get("tab", "good");

const NEG = /\b(kill|killed|killing|kills|dead|death|deaths|dies|died|dying|murder\w*|shoot\w*|shot|stabb\w*|war|wars|attack\w*|bomb\w*|crash\w*|fatal\w*|injur\w*|arrest\w*|charged|lawsuits?|sued|fraud|scandal|abuse\w*|assault\w*|rape\w*|victim\w*|traged\w*|tragic|disaster\w*|fire|fires|blaze|flood\w*|hurricane|earthquake|terror\w*|hostage\w*|missing|kidnap\w*|violen\w*|threat\w*|fear\w*|crisis|collapse\w*|recession|layoff\w*|outbreak|overdose|suicide|riot\w*|clash\w*|indict\w*|guilty|prison|jail\w*|sentenced|accus\w*|crime\w*|gun|guns|gunman|explosion|deadly|devastat\w*|horrific|brutal|slain|massacre|genocide|famine|evacuat\w*|strike[sd]?|airstrike\w*|missile\w*|invasion|homicide|manslaughter|trial|probe|investigation|landslides?|mudslides?|quakes?|dengue|epidemic|pandemic|virus|emergency|drought|funeral|mourn\w*|fatally|beaten|awful|injury|injuries|outage|cancell?ations?|troubled|ban|banning|far-right|extremis\w*|tension\w*|condemn\w*|sanction\w*|tariffs?|shutdown|deport\w*|raids?|detain\w*|impeach\w*|feud|slams?|blasts?|warns?|warning|danger\w*|toxic|cancer|disease|illness|sick|hospitali[sz]ed|wildfires?|tornado\w*|storms?|ceasefire|military|troops|weapons?|nuclear|hamas|gaza|ukrain\w*|russia\w*|cult|kremlin|nato)\b|muert|muere|murió|asesin|homicid|balacer|disparo|tiroteo|guerra|ataque|bomba|choque|accidente|herid|detenid|arrest|captur|fraude|escándalo|abuso|violencia|violación|víctima|tragedia|desastre|incendio|inundación|huracán|sismo|terremoto|terroris|secuestr|desaparecid|amenaza|crisis|colapso|delincuen|crimen|robo|asalto|cárcel|prisión|condena|acusad|extorsi|explosión|mortal|cadáver|masacre|enfrentamiento|narco|sicari|fallec|feminicid|deslizamiento|huaico|dengue|epidemia|emergencia|sequía|funeral|duelo|enfermedad|cáncer|hospitaliz|tormenta|militar|tropas|arma|deport|redada|sanci|aranceles|advierte|peligro|tensión|ucrania|rusia|gaza|persecución|indemnizaci|demanda/i;
const POS = /\b(rescue\w*|saves?|saved|celebrat\w*|wins?|won|award\w*|honou?r\w*|record|breakthrough|cure[sd]?|discover\w*|opens?|launch\w*|help\w*|donat\w*|volunteer\w*|kind\w*|joy\w*|happ\w*|smil\w*|reunit\w*|bab(y|ies)|born|festival\w*|holiday\w*|christmas|art|artist\w*|music|garden\w*|parks?|restor\w*|recover\w*|thriv\w*|hope\w*|inspir\w*|communit\w*|gift\w*|grant\w*|scholarship\w*|graduat\w*|champion\w*|success\w*|boost\w*|improv\w*|growth|protect\w*|wildlife|animals?|dogs?|cats?|birds?|turtles?|manatees?|travel|food|beach\w*)\b|rescat|celebr|gana|ganó|premi|récord|logr|descubr|inaugur|ayuda|donac|voluntari|alegr|feliz|reencuentr|festival|navidad|arte|música|parque|recuper|esperanza|inspir|comunidad|beca|campe|éxito|crece|mejora|turismo|gastronom|cultura|patrimonio/i;

const tag = (el, name) => el.getElementsByTagName(name)[0];
function imageOf(it) {
  const bingImg = tag(it, "News:Image")?.textContent;
  if (bingImg) return bingImg.replace(/^http:/, "https:") + "&w=720&h=480&c=14";
  const media = tag(it, "media:content") || tag(it, "media:thumbnail");
  if (media?.getAttribute("url")) return media.getAttribute("url");
  const enc = tag(it, "enclosure");
  if (enc && /^image/.test(enc.getAttribute("type") || "")) return enc.getAttribute("url");
  const html = (tag(it, "content:encoded")?.textContent || "") + (tag(it, "description")?.textContent || "");
  const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return m ? m[1] : "";
}
function linkOf(it) {
  const raw = tag(it, "link")?.textContent || "";
  if (/bing\.com\/news\/apiclick/.test(raw)) { try { return new URL(raw).searchParams.get("url") || raw; } catch {} }
  return raw;
}
function parseXML(text, fallbackSource) {
  const doc = new DOMParser().parseFromString(text, "text/xml");
  return [...doc.getElementsByTagName("item")].map(it => ({
    title: tag(it, "title")?.textContent || "",
    link: linkOf(it),
    date: tag(it, "pubDate")?.textContent || "",
    source: tag(it, "News:Source")?.textContent || tag(it, "source")?.textContent || fallbackSource || "",
    img: imageOf(it)
  }));
}

let ownRelay = null; // becomes false if the site isn't on Netlify
async function fetchFeed(url, name) {
  const key = "feed2:" + url;
  const cached = store.get(key, null);
  if (cached && Date.now() - cached.at < 30 * 60e3) return cached.items;
  const enc = encodeURIComponent(url);
  const tries = [
    // 1. the app's own relay on Netlify (see netlify/functions/feed.mjs)
    async () => { if (ownRelay === false) throw 0; try { const r = parseXML(await getText("/.netlify/functions/feed?url=" + enc, 12000), name); ownRelay = true; return r; } catch (e) { if (ownRelay !== true) ownRelay = false; throw e; } },
    // 2. a free public relay, as a backup
    async () => parseXML(await getText("https://api.allorigins.win/raw?url=" + enc, 12000), name)
  ];
  for (const go of tries) {
    try { const items = await go(); if (items.length) { store.set(key, { at: Date.now(), items }); return items; } } catch {}
  }
  if (cached) return cached.items; // an older copy is better than nothing
  throw new Error("feed failed");
}
function clean(item) {
  let { title, source } = item;
  title = new DOMParser().parseFromString(title, "text/html").documentElement.textContent.trim();
  // Google News titles end with " - Source": move that to the source line
  const m = title.match(/^(.*\S)\s+[-–|]\s+([^-–|]{2,60})$/);
  if (m && (!source || source.trim() === m[2].trim())) { title = m[1]; source = m[2].trim(); }
  return { title, source, link: item.link, img: /^https:\/\//.test(item.img || "") ? item.img : "", time: Date.parse(item.date) || 0 };
}
const keyOf = i => i.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().slice(0, 50);
const usable = (i, days) => i.title.length > 25 && /^https?:/.test(i.link) && (!i.time || Date.now() - i.time < days * 864e5)
  && !/facebook|instagram|youtube|tiktok|\(\.gov\)|\.gov$|msn$/i.test(i.source);
function choose(items) {
  const seen = new Set(), out = [];
  for (const i of items.map(clean)) {
    if (!usable(i, 4)) continue;
    const k = keyOf(i); if (seen.has(k)) continue; seen.add(k);
    i.neg = NEG.test(i.title); i.pos = (i.title.match(new RegExp(POS.source, "gi")) || []).length;
    out.push(i);
  }
  // happy and calm stories first (ones with pictures before ones without), then at most one serious story
  const calm = out.filter(i => !i.neg).sort((a, b) => (!!b.img - !!a.img) || (b.pos - a.pos) || (b.time - a.time));
  const serious = out.filter(i => i.neg && i.img).sort((a, b) => b.time - a.time);
  const picked = calm.slice(0, 9);
  if (serious.length && picked.length >= 3) picked.splice(4, 0, serious[0]);
  // the top story should always have a picture
  const leadIx = picked.findIndex(i => i.img && !i.neg);
  if (leadIx > 0) picked.unshift(picked.splice(leadIx, 1)[0]);
  return picked.slice(0, 10);
}
function ago(ms) {
  if (!ms) return "";
  const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: "auto" });
  const m = Math.round((ms - Date.now()) / 60000);
  if (Math.abs(m) < 60) return rtf.format(Math.min(m, 0), "minute");
  const h = Math.round(m / 60); if (Math.abs(h) < 24) return rtf.format(h, "hour");
  return rtf.format(Math.round(h / 24), "day");
}
function renderTabs() {
  $("tabs").innerHTML = TAB_IDS.map(id => `<button class="tab" role="tab" id="tab-${id}" data-tab="${id}" aria-selected="${id === tab}">${esc(t("tabs")[id])}</button>`).join("");
}
let newsReq = 0;
async function loadNews(force) {
  const req = ++newsReq;
  $("news-list").innerHTML = Array.from({ length: 4 }, () => '<div class="sk"></div>').join("");
  const feeds = FEEDS[lang][tab];
  if (force) feeds.forEach(([u]) => store.del("feed2:" + u));
  const results = await Promise.allSettled(feeds.map(([u, n]) => fetchFeed(u, n)));
  if (req !== newsReq) return;
  if (tab === "good" && lang === "en") {
    // take turns between the three good-news sites so each gets a voice
    const lists = results.map(r => r.status === "fulfilled"
      ? r.value.map(clean).filter(i => usable(i, 10) && !NEG.test(i.title)).sort((a, b) => b.time - a.time) : []);
    const all = [];
    for (let i = 0; i < 6; i++) lists.forEach(l => l[i] && all.push(l[i]));
    const leadIx = all.findIndex(i => i.img);
    if (leadIx > 0) all.unshift(all.splice(leadIx, 1)[0]);
    return renderNews(all.slice(0, 12));
  }
  let all = [];
  results.forEach(r => { if (r.status === "fulfilled") all = all.concat(r.value); });
  renderNews(all.length ? choose(all) : null);
}
function renderNews(items) {
  const list = $("news-list");
  if (!items || !items.length) { list.innerHTML = `<p class="news-msg">${esc(t("newsErr"))}</p>`; return; }
  list.innerHTML = items.map((i, n) => `
    <a class="story${n === 0 && i.img ? " lead" : ""}${i.img ? "" : " nopic"}" href="${esc(i.link)}" target="_blank" rel="noopener">
      <div><h3>${esc(i.title)}</h3><p>${esc(i.source)}${i.source && i.time ? " · " : ""}${esc(ago(i.time))}</p></div>
      ${i.img ? `<div class="pic"><img src="${esc(i.img)}" alt="" loading="lazy" referrerpolicy="no-referrer"></div>` : ""}
    </a>`).join("");
  // if a picture fails to load, show the story without it
  list.querySelectorAll("img").forEach(img => img.addEventListener("error", () => {
    const a = img.closest(".story"); img.parentElement.remove(); a.classList.add("nopic"); a.classList.remove("lead");
  }));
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
  renderAll(); loadNews();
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

function renderAll() { applyStatic(); renderDate(); renderDaily(); renderWeather(); renderTodos(); renderTabs(); }

// ---------- start ----------
applySize();
renderAll();
loadWeather();
loadNews();

// keep things fresh while the app stays open, and roll over at midnight
let shownDay = todayKey();
function tick() {
  renderDate();
  if (todayKey() !== shownDay) { shownDay = todayKey(); renderDaily(); loadWeather(true); }
}
setInterval(tick, 60e3);
setInterval(() => loadWeather(true), 20 * 60e3);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { tick(); loadWeather(); } });

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
