
// CSS Explorer by SWC
// Core state
const state = {
  lines: [],
  index: -1,
  ruleBlocks: [],
  voices: [],
  lang: 'en',
  voiceURI: null,
  cssMap: {}, // explanations
};

// Minimal trusted short explanations seeded from MDN and W3C summaries, curated by property
const EXPLAIN = {
  color: "Sets the foreground text colour. Other properties can use this through currentColor. Source: MDN.",
  background: "Shorthand for background layers like colour, images and gradients. Later layers stack on earlier ones. Source: MDN.",
  backgroundColor: "Sets the background fill of an element. Source: MDN.",
  border: "Shorthand that sets border width, style and colour. Source: MDN.",
  display: "Controls the element's box generation model, for example block, inline, flex or grid. Source: MDN.",
  grid: "CSS Grid creates two dimensional layouts using rows and columns. Use grid and supporting properties like gridTemplateColumns. Source: MDN.",
  placeItems: "Shorthand for alignItems and justifyItems to align children in grid containers. Source: MDN.",
  width: "Specifies the inline size of an element's content box. Source: MDN.",
  height: "Specifies the block size of an element's content box. Source: MDN.",
  transition: "Animates property changes over time, using duration and timing function. Source: MDN.",
  transform: "Applies transforms like scale, rotate and translate on the element's rendering. Source: MDN.",
  boxShadow: "Adds one or more shadow layers around a box. Source: MDN.",
  opacity: "Controls transparency of the element. Source: MDN.",
  position: "Chooses positioning scheme like static, relative, absolute, fixed, sticky. Source: MDN.",
  top: "Offsets a positioned element from the top edge. Source: MDN.",
  left: "Offsets a positioned element from the left edge. Source: MDN.",
  right: "Offsets a positioned element from the right edge. Source: MDN.",
  bottom: "Offsets a positioned element from the bottom edge. Source: MDN.",
  padding: "Sets the space between the content and the border. Source: MDN.",
  margin: "Sets the space outside the border. Source: MDN.",
  fontSize: "Controls the size of text. Source: MDN.",
  fontWeight: "Controls text weight. Source: MDN.",
  lineHeight: "Controls spacing between baselines of text. Source: MDN.",
  letterSpacing: "Controls spacing between letters. Source: MDN.",
};

// Suggestions for values by property, not exhaustive
const SUGGEST = {
  display: ["block", "inline", "inline-block", "flex", "grid", "contents", "none"],
  position: ["static", "relative", "absolute", "fixed", "sticky"],
  justifyContent: ["flex-start", "center", "space-between", "space-around", "space-evenly"],
  alignItems: ["stretch", "flex-start", "center", "flex-end", "baseline"],
  color: ["#111827", "rebeccapurple", "oklch(60% 0.2 340)", "lab(55% 40 30)", "color(display-p3 0.9 0.4 0.3)"],
  background: [
    "linear-gradient(135deg, #22d3ee, #3b82f6)",
    "radial-gradient(circle at 20% 30%, #f43f5e, #8b5cf6)",
    "#0b1020"
  ],
  transform: ["scale(1.04)", "rotate(8deg)", "translateY(-6px)", "skew(6deg)"],
  transition: ["transform 300ms ease", "all 200ms ease-in-out", "opacity 250ms ease-out"],
  width: ["auto", "240px", "50%", "min(60ch, 90vw)"],
  height: ["auto", "120px", "50vh"],
  boxShadow: ["0 10px 30px rgba(0,0,0,0.3)", "0 0 24px currentColor", "inset 0 0 20px rgba(255,255,255,0.2)"],
  fontSize: ["clamp(14px, 2.5vw, 20px)", "16px", "1.25rem"],
};

