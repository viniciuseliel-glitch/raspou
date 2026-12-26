import {parado} from './comum.js?v=7d743d92e4'; import {imagem} from './efeitos.js?v=7d743d92e4';
/** Globo de bingo em 3D no canvas: gaiola que gira, bolas soltas com peso e a sorteada que desce pelo trilho.
 *  Medidas em frações da largura da tela do globo; y para baixo, z para quem olha. O suporte é imagem (arte/simbolos.py, globotras e globofrente). */
const CORES = [['#5b9bff', '#1f6fe0', '#0b3684'], ['#ff6474', '#e0182f', '#7d0717'], ['#b57cf5', '#7b35c9', '#3f1475'], ['#4fd18b', '#0f9a4e', '#05512a'], ['#ffbd5c', '#f08a00', '#8f4700']];
const CY = .4, R = .34, r = .062, DISCO = .68, FUNDO = Math.sqrt(1 - DISCO * DISCO), MAX = 40, G = 5.2, GUINADA = .3, cg = Math.cos(GUINADA), sg = Math.sin(GUINADA), TAU = Math.PI * 2;
const TRILHO = [[.5, .695], [.515, .752], [.56, .772], [.64, .789], [.72, .8], [.803, .811]]; // por onde passa o centro da bola
const DIST = TRILHO.reduce((l, p, i) => [...l, i ? l[i - 1] + Math.hypot(p[0] - TRILHO[i - 1][0], p[1] - TRILHO[i - 1][1]) : 0], []), TOTAL = DIST.at(-1);
const tela = (l, a = l) => { const c = document.createElement('canvas'); c.width = l; c.height = a; return c; }, folga = (a, b) => a + Math.random() * (b - a);
const girar3 = (v, x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a), d = (v[0] * x + v[1] * y + v[2] * z) * (1 - c), [p, q, t] = v; v[0] = p * c + (y * t - z * q) * s + x * d; v[1] = q * c + (z * p - x * t) * s + y * d; v[2] = t * c + (x * q - y * p) * s + z * d; };
const guardados = {}; const guardar = (k, f) => guardados[k] ||= f();
/** Corpo colorido, disco com o número e brilho são separados: o disco se move com a rotação, a luz fica parada. */
const corpo = (c, d) => guardar(`c${c}|${d}`, () => { const t = tela(d), x = t.getContext('2d'), m = d / 2, g = x.createRadialGradient(m * .68, m * .56, 0, m, m, m); g.addColorStop(0, CORES[c][0]); g.addColorStop(.5, CORES[c][1]); g.addColorStop(1, CORES[c][2]); x.fillStyle = g; x.beginPath(); x.arc(m, m, m - .5, 0, TAU); x.fill(); return t; });
const disco = (n, d) => guardar(`n${n}|${d}`, () => { const t = tela(d), x = t.getContext('2d'), m = d / 2; x.fillStyle = '#fffdf6'; x.beginPath(); x.arc(m, m, m - .5, 0, TAU); x.fill(); x.fillStyle = '#25130a'; x.font = `${d * .66}px Lilita, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, m, d * .54); return t; });
const luz = d => guardar(`l|${d}`, () => { const t = tela(d), x = t.getContext('2d'), m = d / 2; x.beginPath(); x.arc(m, m, m - .5, 0, TAU); x.clip(); let g = x.createRadialGradient(m * .8, m * .7, m * .5, m, m, m); g.addColorStop(0, 'rgba(20,5,0,0)'); g.addColorStop(1, 'rgba(20,5,0,.42)'); x.fillStyle = g; x.fillRect(0, 0, d, d); g = x.createRadialGradient(m * .66, m * .42, 0, m * .66, m * .42, m * .42); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.35, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, d, d); return t; });

export class Globo {
  constructor(cv, fora) {
    this.tela = cv; const e = this.e = Math.min(devicePixelRatio || 1, 2), L = this.L = cv.clientWidth; cv.width = cv.height = Math.round(L * e); this.x = cv.getContext('2d'); this.k = L * e;
    this.resto = [...Array(75).keys()].map(i => i + 1).filter(n => !fora.includes(n)).sort(() => Math.random() - .5); this.bolas = []; this.fase = 0; this.w = 0; this.ate = 0; this.roda = false; this.solta = null;
    this.tras = imagem('globo-tras'); this.frente = imagem('globo-frente'); this.encher(); for (let i = 0; i < 260; i++) this.passo(1 / 120);
    this.fim = performance.now() + 300; Promise.all([this.tras, this.frente].map(i => i.decode?.().catch(() => 0))).then(() => this.ligar()); this.ligar();
  }
  encher() { while (this.bolas.length < MAX && this.resto.length) { const a = folga(0, TAU), b = Math.acos(folga(-1, 1)), u = [Math.cos(a), Math.sin(a), 0], v = [-Math.sin(a), Math.cos(a), 0], g = folga(-1, 1); girar3(u, 0, 1, 0, g); girar3(v, 0, 1, 0, g); const q = R * .6 * Math.cbrt(Math.random()); this.bolas.push({n: this.resto.pop(), p: [q * Math.sin(b) * Math.cos(a), q * Math.sin(b) * Math.sin(a), q * Math.cos(b)], v: [0, 0, 0], u, d: v}); } }
  girar(ms) { this.largar(); this.encher(); this.ate = performance.now() + ms; this.fim = this.ate + 2600; this.ligar(); }
  /** A bola n desce pelo trilho. Devolve onde ela parou na página: {x, y, lado}. */
  async sair(n) {
    const i = this.bolas.findIndex(b => b.n === n), k = this.resto.indexOf(n); if (i < 0 && k < 0 || !this.tela.isConnected) return null;
    const b = this.bolas.reduce((m, q) => q.p[1] + q.p[2] * .3 > m.p[1] + m.p[2] * .3 ? q : m); // a que está mais perto da boca; no meio do giro ninguém vê a troca de número
    if (i >= 0) this.bolas[i].n = b.n; else this.resto[k] = b.n;
    this.bolas.splice(this.bolas.indexOf(b), 1); const dura = 820; this.solta = {n, de: [.5 + b.p[0], CY + b.p[1]], t0: performance.now(), dura}; this.fim = Math.max(this.fim, performance.now() + 2200); this.ligar();
    await new Promise(q => setTimeout(q, dura)); const c = this.tela.getBoundingClientRect(), [x, y] = TRILHO.at(-1); return {x: c.left + x * c.width, y: c.top + y * c.height, lado: 2 * r * c.width};
  }
  largar() { if (this.solta) { this.solta = null; this.ligar(); } }
  ligar() { if (this.roda || !this.tela.isConnected) return; if (parado()) { this.w = 0; return this.pintar(performance.now()); } this.roda = true; this.antes = performance.now(); requestAnimationFrame(t => this.quadro(t)); }
  quadro(t) {
    if (!this.tela.isConnected) return; const d = Math.min(.034, Math.max(.001, (t - this.antes) / 1000)); this.antes = t; const alvo = t < this.ate ? 6.4 : 0; this.w += (alvo - this.w) * Math.min(1, d * (alvo ? 7 : 3.2)); if (!alvo && this.w < .04) this.w = 0; this.fase += this.w * d;
    for (let i = 0; i < 3; i++) this.passo(d / 3); this.pintar(t); if (t < this.fim || this.w) requestAnimationFrame(q => this.quadro(q)); else this.roda = false;
  }
  passo(d) {
    const l = this.bolas, w = this.w, lim = R - r, mexe = Math.min(1, w / 4);
    for (const b of l) {
      const {p, v} = b; v[1] += G * d; const f = 1.7 * mexe * d; v[1] += (-w * p[2] * .8 - v[1]) * f; v[2] += (w * p[1] * .8 - v[2]) * f; // a gaiola arrasta as bolas para cima, pela frente
      if (mexe) for (let i = 0; i < 3; i++) v[i] += folga(-9, 9) * mexe * d; const a = 1 - (mexe ? .5 : 2.4) * d; for (let i = 0; i < 3; i++) { v[i] *= a; p[i] += v[i] * d; }
      const q = Math.hypot(...p); if (q > lim) { const n = p.map(c => c / q), s = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], at = Math.min(1, 9 * d); for (let i = 0; i < 3; i++) { p[i] = n[i] * lim; if (s > 0) v[i] -= 1.35 * s * n[i]; } v[0] -= v[0] * at * .4; v[1] += (-w * p[2] - v[1]) * at * (mexe || .15); v[2] += (w * p[1] - v[2]) * at * (mexe || .4); }
    }
    for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) {
      const a = l[i], b = l[k], x = b.p[0] - a.p[0], y = b.p[1] - a.p[1], z = b.p[2] - a.p[2], h = x * x + y * y + z * z; if (h >= 4 * r * r || h < 1e-9) continue;
      const s = Math.sqrt(h), n = [x / s, y / s, z / s], o = (2 * r - s) * .46, v = (a.v[0] - b.v[0]) * n[0] + (a.v[1] - b.v[1]) * n[1] + (a.v[2] - b.v[2]) * n[2];
      for (let j = 0; j < 3; j++) { a.p[j] -= n[j] * o; b.p[j] += n[j] * o; if (v > 0) { a.v[j] -= v * .72 * n[j]; b.v[j] += v * .72 * n[j]; } }
    }
    for (const b of l) { // rola conforme anda; parada, vira devagar o número para a frente
      let x = b.v[2] / r * .7, y = 0, z = -b.v[0] / r * .7; const vel = Math.hypot(...b.v), n = [b.u[1] * b.d[2] - b.u[2] * b.d[1], b.u[2] * b.d[0] - b.u[0] * b.d[2], b.u[0] * b.d[1] - b.u[1] * b.d[0]], s = n[2] < 0 ? -1 : 1;
      if (vel < .12) { x = z = 0; x += n[1] * s * .9; y -= n[0] * s * .9; } const m = Math.hypot(x, y, z); if (m > .02) { girar3(b.u, x / m, y / m, z / m, m * d); girar3(b.d, x / m, y / m, z / m, m * d); }
    }
  }
  esfera(n, cx, cy, u, v, raio, sombra = 0) {
    const {x, k} = this, q = raio * k, d = Math.ceil(r * k * 2.3), c = (n - 1) / 15 | 0; x.setTransform(1, 0, 0, 1, cx * k, cy * k); x.drawImage(corpo(c, d), -q, -q, 2 * q, 2 * q);
    let nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], s = 1; if (nz < 0) { nx = -nx; ny = -ny; s = -1; }
    x.setTransform(u[0] * s, u[1] * s, v[0], v[1], cx * k + nx * FUNDO * q, cy * k + ny * FUNDO * q); const a = DISCO * q; x.drawImage(disco(n, Math.ceil(DISCO * d)), -a, -a, 2 * a, 2 * a);
    x.setTransform(1, 0, 0, 1, cx * k, cy * k); x.drawImage(luz(d), -q, -q, 2 * q, 2 * q); if (sombra > .02) { x.fillStyle = `rgba(20,4,0,${sombra})`; x.beginPath(); x.arc(0, 0, q, 0, TAU); x.fill(); }
  }
  gaiola(frente) {
    const {x, k} = this, c = new Path2D(), linha = f => { let dentro = false; for (let i = 0; i <= 28; i++) { const [a, b, z] = f(i / 28), px = a * cg + z * sg, pz = z * cg - a * sg; if (pz >= 0 === frente) { const X = (.5 + px) * k, Y = (CY + b) * k; dentro ? c.lineTo(X, Y) : c.moveTo(X, Y); dentro = true; } else dentro = false; } };
    for (let i = 0; i < 14; i++) { const f = this.fase + i * TAU / 14, cf = Math.cos(f), sf = Math.sin(f); linha(t => { const a = t * Math.PI, s = R * Math.sin(a); return [-R * Math.cos(a), s * cf, s * sf]; }); }
    for (const h of [-.93, -.6, 0, .6, .93]) { const q = R * Math.sqrt(1 - h * h); for (const m of [0, .5]) linha(t => { const a = (m + t / 2) * TAU; return [R * h, q * Math.cos(a), q * Math.sin(a)]; }); }
    x.setTransform(1, 0, 0, 1, 0, 0); x.lineCap = 'round'; x.lineJoin = 'round'; const g = this.k / 180; for (const [cor, larg, dy] of frente ? [['#6b3d02', 1.75, .35], ['#f3b52c', 1.15, 0], ['#fff2b8', .42, -.25]] : [['#5a3404', 1.4, 0], ['#a87418', .8, 0]]) { x.strokeStyle = cor; x.lineWidth = larg * g; x.translate(0, dy * g); x.stroke(c); x.setTransform(1, 0, 0, 1, 0, 0); }
  }
  manivela() { const {x, k} = this, a = this.fase, X = .945, y = CY + Math.cos(a) * .1; x.setTransform(k, 0, 0, k, 0, 0); x.lineCap = 'round'; for (const [c, l] of [['#6b3d02', .03], ['#e9a920', .021], ['#ffeaa0', .006]]) { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); x.moveTo(.92, CY); x.lineTo(X, CY); x.lineTo(X, y); x.stroke(); } const g = x.createRadialGradient(X - .01, y - .012, 0, X, y, .034); g.addColorStop(0, '#ff8d92'); g.addColorStop(.45, '#d5142b'); g.addColorStop(1, '#6d0613'); x.fillStyle = g; x.beginPath(); x.arc(X, y, .033, 0, TAU); x.fill(); }
  pintar(t) {
    const {x, k, solta} = this; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, k, k); if (this.tras.naturalWidth) x.drawImage(this.tras, 0, 0, k, k);
    const g = x.createRadialGradient(.44 * k, .3 * k, .03 * k, .5 * k, CY * k, R * k); g.addColorStop(0, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(10,0,20,.34)'); x.fillStyle = g; x.beginPath(); x.arc(.5 * k, CY * k, R * k, 0, TAU); x.fill(); this.gaiola(false);
    for (const b of [...this.bolas].sort((a, c) => a.p[2] - c.p[2])) this.esfera(b.n, .5 + b.p[0], CY + b.p[1], b.u, b.d, r * (1 + b.p[2] * .3), Math.max(0, .3 - (b.p[2] / R + 1) * .24));
    this.gaiola(true); this.manivela();
    if (solta) { // cai pela boca, corre no trilho e bate no fim
      const q = Math.min(1, (t - solta.t0) / solta.dura), cai = .2; let X, Y, s = 0;
      if (q < cai) { const f = (q / cai) ** 2; X = solta.de[0] + (TRILHO[0][0] - solta.de[0]) * f; Y = solta.de[1] + (TRILHO[0][1] - solta.de[1]) * f; }
      else { const f = (q - cai) / (1 - cai), z = f < .84 ? (f / .84) ** 1.35 : 1 - Math.sin((f - .84) / .16 * Math.PI) * .05; s = z * TOTAL; let i = 1; while (i < DIST.length - 1 && DIST[i] < s) i++; const h = (s - DIST[i - 1]) / (DIST[i] - DIST[i - 1]); X = TRILHO[i - 1][0] + (TRILHO[i][0] - TRILHO[i - 1][0]) * h; Y = TRILHO[i - 1][1] + (TRILHO[i][1] - TRILHO[i - 1][1]) * h; }
      const a = (s - TOTAL) / r, c = Math.cos(a), n = Math.sin(a); this.esfera(solta.n, X, Y, [c, n, 0], [-n, c, 0], r * 1.04);
    }
    x.setTransform(1, 0, 0, 1, 0, 0); if (this.frente.naturalWidth) x.drawImage(this.frente, 0, 0, k, k);
  }
}
