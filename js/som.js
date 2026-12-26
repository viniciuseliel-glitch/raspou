/** Os sons são sintetizados na hora: nada para baixar, resposta imediata ao dedo. Só a voz do bingo é gravada. */
let c, voz, geral, efeitos, sala, musica, chiado, rasp, tempoMusica, passo = 0, proximo = 0;
const ler = k => { try { return localStorage.getItem(k) !== '0'; } catch { return true; } };
const escolha = k => { try { const v = localStorage.getItem(k); return v === null ? null : v === '1'; } catch { return null; } };
export const pref = {som: ler('som'), musica: ler('musica'), voz: escolha('voz')};
const nota = m => 440 * 2 ** ((m - 69) / 12);

function ligar() {
  if (c) return;
  c = new (window.AudioContext || window.webkitAudioContext)({latencyHint: 'interactive'});
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .18;
  geral = c.createGain(); geral.gain.value = pref.som ? .85 : 0; geral.connect(lim).connect(c.destination);
  efeitos = c.createGain(); efeitos.connect(geral); voz = c.createGain(); voz.gain.value = 1.3; voz.connect(geral);
  // sala: eco curto e claro, feito de ruído que se apaga
  const n = c.sampleRate * 1.7 | 0, ir = c.createBuffer(2, n, c.sampleRate);
  for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += ((Math.random() * 2 - 1) - y) * (1 - t * .8); d[i] = y * (1 - t) ** 3.2; } }
  const rev = c.createConvolver(); rev.buffer = ir; sala = c.createGain(); sala.gain.value = .3; sala.connect(rev).connect(geral);
  const m = c.sampleRate * 2, b = c.createBuffer(1, m, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < m; i++) d[i] = Math.random() * 2 - 1; chiado = b;
  musica = c.createGain(); musica.gain.value = pref.musica ? .2 : 0; musica.connect(geral);
  // raspagem: dois ruídos sempre ligados (corpo + areia); o dedo só abre o volume
  const f = c.createBufferSource(); f.buffer = chiado; f.loop = true;
  const corpo = c.createBiquadFilter(); corpo.type = 'bandpass'; corpo.frequency.value = 1500; corpo.Q.value = .8;
  const areia = c.createBiquadFilter(); areia.type = 'highpass'; areia.frequency.value = 4200; const ga = c.createGain(); ga.gain.value = .55;
  const treme = c.createGain(), lfo = c.createOscillator(), gl = c.createGain(); treme.gain.value = .7; lfo.type = 'triangle'; lfo.frequency.value = 34; gl.gain.value = .3; lfo.connect(gl).connect(treme.gain);
  const g = c.createGain(); g.gain.value = 0; f.connect(corpo).connect(treme); f.connect(areia).connect(ga).connect(treme); treme.connect(g).connect(efeitos); f.start(); lfo.start();
  rasp = {g: g.gain, corpo: corpo.frequency, lfo: lfo.frequency};
}
export function acordar() { try { ligar(); if (c.state !== 'running' && !document.hidden) c.resume(); if (pref.musica && !tempoMusica) tocarMusica(); } catch { /* aparelho sem áudio */ } }
document.addEventListener('visibilitychange', () => { if (c) document.hidden && !mantido ? c.suspend() : c.resume(); }); // o painel do bingo continua falando com a janela atrás de outra
export function mudar(qual, v) {
  pref[qual] = v; try { localStorage.setItem(qual, v ? '1' : '0'); } catch { /* sem armazenamento */ }
  acordar(); if (!c || qual === 'voz') return;
  if (qual === 'som') geral.gain.setTargetAtTime(v ? .85 : 0, c.currentTime, .03);
  else { musica.gain.setTargetAtTime(v ? .2 : 0, c.currentTime, .2); if (!v) { clearInterval(tempoMusica); tempoMusica = 0; } }
}
const pronto = () => c && c.state === 'running' && pref.som;

