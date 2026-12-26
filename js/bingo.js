import {$, html, icone, traco, cartela, vestir, vars, valor, real, plural, quando, lembrar, parado, TEMAS} from './comum.js?v=98e6a48703';
import * as som from './som.js?v=98e6a48703'; import * as fx from './efeitos.js?v=98e6a48703';
import {camada, fazer, carregar, recado, estado} from './app.js?v=98e6a48703'; import {comecar} from './bingopainel.js?v=98e6a48703';

const espera = ms => new Promise(r => setTimeout(r, ms)), attr = s => Object.assign(html``, {s}), LETRAS = 'BINGO', coluna = n => (n - 1) / 15 | 0;
export const PADRAO = {cantos: 'Quatro cantos', linha: 'Linha', cheia: 'Cartela cheia'}, CURTO = {cantos: 'cantos', linha: 'linha', cheia: 'cheia'};
const LINHAS = [0, 1, 2, 3, 4].flatMap(i => [[0, 1, 2, 3, 4].map(k => i * 5 + k), [0, 1, 2, 3, 4].map(k => k * 5 + i)]).concat([[0, 6, 12, 18, 24], [4, 8, 12, 16, 20]]);
const CASAS = {cantos: [[0, 4, 20, 24]], linha: LINHAS, cheia: [[...Array(25).keys()]]};
/** O que vale cada prêmio: presente, ou a parte do total recolhido. */
export const vale = (b, p) => !p.parte ? p.nome : b.estado === 'venda' ? `${p.parte}% do total${p.valor ? `, ${valor(p.valor)} até agora` : ''}` : valor(p.valor);
export const nomes = l => l.length < 2 ? l[0] : l.slice(0, -1).join(', ') + ' e ' + l.at(-1);
const bola = (n, mais = '') => html`<span class="bola c${coluna(n)} ${mais}"><i>${LETRAS[coluna(n)]}</i><b>${n}</b></span>`;
export const cartelaBingo = (b, dizer, preco) => cartela({nome: b.nome, tema: b.tema, frase: b.frase || `Bingo: ${b.premios.length > 1 ? plural(b.premios.length, 'prêmio', 'prêmios') : 'cartela cheia'}`, premios: [{icone: 'bingo', grande: 1}, ...b.premios.slice(-2).reverse().map(p => ({icone: p.icone, grande: 0}))]},
  html`<div class="rodape"><span class="preco">${preco ?? (b.estado === 'venda' ? real(b.preco) : b.estado === 'fim' ? 'Terminou' : b.bolas.length ? `Bola ${b.bolas.length}` : 'Começou')}</span><span>${dizer}</span></div>`);
const cheia = b => b.premios.find(p => p.padrao === 'cheia');
const dizer = b => { const eu = b.premios.filter(p => p.ganhadores.some(g => g.eu && g.venceu)), c = cheia(b).ganhadores.filter(g => g.venceu);
  return b.estado === 'fim' ? eu.length ? html`<b>Você ganhou!</b>` : html`<b>${nomes(c.map(g => g.nome))}</b> fez a cartela cheia` : b.estado === 'jogo' ? b.minhas.length ? html`Jogar com <b>${plural(b.minhas.length, 'cartela', 'cartelas')}</b>` : 'Já começou. Toque para assistir' : b.minhas.length ? html`Você tem <b>${plural(b.minhas.length, 'cartela', 'cartelas')}</b>` : html`Vale <b>${vale(b, cheia(b))}</b>`; };
export const bilhete = b => html`<button class="oferta" data-ac="${b.estado === 'venda' ? 'ver_bingo' : 'abrir_bingo'}" data-id="${b.id}">${cartelaBingo(b, dizer(b))}</button>`;
export const meusBingos = E => E.bingos.filter(b => b.minhas.length && b.estado !== 'fim').map(b => html`<button class="oferta" data-ac="abrir_bingo" data-id="${b.id}">${cartelaBingo(b, b.estado === 'jogo' ? dizer(b) : 'Esperando o gerente começar', b.estado === 'jogo' ? null : plural(b.minhas.length, 'cartela', 'cartelas'))}</button>`);
export const linhaGanho = (g, botao = '') => html`<div class="linha premio ${g.entregue ? 'feito' : ''}">${icone(g.icone, 52)}<div><b>${g.parte ? valor(g.valor) : g.premio}</b><small>${botao ? `${g.nome}, ` : ''}${PADRAO[g.padrao]} no ${g.jogo}</small><small>${g.entregue ? 'Entregue ' + quando(g.entregue) : 'Ganho ' + quando(g.criado)}</small></div>${botao}</div>`;

