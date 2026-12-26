export const ICONES = {diamante: 'Diamante', coroa: 'Coroa', sete: 'Sete', moeda: 'Moeda', estrela: 'Estrela', trevo: 'Trevo', presente: 'Presente', sino: 'Sino', coracao: 'Coração', ferradura: 'Ferradura', raio: 'Raio', cereja: 'Cereja'};

const svg = (w, h, c) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${c}</svg>`)}")`;
/** Trama de segurança, como a impressa em cédulas e bilhetes. */
function roseta(cor) {
  let d = '';
  for (let v = 0; v < 7; v++) {
    for (let i = 0; i <= 240; i++) {
      const a = i / 240 * Math.PI * 2, r = 96 + 38 * Math.sin(a * 9 + v * .45) + 14 * Math.cos(a * 18 - v * .3);
      d += (i ? 'L' : 'M') + (150 + r * Math.cos(a)).toFixed(1) + ' ' + (150 + r * Math.sin(a)).toFixed(1);
    }
  }
  return svg(300, 300, `<path d='${d}' fill='none' stroke='${cor}' stroke-width='.8'/>`);
}
const flocos = c => `<g stroke='${c}' stroke-width='2.4' stroke-linecap='round'><path d='M22 8v28M10 15l24 14M34 15L10 29'/><path d='M70 48v20M61 53l18 10M79 53l-18 10'/></g><circle cx='66' cy='16' r='3' fill='${c}'/><circle cx='24' cy='62' r='3' fill='${c}'/>`;
export const TEMAS = {
  ouro: {nome: 'Ouro', a: '#d3122b', b: '#8d0719', brilho: '#ffcf3d', fundo: '#3d0309', folha: ['#c98a1b', '#ffe493', '#e3a92f', '#fff4c4', '#b87913'],
    arte: svg(56, 28, "<g fill='none' stroke='#ffcf3d' stroke-opacity='.34' stroke-width='1.6'><circle cx='28' cy='28' r='26'/><circle cx='28' cy='28' r='18'/><circle cx='28' cy='28' r='10'/><circle cx='0' cy='14' r='26'/><circle cx='56' cy='14' r='26'/></g>")},
  praia: {nome: 'Praia', a: '#007a8f', b: '#004a66', brilho: '#ffe08a', fundo: '#00303f', folha: ['#8fb7bf', '#f1fcff', '#a9ccd3', '#ffffff', '#7ba5ae'],
    arte: svg(80, 26, "<g fill='none' stroke='#fff' stroke-opacity='.26' stroke-width='3' stroke-linecap='round'><path d='M0 8q10-10 20 0t20 0 20 0 20 0'/><path d='M-10 21q10-10 20 0t20 0 20 0 20 0 20 0'/></g>")},
  neon: {nome: 'Neon', a: '#2a1a8f', b: '#120b45', brilho: '#ff5fb0', fundo: '#0a0628', folha: ['#7d86a8', '#eef0ff', '#98a1c6', '#ffffff', '#6d769a'],
    arte: svg(72, 72, "<g fill='none' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'><path d='M8 20l8-9 8 9 8-9 8 9' stroke='#ff5fb0' stroke-opacity='.65'/><path d='M50 40l11 18H39z' stroke='#3fe0ff' stroke-opacity='.55'/><circle cx='15' cy='53' r='6' stroke='#ffe14d' stroke-opacity='.55'/></g>")},
  natal: {nome: 'Natal', a: '#0c7043', b: '#054228', brilho: '#ffd968', fundo: '#02251a', folha: ['#a9b0b6', '#ffffff', '#c4cad0', '#ffffff', '#939ba2'],
    arte: svg(88, 80, flocos('rgba(255,255,255,.24)'))},
  festa: {nome: 'Festa', a: '#1d57cf', b: '#0f2f86', brilho: '#ffd21f', fundo: '#081a4d', folha: ['#b9a7d8', '#fff0fb', '#a8d4e6', '#fffbe0', '#e3b1cf'],
    arte: svg(96, 60, "<path d='M0 5h96' stroke='#fff' stroke-opacity='.5' stroke-width='1.5'/><g fill-opacity='.42'><path d='M4 5h18v24l-9-8-9 8z' fill='#ffd21f'/><path d='M28 5h18v24l-9-8-9 8z' fill='#ff4f5e'/><path d='M52 5h18v24l-9-8-9 8z' fill='#4fd18b'/><path d='M76 5h18v24l-9-8-9 8z' fill='#ff8f2e'/></g>")},
  selva: {nome: 'Selva', a: '#c94a00', b: '#7d2500', brilho: '#ffe27a', fundo: '#351000', folha: ['#a87a4d', '#ffe9cf', '#c79a6c', '#fff6e8', '#96693d'],
    arte: svg(80, 80, "<g fill='#ffd9a0' fill-opacity='.22'><path d='M8 40C10 18 26 8 44 6 42 26 30 40 8 40z'/><path d='M44 76c0-18 12-30 32-34 0 20-12 34-32 34z'/></g><g stroke='#7d2500' stroke-opacity='.5' stroke-width='1.6'><path d='M8 40L38 12M44 76l28-30'/></g>")}
};
for (const t of Object.values(TEMAS)) t.roseta = roseta(t.brilho);

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
class Cru { constructor(s) { this.s = s; } toString() { return this.s; } }
/** Modelo de HTML em que todo valor é escapado, menos pedaços feitos por este mesmo modelo. */
export const html = (p, ...v) => new Cru(p.reduce((s, x, i) => {
  const y = v[i - 1];
  return s + (Array.isArray(y) ? y.map(z => z instanceof Cru ? z.s : esc(z)).join('') : y instanceof Cru ? y.s : y === false || y == null ? '' : esc(y)) + x;
}));
export const $ = (s, r = document) => r.querySelector(s);
export const real = c => c ? (c / 100).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'}) : 'Grátis';
export const valor = c => (c / 100).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'});
/** Texto do campo de dinheiro em centavos; null quando não é um valor. */
export const centavos = v => { const p = v.trim().replace(/^R\$\s*/, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); return /^\d{1,5}(\.\d{1,2})?$/.test(p) ? Math.round(p * 100) : null; };
export const plural = (n, um, varios) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;
export const quando = t => { const d = new Date(t * 1000), hoje = new Date().toDateString() === d.toDateString(); return (hoje ? 'hoje' : d.toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit'})) + ', ' + d.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'}); };
export const icone = (n, tam = 48) => html`<img src="img/${n}.webp" width="${tam}" height="${tam}" alt="" draggable="false">`;
/** Preferência guardada neste aparelho; sem valor, só lê. */
export const lembrar = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* sem armazenamento */ } return null; };
export const parado = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Desenhos de interface, traço único. */
const T = {banca: 'M4 10h16M5 10V20h14V10M4 10l2-6h12l2 6M9 20v-6h6v6', cartao: 'M3 7h18v3a2 2 0 000 4v3H3v-3a2 2 0 000-4zM14 7v10', premio: 'M7 4h10v5a5 5 0 01-10 0zM7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 14v4M8 20h8', conta: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6', som: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11', mudo: 'M4 9v6h4l5 4V5L8 9zM16 9l5 6M21 9l-5 6', x: 'M6 6l12 12M18 6L6 18', mais: 'M12 5v14M5 12h14', menos: 'M5 12h14', lixo: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', sair: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9', dinheiro: 'M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6zM6.500 9v.01M17.500 15v.01', ajuste: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM9 19.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z', lista: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', ok: 'M5 12.500l4.500 4.500L19 7.500', voz: 'M4 10v4h3l8 4V6l-8 4zM7 14l1 5h3M18.500 9a4 4 0 010 6', semvoz: 'M4 10v4h3l8 4V6l-8 4zM7 14l1 5h3M18 10l4 4M22 10l-4 4', baixar: 'M12 4v11M7 10.500l5 5 5-5M5 20h14', estrela: 'M12 4l2.500 5 5.500.8-4 3.900.9 5.500-4.900-2.600-4.900 2.600.9-5.500-4-3.900 5.500-.8z'};
export const traco = n => new Cru(`<svg class="tr" viewBox="0 0 24 24" aria-hidden="true"><path d="${T[n]}"/></svg>`);