function osc(tipo, f, t, dur, vol, saida = efeitos, eco = 0, ate = 0, atq = .004) {
  const o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atq); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(saida); if (eco) { const e = c.createGain(); e.gain.value = eco; g.connect(e).connect(sala); }
  o.start(t); o.stop(t + dur + .02);
}
function ruido(t, dur, vol, tipo, f, ate, saida = efeitos, eco = 0) {
  const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = chiado; q.type = tipo; q.frequency.setValueAtTime(f, t); if (ate) q.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(q).connect(g); g.connect(saida); if (eco) { const e = c.createGain(); e.gain.value = eco; g.connect(e).connect(sala); }
  s.start(t, Math.random()); s.stop(t + dur + .02);
}
/** Marimba: fundamental + 4ª e 10ª parciais, o som de madeira afinada. */
function marimba(m, t, vol = .3, saida = efeitos, eco = .5) { const f = nota(m); osc('sine', f, t, .7, vol, saida, eco); osc('sine', f * 3.93, t, .16, vol * .35, saida); osc('sine', f * 9.6, t, .05, vol * .16, saida); }
/** Sino metálico: parciais que não são múltiplos exatos. */
function sino(m, t, vol = .2, dur = 1.4) { const f = nota(m); [[1, 1, 1], [2.01, .5, .7], [2.76, .32, .5], [5.4, .2, .25]].forEach(([r, v, d]) => osc('sine', f * r, t, dur * d, vol * v, efeitos, .7)); }
function metal(m, t, dur, vol) { // naipe de metais curto
  const f = nota(m), q = c.createBiquadFilter(), g = c.createGain(); q.type = 'lowpass'; q.Q.value = 1.2; q.frequency.setValueAtTime(f * 1.5, t); q.frequency.linearRampToValueAtTime(f * 7, t + .05); q.frequency.exponentialRampToValueAtTime(f * 2.4, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .025); g.gain.setValueAtTime(vol * .8, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  for (const x of [-6, 5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = x; o.connect(q); o.start(t); o.stop(t + dur + .02); }
  q.connect(g); g.connect(efeitos); g.connect(sala);
}
const bumbo = (t, v = .7) => { osc('sine', 135, t, .32, v, efeitos, 0, 42, .002); };
const vibrar = p => { try { if (pref.som) navigator.vibrate?.(p); } catch { /* sem vibração */ } };

const S = {
  toque(t) { osc('triangle', 620, t, .06, .3, efeitos, 0, 420, .001); ruido(t, .02, .18, 'highpass', 3000); },
  mudou(t) { marimba(76, t, .16); },
  pedido(t) { ruido(t, .16, .16, 'bandpass', 900, 3200); marimba(67, t + .05, .25); marimba(74, t + .15, .25); },
  chegou(t) { [67, 71, 74, 79].forEach((m, i) => sino(m, t + i * .09, .13, 1.2)); ruido(t, .5, .08, 'highpass', 5000, 9000, efeitos, .5); vibrar([30, 60, 30, 60, 80]); },
  chamado(t) { sino(79, t, .22, 1); sino(84, t + .16, .22, 1.5); vibrar([80, 60, 80]); },
  erro(t) { osc('triangle', 466, t, .16, .26, efeitos, 0, 370); osc('triangle', 370, t + .13, .26, .26, efeitos, 0, 277); osc('triangle', 233, t, .3, .14); vibrar(60); },
  abrir(t) { ruido(t, .3, .6, 'bandpass', 700, 4500, efeitos, .3); osc('sine', 180, t + .2, .14, .4, efeitos, 0, 80); },
  revela(t, n) { const m = [60, 62, 64, 67, 69, 72, 74, 76, 79][Math.min(n, 8)]; marimba(m + 7, t, .3); ruido(t, .05, .13, 'highpass', 5200); vibrar(12); },
  par(t) { sino(83, t + .05, .1, .8); sino(88, t + .13, .1, .9); vibrar([15, 40, 15]); },
  coracao(t) { osc('sine', 74, t, .2, .55, efeitos, 0, 44, .006); osc('sine', 66, t + .17, .24, .42, efeitos, 0, 40, .006); /* alto-falante de celular não toca grave: a batida também precisa de médios */ osc('triangle', 290, t, .11, .3, efeitos, .1, 170, .004); osc('triangle', 250, t + .17, .13, .22, efeitos, .1, 150, .004); ruido(t, .05, .16, 'bandpass', 520); ruido(t + .17, .05, .11, 'bandpass', 460); vibrar(18); },
  chocalho(t, dura = .85) { for (let i = 0; i < dura * 34; i++) { const u = t + i / 34 + Math.random() * .02, v = .05 + Math.random() * .08; osc('sine', 900 + Math.random() * 1700, u, .035, v, efeitos, .12, 0, .001); ruido(u, .02, v, 'bandpass', 2400 + Math.random() * 1500); } ruido(t, dura, .1, 'bandpass', 500, 900); },
  rola(t) { osc('sine', 520, t + .15, .07, .25, efeitos, .1, 240, .002); for (let i = 0; i < 13; i++) { const u = t + .2 + .5 * (i / 13) ** .75; osc('sine', 1500 + i * 45, u, .03, .05, efeitos, .1, 0, .001); ruido(u, .035, .1, 'bandpass', 1300 + i * 60); } sino(91, t + .71, .09, .35); },
  bola(t) { osc('sine', 300, t, .12, .42, efeitos, .2, 900, .003); sino(84, t + .06, .13, .9); vibrar(20); },
  carimbo(t) { osc('sine', 190, t, .1, .42, efeitos, 0, 80, .002); osc('triangle', 420, t, .05, .16, efeitos, 0, 260, .001); ruido(t, .04, .3, 'bandpass', 1400); vibrar(15); },
  nada(t) { marimba(67, t, .24); marimba(64, t + .17, .22); marimba(60, t + .36, .24); },
  conta(t) { osc('square', 2100, t, .03, .06); sino(88, t + .02, .16, .7); osc('sine', 3150, t, .12, .18, efeitos, .4); },
  vitoria(t) {
    vibrar([60, 40, 60, 40, 160]); bumbo(t); ruido(t, .9, .2, 'highpass', 4500, 8000, efeitos, .6);
    [[67, 0, .14], [72, .14, .14], [76, .28, .14], [79, .42, .6]].forEach(([m, a, d]) => { metal(m, t + a, d, .13); metal(m - 12, t + a, d, .08); });
    [64, 67, 72].forEach(m => metal(m, t + .42, .7, .07)); bumbo(t + .42);
    for (let i = 0; i < 12; i++) sino([84, 88, 91, 96][i % 4], t + .5 + i * .075, .06, .8);
  },
  grande(t) {
    vibrar([80, 40, 80, 40, 80, 40, 400]);
    for (let i = 0; i < 14; i++) ruido(t + i * .045, .08, .05 + i * .012, 'bandpass', 1600, 0, efeitos, .2); // rufo
    const z = t + .68; bumbo(z, .9); ruido(z, 1.8, .3, 'highpass', 3500, 7000, efeitos, .8);
    const acordes = [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79], [72, 76, 79, 84]];
    acordes.forEach((a, k) => { const u = z + [0, .36, .72, 1.08][k], d = k === 3 ? 1.9 : .33; a.forEach(m => metal(m, u, d, k === 3 ? .085 : .075)); osc('triangle', nota(a[0] - 24), u, d, .3); bumbo(u, .75); if (k) ruido(u, .5, .16, 'highpass', 5000); });
    for (let i = 0; i < 34; i++) { const u = z + .5 + i * .085 + Math.random() * .04; sino([84, 86, 88, 91, 93, 96][Math.random() * 6 | 0], u, .05, .55); } // chuva de moedas
    [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => sino(m, z + 1.1 + i * .06, .1, 1.8));
  }
};
export function tocar(nome, x) { if (!pronto()) { if (nome === 'coracao' || !pref.som) return; if (!c) return; } try { S[nome](c.currentTime + .005, x); } catch { /* aparelho sem áudio */ } }
/** forca 0..1 pela velocidade do dedo */
export function raspagem(forca) {
  if (!c || !rasp) return; const t = c.currentTime;
  rasp.g.setTargetAtTime(forca ? .1 + forca * .34 : 0, t, forca ? .012 : .045);
  if (forca) { rasp.corpo.setTargetAtTime(1000 + forca * 1900, t, .03); rasp.lfo.setTargetAtTime(20 + forca * 38, t, .03); }
}
/* ---------- voz do bingo: uma fala de cada vez; se atrasar muito, a nova corta a velha ---------- */
const falas = {}; let ditas_ = 0, atual = null, fimVoz = 0, geracao = 0, fila = Promise.resolve(), mantido = null;
const fala = n => falas[n] ||= fetch(`voz/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => { delete falas[n]; return null; });
export const vozLigada = padrao => pref.voz ?? padrao;
/** Baixa antes as falas que ainda podem ser usadas, de cinco em cinco. */
export async function preparar(sairam = []) {
  const g = geracao, l = ['cantos', 'linha', 'cheia', 'empate', ...Array.from({length: 75}, (_, i) => i + 1).filter(n => !sairam.includes(n)).map(n => String(n).padStart(2, '0'))];
  while (l.length && g === geracao) await Promise.all(l.splice(0, 5).map(fala));
}
export function falar(nome) {
  const g = geracao; fila = fila.then(async () => {
    if (!pronto() || g !== geracao) return; const b = await Promise.race([fala(nome), new Promise(r => setTimeout(r, 2500))]); if (!b) return;
    const a = await c.decodeAudioData(b.slice(0)); if (!pronto() || g !== geracao) return; let t = c.currentTime + .01;
    if (fimVoz > t) { if (fimVoz - t > 2) atual?.stop(t); else t = fimVoz + .05; }
    atual = c.createBufferSource(); atual.buffer = a; atual.connect(voz); atual.start(t); fimVoz = t + a.duration; ditas_++;
    efeitos.gain.cancelScheduledValues(t); efeitos.gain.setTargetAtTime(.45, t, .03); efeitos.gain.setTargetAtTime(1, fimVoz, .1);
  }).catch(() => 0);
}
/** Quantas falas já tocaram neste aparelho (os testes conferem por aqui). */
export const ditas = () => ditas_;
/** Nome de quem bateu: não dá para gravar antes, então usa a voz do próprio aparelho, se ele tiver uma em português. */
export function dizer(texto) {
  const g = geracao; fila.then(() => setTimeout(() => {
    const v = window.speechSynthesis?.getVoices().filter(x => /^pt[-_]BR/i.test(x.lang)); if (!v?.length || g !== geracao || !pronto()) return;
    const u = new SpeechSynthesisUtterance(texto); u.lang = 'pt-BR'; u.voice = v.find(x => /natural|francisca/i.test(x.name)) || v[0]; speechSynthesis.speak(u);
  }, c ? Math.max(0, fimVoz - c.currentTime) * 1000 + 150 : 0));
}
export function calar() { geracao++; window.speechSynthesis?.cancel(); try { atual?.stop(); } catch { /* já parou */ } atual = null; fimVoz = 0; if (c) { efeitos.gain.cancelScheduledValues(0); efeitos.gain.setTargetAtTime(1, c.currentTime, .05); } }
/** Um chiado que ninguém ouve mantém a caixa Bluetooth acordada: dormindo, ela come o começo de cada fala. */
export function manter(sim) {
  try {
    if (!sim) { mantido?.stop(); mantido = null; return; } if (mantido) return; ligar();
    const g = c.createGain(); g.gain.value = .0004; mantido = c.createBufferSource(); mantido.buffer = chiado; mantido.loop = true; mantido.connect(g).connect(c.destination); mantido.start();
  } catch { mantido = null; }
}
/** Abaixa a música para o suspense e a comemoração. */
export function abaixar(sim) { if (c && pref.musica) musica.gain.setTargetAtTime(sim ? .05 : .2, c.currentTime, .4); }

/* Bossa leve: violão dedilhado, baixo, ganzá. 8 compassos, com melodia que entra às vezes. */
const HARM = [[48, 64, 67, 71, 74], [48, 64, 67, 71, 74], [45, 60, 64, 67, 71], [45, 60, 64, 67, 71], [50, 60, 65, 69, 72], [43, 59, 65, 69, 74], [52, 62, 67, 71, 74], [45, 61, 64, 67, 71]];
const MEL = {2: [[0, 76], [3, 79], [6, 76]], 3: [[2, 74], [5, 72]], 6: [[0, 79], [3, 78], [6, 74]], 7: [[4, 73], [6, 76]]};
function tocarMusica() {
  proximo = c.currentTime + .3; const col = 60 / 116 / 2;
  tempoMusica = setInterval(() => {
    if (c.state !== 'running' || !pref.som) return; if (proximo < c.currentTime - .5) proximo = c.currentTime + .1;
    while (proximo < c.currentTime + .5) {
      const cp = Math.floor(passo / 8) % 8, p = passo % 8, volta = Math.floor(passo / 64), t = proximo + (p % 2 ? .012 : 0), h = HARM[cp];
      if (p === 0 || p === 4) osc('triangle', nota(p ? h[0] + 7 - 12 : h[0] - 12), t, .5, .5, musica, 0, 0, .012);
      if ([0, 3, 4, 7].includes(p)) h.slice(1).forEach((m, i) => { osc('triangle', nota(m), t + i * .007, .38, .1, musica, .06); });
      ruido(t, p % 4 === 2 ? .07 : .035, p % 4 === 2 ? .11 : .05, 'highpass', 7000, 0, musica);
      if (volta % 2) for (const [q, m] of MEL[cp] || []) if (q === p) marimba(m, t, .26, musica, .1);
      proximo += col; passo++;
    }
  }, 120);
}