const cssInput = document.getElementById("cssInput");
const analyseBtn = document.getElementById("analyseBtn");
const nextBtn = document.getElementById("nextBtn");
const prevBtn = document.getElementById("prevBtn");
const ttsBtn = document.getElementById("ttsBtn");
const explainText = document.getElementById("explainText");
const currentLine = document.getElementById("currentLine");
const statusPill = document.getElementById("statusPill");
const suggestions = document.getElementById("suggestions");
const progress = document.getElementById("progress");
const liveFrame = document.getElementById("liveFrame");
const baseColor = document.getElementById("baseColor");
const sampleSelect = document.getElementById("sampleSelect");
const resetPreview = document.getElementById("resetPreview");
const langSelect = document.getElementById("langSelect");
const voiceSelect = document.getElementById("voiceSelect");

function init(){
  // Progress bar
  const bar = document.createElement("div");
  bar.className = "bar";
  progress.appendChild(bar);
  // Prepare preview
  resetLivePreview();
  // Load voices
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}
document.addEventListener("DOMContentLoaded", init);

function resetLivePreview(){
  const doc = liveFrame.contentDocument;
  const html = sampleHTML(sampleSelect.value);
  doc.open();
  doc.write(`<!doctype html><html><head>
  <style>
    html,body{height:100%;margin:0;font-family:system-ui,Segoe UI,Arial}
    .wrap{display:grid;place-items:center;height:100%;background: #f4f7fb}
    .box{color:${baseColor.value};}
    .btn{padding:10px 14px;border-radius:10px;border:1px solid #e5e7eb;background:white}
    .card{padding:16px;border-radius:12px;border:1px solid #e5e7eb;background:white;box-shadow:0 8px 30px rgba(0,0,0,0.06)}
    .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
    .grid div{background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:12px}
    .article{max-width:60ch;line-height:1.6;background:white;border:1px solid #e5e7eb;border-radius:12px;padding:16px}
  </style></head><body>${html}</body></html>`);
  doc.close();
}

// Sample HTML presets
function sampleHTML(type){
  if(type === "button"){
    return `<div class="wrap"><button class="btn box">Click me</button></div>`;
  }
  if(type === "article"){
    return `<div class="wrap"><article class="article box"><h2>Article title</h2><p>This is a paragraph to demonstrate text properties, spacing and colours. Try font-size, line-height, letter-spacing or color.</p></article></div>`;
  }
  if(type === "grid"){
    return `<div class="wrap"><div class="grid box"><div>1</div><div>2</div><div>3</div></div></div>`;
  }
  return `<div class="wrap"><div class="card box">Hello CSS</div></div>`;
}

resetPreview.addEventListener("click", resetLivePreview);
sampleSelect.addEventListener("change", resetLivePreview);
baseColor.addEventListener("input", ()=>{
  const doc = liveFrame.contentDocument;
  Array.from(doc.querySelectorAll(".box")).forEach(el=> el.style.color = baseColor.value);
});