export const vars = t => { const m = TEMAS[t] || TEMAS.ouro; return new Cru(`--a:${m.a};--b:${m.b};--brilho:${m.brilho};--fundo:${m.fundo}`); };
export function vestir(raiz) {  // a arte vai por JS: url() com aspas não cabe bem em atributo
  for (const e of raiz.querySelectorAll('[data-tema]')) { const m = TEMAS[e.dataset.tema] || TEMAS.ouro; e.style.setProperty('--arte', m.arte); e.style.setProperty('--roseta', m.roseta); }
}
/** A cartela de papel, usada na banca, nas pilhas e no painel. */
export function cartela(j, rodape = '') {
  const ps = [...j.premios].sort((a, b) => b.grande - a.grande).slice(0, 3), n = j.nome || 'Sua cartela';
  return html`<div class="cartela" data-tema="${j.tema}" style="${vars(j.tema)}"><div class="papel">
    <div class="figuras f${ps.length}">${ps.map(p => icone(p.icone, 120))}</div>
    <div class="dizeres"><strong style="--letras:${Math.max(...n.split(' ').map(x => x.length), Math.ceil(n.length / 2.4), 5)}">${n}</strong>${j.frase ? html`<span>${j.frase}</span>` : ''}</div>
    ${rodape}</div></div>`;
}

/** O prêmio no meio de uma frase: "vale o total de R$ 30,00", "leva Jogo de copos". */
export const oPremio = t => t.premio_total ? t.premio.replace(/^Total/, 'o total') : t.premio;
/** Cartela de um torneio de eliminação e a lista de quem está dentro ou saiu. */
export const cartelaTorneio = (t, dizer) => cartela({nome: t.nome, tema: t.tema, frase: t.premio_total ? `Vale ${oPremio(t)}` : `Vale: ${t.premio}`, premios: [{icone: t.icone, grande: 1}]}, html`<div class="rodape"><span class="preco">${t.rodada ? `Rodada ${t.rodada}` : 'Em breve'}</span><span>${dizer}</span></div>`);
const SITUACAO = {venceu: 'Ganhou', raspar: 'Falta raspar', passou: 'Passou', espera: 'Dentro', saiu: 'Saiu'};
export const participantes = t => html`<div class="gente">${t.participantes.map(p => html`<span class="${p.situacao}"><b>${p.nome}</b><small>${SITUACAO[p.situacao]}${p.situacao === 'saiu' ? `, ${p.lugar}º lugar` : ''}</small></span>`)}</div>`;

export {api} from './rede.js?v=7d743d92e4';