/* ---------- comprar ---------- */
export function comprar(id) {
  const E = estado(), b = E.bingos.find(x => x.id === id); if (!b) return; if (b.estado !== 'venda') return abrir(id);
  const resta = b.por_pessoa ? Math.max(0, b.por_pessoa - b.meus) : Infinity, max = Math.min(b.limite, b.livres, resta); let q = 1;
  const el = camada(html`${cartelaBingo(b, dizer(b))}<div class="premiacao"><h3>O que está valendo</h3>${b.premios.map(p => html`<div>${icone(p.icone, 40)}<b>${PADRAO[p.padrao]}</b><span>${vale(b, p)}</span></div>`)}
    <p class="nota">Cartela com 24 números de 1 a 75. O sistema confere tudo: se você completar, todos ficam sabendo na hora.</p></div>
    ${b.minhas.length ? html`<button class="btn claro" data-minhas>Ver minhas cartelas (${b.minhas.length})</button><p class="nota"></p>` : ''}
    ${max > 0 ? html`<h3>Quantas cartelas?</h3><div class="rapidos">${[1, 2, 3, 5, 10, 20].filter(n => n <= max).map(n => html`<button data-q="${n}">${n}</button>`)}</div><div class="compra"><div class="conta-qtd"><button class="redondo" data-m="-1" aria-label="Menos uma">${traco('menos')}</button><output aria-live="polite">1</output><button class="redondo" data-m="1" aria-label="Mais uma">${traco('mais')}</button></div><button class="btn" data-pedir></button></div>${E.aviso ? html`<p class="nota">${E.aviso}</p>` : ''}${b.por_pessoa ? html`<p class="nota">Limite de ${plural(b.por_pessoa, 'cartela', 'cartelas')} por pessoa${b.meus ? `, você já pediu ${b.meus}` : ''}.</p>` : ''}<p class="nota">O gerente libera as cartelas e anota o pagamento.</p>`
      : html`<p class="nota forte">${b.livres > 0 ? `Você já pegou o limite de ${b.por_pessoa} por pessoa.` : 'As cartelas acabaram.'}</p>`}`, 'folha', b.nome);
  const pinta = () => { if (max <= 0) return; $('output', el).textContent = q; $('[data-pedir]', el).textContent = b.preco ? `Pedir por ${real(b.preco * q)}` : 'Pedir grátis'; $('[data-m="-1"]', el).disabled = q <= 1; $('[data-m="1"]', el).disabled = q >= max; el.querySelectorAll('[data-q]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.q === q)); }; pinta();
  el.addEventListener('click', async e => {
    const m = e.target.closest('[data-m],[data-q]'); if (m) { q = m.dataset.q ? +m.dataset.q : Math.max(1, Math.min(max, q + +m.dataset.m)); som.tocar('mudou'); return pinta(); }
    if (e.target.closest('[data-minhas]')) { som.tocar('toque'); el.fechar(); return abrir(id); }
    const k = e.target.closest('[data-pedir]'); if (!k) return;
    if (await fazer('pedir', {jogo: id, qtd: q, preco: b.preco}, k)) { som.tocar('pedido'); el.fechar(); recado('Pedido enviado ao gerente.'); return carregar(); }
    await carregar(); const n = estado()?.bingos?.find(x => x.id === id); if (el.isConnected && n && (n.preco !== b.preco || n.estado !== 'venda')) { el.fechar(); n.estado === 'venda' && comprar(id); }
  });
}
let aviso = null;
/** Cartelas que acabaram de ser liberadas, ou o bingo que começou. */
export function chamar(b, titulo, botao) {
  if (salao?.id === b.id) return; if (document.querySelector('.camada.cheia')) return recado(`${b.nome}: ${titulo}`);
  aviso?.fechar(); som.tocar(/^Você/.test(titulo) ? 'vitoria' : 'chegou'); const el = aviso = camada(html`<div class="chegada"><h2>${titulo}</h2>${cartelaBingo(b, dizer(b))}<button class="btn" data-ja>${botao}</button></div>`, 'folha', titulo);
  fx.confete([TEMAS[b.tema].brilho, TEMAS[b.tema].a, '#fff'], 50); $('[data-ja]', el).onclick = () => { el.fechar(); abrir(b.id); };
}

/* ---------- globo ---------- */
const prontas = {};
function bolinha(n, d) { // bola com o número já escrito, no tamanho exato: desenhar vira só copiar
  const k = n + '|' + d, im = fx.imagem('bola' + (coluna(n) + 1)); if (prontas[k]) return prontas[k]; if (!im.complete || !im.naturalWidth) return null;
  const t = document.createElement('canvas'); t.width = t.height = d; const x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, d, d); x.font = `${d * .46}px Lilita, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#25130a'; x.fillText(n, d / 2, d * .53); return prontas[k] = t;
}
class Globo {
  constructor(tela, fora) {
    this.tela = tela; const e = this.e = Math.min(devicePixelRatio || 1, 2), L = this.L = tela.clientWidth; tela.width = tela.height = L * e; this.x = tela.getContext('2d'); this.R = L * .43; this.cy = L * .46; this.r = L * .083; this.ate = 0; this.roda = false;
    const resto = [...Array(75).keys()].map(i => i + 1).filter(n => !fora.includes(n)).sort(() => Math.random() - .5); this.reserva = resto.splice(24);
    this.bolas = resto.map((n, i) => ({n, x: (i % 5 - 2) * this.r * 1.9 + (Math.random() - .5) * 4, y: this.R * .5 - (i / 5 | 0) * this.r * 1.7, vx: 0, vy: 0, a: Math.random() * 6}));
    const f = this.fundo = document.createElement('canvas'); f.width = f.height = L * e; let c = f.getContext('2d'); c.scale(e, e); const m = L / 2;
    let g = c.createLinearGradient(m - L * .2, 0, m + L * .2, 0); g.addColorStop(0, '#8a5a10'); g.addColorStop(.3, '#ffe08a'); g.addColorStop(.6, '#e0a02a'); g.addColorStop(1, '#7a4c08'); c.fillStyle = g; c.beginPath(); c.moveTo(m - L * .13, L * .84); c.lineTo(m + L * .13, L * .84); c.lineTo(m + L * .23, L * .985); c.lineTo(m - L * .23, L * .985); c.fill();
    g = c.createRadialGradient(m - L * .1, this.cy - L * .14, L * .04, m, this.cy, this.R); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(.7, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,.3)'); c.fillStyle = g; c.beginPath(); c.arc(m, this.cy, this.R, 0, 7); c.fill();
    const v = this.vidro = document.createElement('canvas'); v.width = v.height = L * e; c = v.getContext('2d'); c.scale(e, e); c.lineWidth = L * .018; c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(m, this.cy, this.R, 0, 7); c.stroke();
    c.lineCap = 'round'; c.lineWidth = L * .035; c.strokeStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(m, this.cy, this.R * .84, 3.5, 4.35); c.stroke(); c.lineWidth = L * .02; c.beginPath(); c.arc(m, this.cy, this.R * .84, 4.5, 4.62); c.stroke();
    this.assentar = performance.now() + 1500; Promise.all([1, 2, 3, 4, 5].map(i => fx.imagem('bola' + i).decode?.().catch(() => 0))).then(() => this.ligar());
  }
  girar(ms) { this.ate = performance.now() + ms; this.assentar = this.ate + 1900; this.ligar(); }
  tirar(n) { const i = this.bolas.findIndex(b => b.n === n), k = this.reserva.indexOf(n); if (k >= 0) this.reserva.splice(k, 1); const j = i >= 0 ? i : k >= 0 ? -1 : -2; if (j < 0) return; const nova = this.reserva.pop(); if (nova) Object.assign(this.bolas[j], {n: nova, x: (Math.random() - .5) * this.R * .6, y: -this.R * .7, vx: 0, vy: 0}); else this.bolas.splice(j, 1); this.ligar(); }
  ligar() { if (this.roda || !this.tela.isConnected) return; if (parado()) { for (let i = 0; i < 90; i++) this.passo(.016, false); return this.pintar(); } this.roda = true; this.antes = performance.now(); requestAnimationFrame(t => this.quadro(t)); }
  quadro(t) { if (!this.tela.isConnected) return; const d = Math.min(.032, Math.max(.001, (t - this.antes) / 1000)); this.antes = t; this.passo(d / 2, t < this.ate); this.passo(d / 2, t < this.ate); this.pintar(); if (t < this.assentar) requestAnimationFrame(q => this.quadro(q)); else this.roda = false; }
  passo(d, gira) {
    const {R, r, bolas: l} = this, g = R * 13, lim = R - r;
    for (const b of l) {
      if (gira) { const w = 9; b.vx += (-b.y * w - b.vx) * 5 * d + (Math.random() - .5) * R * 60 * d; b.vy += (b.x * w - b.vy) * 5 * d + (Math.random() - .62) * R * 60 * d; } else { b.vx *= 1 - 1.6 * d; }
      b.vy += g * d; b.x += b.vx * d; b.y += b.vy * d; b.a += b.vx / r * d;
      const q = Math.hypot(b.x, b.y); if (q > lim) { const nx = b.x / q, ny = b.y / q, v = b.vx * nx + b.vy * ny; b.x = nx * lim; b.y = ny * lim; if (v > 0) { b.vx -= 1.5 * v * nx; b.vy -= 1.5 * v * ny; } }
    }
    for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) { const p = l[i], q = l[k], dx = q.x - p.x, dy = q.y - p.y, h = dx * dx + dy * dy; if (h >= 4 * r * r || !h) continue; const s = Math.sqrt(h), nx = dx / s, ny = dy / s, o = (2 * r - s) / 2; p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o; const v = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny; if (v > 0) { const j = v * .82; p.vx -= j * nx; p.vy -= j * ny; q.vx += j * nx; q.vy += j * ny; } }
  }
  pintar() {
    const {x, e, L, r} = this, d = Math.round(r * 2 * e); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, L * e, L * e); x.drawImage(this.fundo, 0, 0);
    for (const b of this.bolas) { const s = bolinha(b.n, d); if (!s) continue; const c = Math.cos(b.a), n = Math.sin(b.a); x.setTransform(c, n, -n, c, (L / 2 + b.x) * e, (this.cy + b.y) * e); x.drawImage(s, -d / 2, -d / 2); }
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(this.vidro, 0, 0);
  }
}

/* ---------- marcação com o dedo: fica guardada neste aparelho ---------- */
const chaveMarcas = id => `${estado().zerado}|${id}`;
function lerMarcas(id) { try { const g = JSON.parse(localStorage.getItem('bingo-marcas')); return g?.k === chaveMarcas(id) ? new Set(g.m) : new Set(); } catch { return new Set(); } }
function guardarMarcas() { try { localStorage.setItem('bingo-marcas', JSON.stringify({k: chaveMarcas(salao.id), m: [...salao.marcas]})); } catch { /* sem armazenamento */ } }

/* ---------- salão: a mesma tela para quem joga e para quem sorteia ---------- */
let salao = null; export const aberto = () => salao?.id;
const achar = id => estado()?.bingos?.find(b => b.id === id), ger = () => estado()?.papel === 'gerente';
export const falando = () => som.vozLigada(ger()); // quem fala é o controle; cada celular liga a sua se quiser
export function abrir(id) {
  if (salao?.id === id) return; const b = achar(id); if (!b) return; salao?.el.fechar(); const g = ger();
  const el = camada(html`<section class="salao ${g ? 'ger' : 'jog'}" data-tema="${b.tema}" data-bingo="${id}" style="${vars(b.tema)}" aria-label="${b.nome}"><div class="raios"></div>
    <header><button class="redondo" data-fechar aria-label="Fechar">✕</button><span><b>${b.nome}</b><small class="situ"></small></span><button class="redondo" data-voz></button></header>
    <div class="palco"><canvas class="globo" aria-hidden="true"></canvas><div class="vez"><div class="grande" aria-live="assertive"></div><div class="ultimas" aria-label="Últimas bolas"></div></div></div>
    <div class="marcos"></div><p class="frase" role="status"></p>
    ${g ? html`<div class="rolagem"><div class="mesao" role="img"></div><div class="sala"></div></div>` : html`<div class="rolagem"><div class="cartelas"></div></div>`}<footer></footer><div class="fim" role="status"></div></section>`, 'cheia', b.nome);
  const s = salao = {el, id, b, vistas: b.bolas.length, dadas: new Set(b.premios.filter(p => p.ganhadores.length).map(p => p.id)), marcas: g ? new Set() : lerMarcas(id), andando: false, montado: '', perto: true};
  vestir(el); s.globo = null; (document.fonts?.load('20px Lilita') ?? Promise.resolve()).catch(() => 0).then(() => requestAnimationFrame(() => { if (el.isConnected) s.globo = new Globo($('.globo', el), s.b.bolas); }));
  som.abaixar(true); if (g) som.manter(true); if (falando()) som.preparar(b.bolas);
  el.aoFechar = () => { if (salao === s) salao = null; som.abaixar(false); som.manter(false); som.calar(); fx.limpar(); fx.mover(); };
  el.addEventListener('click', e => tocou(e, s)); el.addEventListener('change', e => mudou(e.target, s)); pintar(s); grande(s, b.bolas.at(-1)); ultimas(s); return el;
}
/** Chamado a cada novidade do servidor. */
export function atualizar() {
  const s = salao; if (!s) return; const b = achar(s.id); if (!b) { s.el.fechar(); return s.b.estado === 'fim' ? undefined : recado('Este bingo foi cancelado.', true); }
  if (b.estado === 'jogo' && s.b.estado === 'venda') { som.tocar('chegou'); if (falando()) { som.falar('comecou'); som.preparar(b.bolas); } }
  if (s.b.ritmo && !b.ritmo && b.estado === 'jogo' && b.premios.some((p, i) => p.ganhadores.length > s.b.premios[i].ganhadores.length)) s.retomar = true;   // o automático parou porque alguém bateu
  s.b = b; if (!s.andando) andar(s);
}
async function andar(s) {
  s.andando = true; const vivo = () => salao === s && s.el.isConnected;
  try {
    while (vivo()) {
      if (s.vistas < s.b.bolas.length) { if (s.b.bolas.length - s.vistas > 1) s.vistas = s.b.bolas.length - 1; s.perto = false; pintar(s); await soltar(s, s.b.bolas[s.vistas], vivo); continue; } // depois de uma queda, mostra só a última
      s.perto = true; const p = s.b.premios.find(q => q.ganhadores.length && !s.dadas.has(q.id)); if (!p) break; s.dadas.add(p.id); pintar(s); await anunciar(s, p);
      if (s.b.premios.some(q => q.ganhadores.length && !s.dadas.has(q.id))) for (let i = 0; i < 35 && s.anuncio && vivo(); i++) await espera(100); // dois prêmios na mesma bola: dá tempo de ver o primeiro
    }
  } finally { s.andando = false; if (vivo()) pintar(s); }
}
async function soltar(s, n, vivo) {
  const calmo = parado(); if ($('.ganhou', s.el.parentNode) || s.anuncio) recolher(s); som.tocar('chocalho'); s.globo?.girar(820); $('.grande', s.el).firstElementChild?.classList.add('foi'); await espera(calmo ? 60 : 820); if (!vivo()) return;
  grande(s, n, true); s.globo?.tirar(n); som.tocar('bola'); if (falando()) som.falar(String(n).padStart(2, '0')); await espera(calmo ? 60 : 640); if (!vivo()) return;
  s.vistas++; ultimas(s); pintar(s, n); if (!ger() && s.b.minhas.some(c => c.n.includes(n))) som.tocar(s.b.marcar ? 'carimbo' : 'mudou'); await espera(calmo ? 30 : 380);
}
function grande(s, n, sai) { $('.grande', s.el).innerHTML = n ? bola(n, sai ? 'sai' : '').s : html`<span class="bola vazia"><b>?</b></span>`.s; }
function ultimas(s) { $('.ultimas', s.el).innerHTML = s.b.bolas.slice(0, s.vistas).slice(-6, -1).reverse().map(n => bola(n).s).join(''); }

/* ---------- pintar ---------- */
const abertos = s => s.b.premios.filter(p => !s.dadas.has(p.id)).map(p => p.padrao);
/** O que falta numa cartela: {n: bolas que faltam, padrao, casas que decidem quando só falta uma}. */
function conta(c, saiu, ps) {
  let r = {n: 99, padrao: '', alvos: new Set()}; for (const p of ps) for (const l of CASAS[p]) { const f = l.filter(i => c.n[i] && !saiu.has(c.n[i])); if (f.length < r.n) r = {n: f.length, padrao: p, alvos: r.n === 1 ? r.alvos : new Set()}; if (f.length === 1) r.alvos.add(f[0]); } return r;
}
function pintar(s, nova) {
  const {el, b} = s, saiu = new Set(b.bolas.slice(0, s.vistas)), g = ger(), fim = b.estado === 'fim' && !abertos(s).length;
  $('.situ', el).textContent = b.estado === 'venda' ? 'Ainda não começou' : fim ? 'Terminou' : saiu.size ? `${plural(saiu.size, 'bola', 'bolas')} de 75` : 'Começou';
  const v = $('[data-voz]', el), lig = falando(); v.innerHTML = traco(lig ? 'voz' : 'semvoz').s; v.setAttribute('aria-pressed', lig); v.setAttribute('aria-label', lig ? 'Parar de falar os números' : 'Falar os números');
  $('.marcos', el).innerHTML = b.premios.map(p => { const q = s.dadas.has(p.id) && p.ganhadores.filter(x => x.venceu); return html`<div class="${q ? 'saiu' : ''}">${icone(p.icone, 30)}<span><b>${PADRAO[p.padrao]}</b><small>${q ? nomes(q.map(x => x.eu ? 'Você' : x.nome)) : p.parte ? valor(p.valor) : p.nome}</small></span></div>`.s; }).join('');
  if (g) painel(s, saiu, fim); else cartelas(s, saiu, nova, fim);
  const f = $('.frase', el), t = b.estado === 'venda' ? g ? `${plural(b.vendidas, 'cartela liberada', 'cartelas liberadas')} para ${plural(b.pessoas, 'pessoa', 'pessoas')}` : b.minhas.length ? 'Suas cartelas estão prontas. Espere o gerente começar.' : 'As cartelas ainda estão à venda na Banca.' : fim ? 'Obrigado por jogar!' : b.por_uma && s.perto ? `${plural(b.por_uma, 'pessoa está', 'pessoas estão')} por uma bola!` : b.ritmo ? `Uma bola a cada ${b.ritmo} segundos` : g ? 'Você sorteia as bolas' : 'O gerente sorteia as bolas';
  if (f.textContent !== t) f.textContent = t; f.classList.toggle('quente', !!b.por_uma && s.perto && !fim);
}
function cartelas(s, saiu, nova, fim) {
  const {b, el} = s, ps = abertos(s), auto = b.marcar, cs = b.minhas.map(c => ({...c, f: conta(c, saiu, ps)})), q = $('.cartelas', el), pe = $('footer', el);
  if (auto && cs.length > 4 && ps.length) cs.sort((x, y) => x.f.n - y.f.n || x.id - y.id); // com muitas, a que está mais perto vem primeiro
  if (fim) { const g = new Set(b.premios.flatMap(p => p.ganhadores.map(x => x.cartela))); cs.sort((x, y) => g.has(y.id) - g.has(x.id) || x.id - y.id); }
  const tem = (c, n) => auto ? saiu.has(n) : s.marcas.has(c.id + ':' + n), monta = auto + '|' + cs.map(c => c.id).join();
  if (s.montado !== monta) { s.montado = monta; q.className = `cartelas ${cs.length < (auto ? 2 : 3) ? 'uma' : ''} ${auto ? '' : 'dedo'}`;
    q.innerHTML = cs.length ? cs.map(c => html`<article class="folheto" data-c="${c.id}"><div class="letras">${[...LETRAS].map((l, i) => html`<i class="c${i}">${l}</i>`)}</div><div class="numeros5">${c.n.map((n, i) => n ? auto ? html`<span data-n="${n}">${n}</span>` : html`<button data-n="${n}">${n}</button>` : html`<span class="livre">${traco('estrela')}</span>`)}</div><p><small>nº ${c.id}</small><b class="falta"></b></p></article>`.s).join('') : html`<div class="sem-cartela"><p>${b.estado === 'venda' ? 'Você ainda não tem cartela liberada.' : 'Você não tem cartela neste bingo, mas pode acompanhar por aqui.'}</p></div>`.s; }
  for (const c of cs) { const a = $(`[data-c="${c.id}"]`, q), ganhou = b.premios.filter(p => s.dadas.has(p.id) && p.ganhadores.some(g => g.cartela === c.id)), quente = ps.length && c.f.n === 1 && b.estado === 'jogo';
    a.classList.toggle('quente', !!quente); a.classList.toggle('bateu', !!ganhou.length); [...a.querySelectorAll('.numeros5>*')].forEach((x, i) => { const n = c.n[i]; if (!n) return; const m = tem(c, n); x.classList.toggle('marcada', m); x.classList.toggle('agora', m && auto && n === nova); x.classList.toggle('alvo', !!quente && c.f.alvos.has(i)); if (!auto) x.setAttribute('aria-pressed', m); });
    $('.falta', a).textContent = ganhou.length ? `Bateu: ${nomes(ganhou.map(p => CURTO[p.padrao]))}` : fim || b.estado === 'venda' ? '' : c.f.n < 25 ? `${c.f.n === 1 ? 'Falta 1' : `Faltam ${c.f.n}`}: ${CURTO[c.f.padrao]}` : ''; }
  if (nova && cs.some(c => c.f.n === 1) && !fim) som.tocar('coracao');
  const esquecidas = auto ? 0 : cs.reduce((t, c) => t + c.n.filter(n => saiu.has(n) && !s.marcas.has(c.id + ':' + n)).length, 0);
  pe.innerHTML = html`${esquecidas && !fim ? html`<button class="btn mini claro" data-marcar>Marcar as que faltam (${esquecidas})</button>` : ''}${saiu.size ? html`<button class="link" data-bolas>Ver as bolas que saíram</button>` : ''}`.s;
}
export const mesao = saiu => html`${[...LETRAS].map((l, c) => html`<div class="fila"><i class="c${c}">${l}</i>${Array.from({length: 15}, (_, i) => { const n = c * 15 + i + 1; return html`<span class="${saiu.has(n) ? 'c' + c : ''}">${n}</span>`; })}</div>`)}`;
function painel(s, saiu, fim) {
  const {b, el} = s, ultima = b.bolas[s.vistas - 1], m = $('.mesao', el); m.innerHTML = mesao(saiu).s; m.setAttribute('aria-label', `Saíram: ${[...saiu].join(', ') || 'nenhuma bola'}`); if (ultima) m.children[coluna(ultima)].children[(ultima - 1) % 15 + 1].classList.add('ultima');
  const l = [...b.participantes].sort((x, y) => (x.falta ?? 99) - (y.falta ?? 99)), n = k => l.filter(p => p.onde.estado === k).length, longe = l.length - n('certo');
  $('.sala', el).innerHTML = html`${b.estado !== 'fim' && l.length ? html`<div class="placar ${longe ? 'alerta' : ''}"><b>${longe ? `${plural(longe, 'pessoa não está', 'pessoas não estão')} na tela do bingo.` : 'Todos na tela do bingo.'}</b>${longe ? html`<button class="btn mini claro" data-chamar>Levar todos para o bingo (${longe})</button>` : ''}</div>` : ''}
    <div class="gente">${l.map(p => { const o = p.onde.estado, t = o === 'fora' ? 'Fora do jogo' : o === 'aberto' ? 'Em outra tela' : 'Na tela do bingo', c = html`<b>${p.nome}</b><small>${plural(p.cartelas, 'cartela', 'cartelas')}${p.falta && s.perto && b.estado === 'jogo' ? `, ${p.falta === 1 ? 'falta 1' : `faltam ${p.falta}`}` : ''}</small><small>${fim ? '' : t}</small>`; return b.estado !== 'fim' && o !== 'certo' ? html`<button class="${o === 'fora' ? 'fora' : 'errado'}" data-chamar="${p.id}">${c}<small class="puxar">Abrir o bingo</small></button>` : html`<span class="${p.falta === 1 && s.perto ? 'raspar' : 'certo'}">${c}</span>`; })}</div>${b.estado === 'jogo' ? html`<label class="chave"><span>Marcar as cartelas sozinho</span><input type="checkbox" role="switch" name="marcar" ${b.marcar ? attr('checked') : ''}></label>` : ''}`.s;
  const pe = $('footer', el), r = lembrar('bingo-ritmo') || 8, k = [b.estado, b.ritmo, fim, r].join(); const ocupado = s.andando && !b.ritmo;
  if (s.pe !== k) { s.pe = k; pe.innerHTML = (b.estado === 'venda' ? html`<button class="btn verde" data-comecar>Começar o bingo</button>` : b.estado === 'fim' ? html`<button class="btn claro" data-fechar>Fechar</button>`
    : html`${b.ritmo ? html`<button class="btn" data-ritmo="0">Pausar o automático</button>` : html`<button class="btn verde" data-bola>Sortear bola</button>`}
      <div class="comandos">${b.ritmo ? '' : html`<button class="btn mini claro" data-ritmo>Sortear sozinho</button>`}<label class="tempo"><span class="sr">Segundos entre as bolas</span><select name="tempo">${[5, 8, 12, 20].map(t => html`<option value="${t}" ${t === (b.ritmo || +r) ? attr('selected') : ''}>a cada ${t} s</option>`)}</select></label></div>`).s; }
  const bt = $('[data-bola]', pe); if (bt) bt.disabled = ocupado;
}
const agir = async (rota, d, b) => { const r = await fazer(rota, {id: salao.id, ...d}, b); if (r) carregar(); return r; };

/* ---------- alguém bateu: todos ficam sabendo ---------- */
async function anunciar(s, p) {
  const {b, el} = s, raiz = $('.salao', el), gs = p.ganhadores, ganhou = gs.filter(g => g.venceu), eu = gs.find(g => g.eu), fim = p.padrao === 'cheia', empate = gs.length > 1, m = TEMAS[b.tema], cores = [m.brilho, '#fff', m.a, '#ffcf3d', '#ff4f5e'], voce = eu?.venceu;
  const leva = !p.parte ? p.nome : empate ? `${valor(Math.min(...ganhou.map(g => g.valor)))} para cada pessoa` : valor(ganhou[0].valor), outros = fim ? b.premios.filter(q => q !== p && q.ganhadores.length) : [];
  await espera(parado() ? 0 : 350); if (salao !== s) return; s.anuncio = true; som.tocar(voce ? fim ? 'grande' : 'vitoria' : ger() ? 'vitoria' : 'chegou'); if (falando()) setTimeout(() => { if (salao !== s) return; som.falar(p.padrao); if (empate) som.falar('empate'); som.dizer(`${nomes(ganhou.map(g => g.nome || 'Você'))} ${ganhou.length > 1 ? 'bateram' : 'bateu'}!`); }, 250);
  raiz.classList.add('ganhou'); if (voce && fim) raiz.classList.add('grandao'); fx.confete(cores, voce || fim ? 120 : 60); if (voce) fx.chuva(['moeda', p.icone], fim ? 40 : 16, 2);
  $('.fim', el).innerHTML = html`<div class="premiado"><small>${fim ? 'Bingo!' : `${PADRAO[p.padrao]}!`}</small>${icone(p.icone, 170)}<h2>${voce ? gs.length > 1 && p.parte ? 'Você também bateu!' : 'Você bateu!' : `${nomes(ganhou.map(g => g.nome))} ${ganhou.length > 1 ? 'bateram' : 'bateu'}!`}</h2><p class="leva">${leva}</p>
    ${empate ? html`<p>${p.parte ? 'Deu empate: o prêmio foi dividido.' : `Deu empate, decidido na pedra maior: ${gs.map(g => `${g.eu ? 'você' : g.nome} ${g.pedra}`).join(', ')}.`}</p>` : ''}${voce ? html`<p>O gerente já foi avisado. Está em Prêmios.</p>` : ''}${outros.length ? html`<p>${outros.map(q => `${PADRAO[q.padrao]}: ${nomes(q.ganhadores.filter(g => g.venceu).map(g => g.eu ? 'você' : g.nome))}`).join('. ')}.</p>` : ''}
    <div class="botoes">${ger() && !fim && s.retomar ? html`<button class="btn verde" data-ritmo>Continuar sorteando</button><button class="btn claro" data-continuar>Parar um pouco</button>` : html`<button class="btn claro" data-continuar>${fim ? 'Ver como ficou' : 'Continuar'}</button>`}</div></div>`.s; fx.mover($('.fim', el)); await espera(parado() ? 100 : 1500);
}
function recolher(s) { s.anuncio = s.retomar = false; $('.salao', s.el).classList.remove('ganhou', 'grandao'); fx.limpar(); fx.mover(); $('.fim', s.el).innerHTML = ''; }

async function mudou(c, s) {
  if (c.name === 'tempo') { lembrar('bingo-ritmo', c.value); if (s.b.ritmo) agir('g/bingo_ritmo', {ritmo: +c.value}); }
  if (c.name === 'marcar') { som.tocar('mudou'); if (!await agir('g/bingo_marcar', {marcar: c.checked})) c.checked = !c.checked; }
}
async function tocou(e, s) {
  const n = e.target.closest('[data-n]'), b = e.target.closest('button'); som.acordar();
  if (n && !s.b.marcar && !ger()) { const v = +n.dataset.n, k = n.closest('[data-c]').dataset.c + ':' + v; if (!s.b.bolas.slice(0, s.vistas).includes(v)) { n.classList.remove('nao'); void n.offsetWidth; n.classList.add('nao'); return som.tocar('toque'); } s.marcas.has(k) ? s.marcas.delete(k) : s.marcas.add(k); som.tocar('carimbo'); guardarMarcas(); return pintar(s); }
  if (!b) return; const d = b.dataset;
  if ('fechar' in d) { som.tocar('toque'); return s.el.fechar(); }
  if ('continuar' in d) { som.tocar('toque'); return recolher(s); }
  if ('voz' in d) { som.mudar('voz', !falando()); if (falando()) { if (!som.pref.som) recado('Ligue também o som do jogo.'); som.falar('ligada'); som.preparar(s.b.bolas); } else som.calar(); return pintar(s); }
  if ('marcar' in d) { const saiu = s.b.bolas.slice(0, s.vistas); for (const c of s.b.minhas) for (const v of c.n) if (saiu.includes(v)) s.marcas.add(c.id + ':' + v); som.tocar('carimbo'); guardarMarcas(); return pintar(s); }
  if ('bolas' in d) { som.tocar('toque'); return camada(html`<h2>Bolas que saíram</h2><div class="mesao claro">${mesao(new Set(s.b.bolas.slice(0, s.vistas)))}</div>`, 'folha', 'Bolas que saíram'); }
  if ('comecar' in d) return comecar(s.b);
  if ('bola' in d) { b.disabled = true; if (!await agir('g/bola', {bolas: s.b.bolas.length})) b.disabled = false; return; }
  if ('ritmo' in d) { const r = d.ritmo === '0' ? 0 : +$('select', s.el).value; if (await agir('g/bingo_ritmo', {ritmo: r}, b)) { recolher(s); som.tocar('mudou'); } return; }
  if ('chamar' in d) { const r = await fazer('g/bingo_chamar', {id: s.id, ...(d.chamar ? {usuario: +d.chamar} : {})}, b); if (r) { som.tocar('pedido'); recado(r.chamados ? `Abrindo o bingo para ${plural(r.chamados, 'pessoa', 'pessoas')}.` : 'Já está todo mundo na tela certa.'); } }
}
addEventListener('keydown', e => { if (e.key !== ' ' || !salao || !ger() || /INPUT|SELECT|BUTTON|TEXTAREA/.test(e.target.tagName)) return; const b = $('[data-bola]', salao.el); if (b && !b.disabled && !salao.el.inert) { e.preventDefault(); b.click(); } });
