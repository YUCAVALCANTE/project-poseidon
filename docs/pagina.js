// Idioma: ?lang= na URL, depois a escolha salva (a mesma da página inicial), depois o navegador.
const raiz = document.documentElement;
const META = JSON.parse(document.getElementById('meta-idiomas').textContent);
const L = (pt, en) => (raiz.lang === 'en' ? en : pt);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const nf = (v, d = 0) => v.toLocaleString(raiz.lang === 'en' ? 'en-US' : 'pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const redesenhar = [];
function aplicarIdioma(id) {
  raiz.lang = id === 'en' ? 'en' : 'pt-BR';
  document.title = META[id].titulo;
  $('meta[name="description"]').content = META[id].descricao;
  for (const b of $$('.idiomas button')) b.setAttribute('aria-pressed', String(b.dataset.lang === id));
  for (const el of $$('[data-en]')) {
    const attr = el.dataset.attr || 'alt';
    if (el.dataset.pt === undefined) el.dataset.pt = el.getAttribute(attr);
    el.setAttribute(attr, id === 'en' ? el.dataset.en : el.dataset.pt);
  }
  redesenhar.forEach((f) => f());
}
let salvo = null;
try { salvo = localStorage.getItem('idioma'); } catch (e) { /* armazenamento bloqueado */ }
const daUrl = new URLSearchParams(location.search).get('lang');
const inicial = [daUrl, salvo].find((x) => x === 'pt' || x === 'en') || ((navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en');
for (const b of $$('.idiomas button')) b.addEventListener('click', () => {
  aplicarIdioma(b.dataset.lang);
  try { localStorage.setItem('idioma', b.dataset.lang); } catch (e) { /* ignora */ }
  const u = new URL(location.href);
  if (u.searchParams.has('lang')) { u.searchParams.set('lang', b.dataset.lang); history.replaceState(null, '', u); }
});
const pouco = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Corrente fictícia: fluxo médio para leste com três redemoinhos. Unidade: km e horas.
const N = 260, PASSO = 0.25, HORAS = 48;
const rnd = (() => { let s = 7; return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); })();
const normal = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
const RED = [[28.1, 11.9, 10.8, -1.1], [45.9, -10.7, 16.6, 1.8], [65.2, -9.6, 12.2, -1.3]];
function corrente(x, y) {
  let u = 1.35, v = 0.1;
  for (const [cx, cy, r, f] of RED) { const dx = x - cx, dy = y - cy, g = f * Math.exp(-(dx * dx + dy * dy) / (2 * r * r)); u += (-dy / r) * g * 1.6; v += (dx / r) * g * 1.6; }
  return [u, v];
}
const rotas = Array.from({ length: N }, (_, i) => {
  let x = i ? normal() * 1.2 : 0, y = i ? normal() * 1.2 : 0; const k = i ? 1 + normal() * 0.06 : 1; const r = [[x, y]];
  for (let t = PASSO; t <= HORAS + 1e-9; t += PASSO) { const [u, v] = corrente(x, y), [a, b] = corrente(x + u * k * PASSO / 2, y + v * k * PASSO / 2); x += a * k * PASSO; y += b * k * PASSO; r.push([x, y]); }
  return r;
});
const dist = (h) => { const i = Math.round(h / PASSO), o = rotas[0][i]; return rotas.slice(1).map((r) => Math.hypot(r[i][0] - o[0], r[i][1] - o[1])).sort((a, b) => a - b); };
const q = (v, p) => v[Math.min(v.length - 1, Math.floor(p * v.length))];
const cv = $('#mar'), cx = cv.getContext('2d'), h = $('#h');
let rodando = 0;
function pintar() {
  const R = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== Math.round(R.width * dpr) || cv.height !== Math.round(R.height * dpr)) { cv.width = Math.round(R.width * dpr); cv.height = Math.round(R.height * dpr); }
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, R.width, R.height);
  const cel = innerWidth <= 820, x0 = cel ? 26 : Math.max(560, R.width * 0.42), esc = Math.min((R.width - x0 - 40) / 88, R.height / 62), y0 = R.height * (cel ? 0.5 : 0.44);
  const P = ([x, y]) => [x0 + x * esc, y0 - y * esc];
  // setas da corrente
  cx.strokeStyle = 'rgba(121,207,255,.26)'; cx.lineWidth = 1;
  for (let x = -20; x < 100; x += 5) for (let y = -32; y < 34; y += 5) { const [u, v] = corrente(x, y), [a, b] = P([x, y]); cx.beginPath(); cx.moveTo(a, b); cx.lineTo(a + u * esc * 0.9, b - v * esc * 0.9); cx.stroke(); }
  const n = Math.round(+h.value / PASSO);
  cx.lineWidth = 0.8; cx.strokeStyle = 'rgba(230,244,255,.17)';
  for (const r of rotas) { cx.beginPath(); for (let i = 0; i <= n; i += 2) { const [a, b] = P(r[i]); i ? cx.lineTo(a, b) : cx.moveTo(a, b); } cx.stroke(); }
  cx.fillStyle = '#e6f4ff';
  for (const r of rotas) { const [a, b] = P(r[n]); cx.beginPath(); cx.arc(a, b, cel ? 1.5 : 2.1, 0, 7); cx.fill(); }
  cx.strokeStyle = '#79cfff'; cx.lineWidth = 2.6; cx.beginPath();
  for (let i = 0; i <= n; i++) { const [a, b] = P(rotas[0][i]); i ? cx.lineTo(a, b) : cx.moveTo(a, b); } cx.stroke();
  const [a, b] = P(rotas[0][n]); cx.fillStyle = '#79cfff'; cx.beginPath(); cx.arc(a, b, 6, 0, 7); cx.fill();
  cx.strokeStyle = '#e6f4ff'; cx.lineWidth = 1.5; const e = 10 * esc, bx = R.width - 30 - e, by = R.height - (cel ? 18 : 126);
  cx.beginPath(); cx.moveTo(bx, by - 5); cx.lineTo(bx, by); cx.lineTo(bx + e, by); cx.lineTo(bx + e, by - 5); cx.stroke();
  cx.fillStyle = '#e6f4ff'; cx.font = '500 13px Inter, sans-serif'; cx.textAlign = 'right'; cx.fillText('10 km', bx + e, by - 10);
}
function desenhar() {
  const t = +h.value, d = dist(t);
  $('#h-v').textContent = t + ' h';
  $('#play').textContent = rodando ? L('Pausar', 'Pause') : L('Soltar', 'Release');
  $('#tab').innerHTML = [6, 24, 48].map((x) => { const v = dist(x); return `<tr><td>${x} h</td><td>${nf(q(v, 0.5), 1)} km</td><td>${nf(q(v, 0.9), 1)} km</td></tr>`; }).join('');
  if (!rodando) $('#ver').textContent = t === 0 ? L(`Na partida, metade das partículas está a menos de ${nf(q(d, 0.5), 1)} km do ponto central.`, `At the start, half the particles are less than ${nf(q(d, 0.5), 1)} km from the central point.`)
    : L(`Depois de ${t} h, metade da nuvem está a mais de ${nf(q(d, 0.5), 1)} km da ponta da linha azul, que seria a previsão única.`, `After ${t} h, half the cloud is more than ${nf(q(d, 0.5), 1)} km from the end of the blue line, which would be the single forecast.`);
  pintar();
}
function parar() { cancelAnimationFrame(rodando); rodando = 0; desenhar(); }
$('#play').addEventListener('click', () => {
  if (rodando) return parar();
  if (pouco) { h.value = +h.value >= 48 ? 0 : 48; return desenhar(); }
  if (+h.value >= 48) h.value = 0;
  let ini = performance.now(), de = +h.value; rodando = 1;
  const passo = (agora) => { const v = de + (agora - ini) / 140; h.value = Math.min(48, v); if (v >= 48) return parar(); rodando = requestAnimationFrame(passo); desenhar(); };
  rodando = requestAnimationFrame(passo);
});
h.addEventListener('input', () => { if (rodando) { cancelAnimationFrame(rodando); rodando = 0; } desenhar(); });
addEventListener('resize', pintar);
redesenhar.push(desenhar);

aplicarIdioma(inicial);