// Parse CSS into lines and property entries
function parseCSS(text){
  // Strip comments
  const noComments = text.replace(/\/\*[\s\S]*?\*\//g, "");
  const lines = noComments.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
  // Extract declarations for suggestions panel chips
  const decls = [];
  let currentSelector = null;
  for(const l of lines){
    if(l.endsWith("{")){
      currentSelector = l.replace("{","").trim();
    }else if(l === "}"){
      currentSelector = null;
    }else if(currentSelector){
      const m = l.match(/^([a-zA-Z-]+)\s*:\s*([^;]+);?/);
      if(m){
        decls.push({selector: currentSelector, prop: camel(m[1]), rawProp: m[1], value: m[2].trim(), line: l});
      }
    }
  }
  return {lines, decls};
}

function camel(s){ return s.replace(/-([a-z])/g, (_,c)=>c.toUpperCase()); }

function explainFor(prop){
  const key = prop;
  return EXPLAIN[key] || "This property controls presentation. See MDN for detailed reference.";
}

function suggestionsFor(prop){
  return SUGGEST[prop] || [];
}

// Step through logic
function updateUI(){
  const total = state.lines.length;
  const idx = state.index;
  const bar = progress.querySelector(".bar");
  if(total>0){ bar.style.width = Math.round(((idx+1)/total)*100) + "%"; }
  const line = state.lines[idx] || "No line";
  currentLine.textContent = line;
  statusPill.textContent = `Line ${idx+1} of ${total}`;

  // Try to show explanation if it looks like a declaration
  const m = line.match(/^([a-zA-Z-]+)\s*:\s*([^;]+);?/);
  suggestions.innerHTML = "";
  if(m){
    const prop = camel(m[1]);
    const val = m[2].trim();
    const text = explainFor(prop);
    explainText.textContent = text + " Example value here is " + val + ".";
    // Suggestion chips
    for(const v of suggestionsFor(prop)){
      const chip = document.createElement("button");
      chip.className = "suggestion";
      chip.textContent = `${m[1]}: ${v}`;
      chip.addEventListener("click", ()=> applyTemp(m[1], v));
      suggestions.appendChild(chip);
    }
    // Apply this line into preview
    applyToPreview(line);
  }else{
    explainText.textContent = "Selector or structural line. The browser groups declarations inside braces. The cascade and specificity decide which rules apply.";
  }
  nextBtn.disabled = state.index >= state.lines.length-1;
  prevBtn.disabled = state.index <= 0;
  ttsBtn.disabled = false;
}

function applyToPreview(line){
  const m = line.match(/^([a-zA-Z-]+)\s*:\s*([^;]+);?/);
  if(!m){ return; }
  const prop = m[1];
  const val = m[2].trim().replace(/currentColor/gi, getComputedStyle(liveFrame).color || baseColor.value);
  const doc = liveFrame.contentDocument;
  const els = doc.querySelectorAll(".box");
  els.forEach(el=> el.style.setProperty(prop, val));
}

function applyTemp(prop, value){
  const doc = liveFrame.contentDocument;
  doc.querySelectorAll(".box").forEach(el=> el.style.setProperty(prop, value));
}

// Controls
analyseBtn.addEventListener("click", ()=>{
  const {lines} = parseCSS(cssInput.value);
  state.lines = lines;
  state.index = 0;
  updateUI();
});
nextBtn.addEventListener("click", ()=>{
  if(state.index < state.lines.length-1){ state.index++; updateUI(); }
});
prevBtn.addEventListener("click", ()=>{
  if(state.index > 0){ state.index--; updateUI(); }
});

// Voice
function loadVoices(){
  const voices = window.speechSynthesis.getVoices();
  state.voices = voices;
  voiceSelect.innerHTML = "";
  const preferredLang = langSelect.value;
  const filtered = voices.filter(v=> v.lang.toLowerCase().startsWith(preferredLang)).sort((a,b)=>{
    const ag = a.name.includes("Google") ? -1 : 1;
    const bg = b.name.includes("Google") ? -1 : 1;
    return ag - bg || a.name.localeCompare(b.name);
  });
  for(const v of filtered){
    const opt = document.createElement("option");
    opt.value = v.voiceURI;
    opt.textContent = `${v.name} ${v.lang}`;
    voiceSelect.appendChild(opt);
  }
  if(filtered[0]){ voiceSelect.value = filtered[0].voiceURI; }
}
langSelect.addEventListener("change", ()=>{
  state.lang = langSelect.value;
  loadVoices();
});

ttsBtn.addEventListener("click", ()=>{
  const utter = new SpeechSynthesisUtterance(explainText.textContent);
  const chosen = state.voices.find(v=> v.voiceURI === voiceSelect.value) || null;
  if(chosen){ utter.voice = chosen; }
  utter.lang = langSelect.value;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
});

// Simple guard to avoid overlapping speech
document.addEventListener("visibilitychange", ()=>{
  if(document.hidden){ window.speechSynthesis.cancel(); }
});
