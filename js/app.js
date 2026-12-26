import {$, html, api, icone, traco, cartela, cartelaTorneio, oPremio, participantes, vestir, vars, real, valor, plural, quando, parado, TEMAS} from './comum.js?v=98e6a48703';
import {remoto, chaveDe, usarLink, mostrarLink, confirmarLink, outroLink, usarEpoca, convite, aparelho, avisar, ouvir, calar} from './rede.js?v=98e6a48703';
import * as som from './som.js?v=98e6a48703'; import * as fx from './efeitos.js?v=98e6a48703'; import {mesa, Folha} from './raspar.js?v=98e6a48703'; import * as ger from './gerente.js?v=98e6a48703'; import * as bingo from './bingo.js?v=98e6a48703';

const app = $('#app'), camadas = $('#camadas'); let E = null, aba = 'banca', ligado = false, versao = '', saindo = false, ocupado = false, instalar = null;
const noApp = /RaspouApp/.test(navigator.userAgent), instalado = noApp || matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const android = /Android/.test(navigator.userAgent), ios = /iPhone|iPad/.test(navigator.userAgent);

export function estado() { return E; }

/* ---------- recados e camadas ---------- */
export function recado(t, ruim) { const d = document.createElement('div'); d.className = 'recado' + (ruim ? ' ruim' : ''); d.textContent = t; $('#recados').replaceChildren(d); if (ruim) som.tocar('erro'); clearTimeout(recado.t); recado.t = setTimeout(() => d.remove(), ruim ? 4800 : 2800); }
const pilha = []; let sentinela = false, recuando = false;
export function camada(corpo, tipo = 'folha', rotulo = '') {
  const antes = document.activeElement, el = document.createElement('div'); el.className = 'camada ' + tipo; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); if (rotulo) el.setAttribute('aria-label', rotulo);
  el.innerHTML = tipo === 'folha' ? html`<div class="veu" data-fechar></div><div class="painel"><div class="alto"><button class="redondo fechar" data-fechar aria-label="Fechar">✕</button></div>${corpo}</div>` : corpo;
  $('.painel', el)?.addEventListener('scroll', e => e.target.classList.toggle('rolou', e.target.scrollTop > 6), {passive: true}); // ao rolar, o texto passa por trás de uma faixa, não do ✕
  el.tabIndex = -1; camadas.append(el); vestir(el); app.inert = true; pilha.at(-1) && (pilha.at(-1).inert = true); pilha.push(el); if (!sentinela) { history.pushState(1, ''); sentinela = true; }
  el.fechar = () => { const i = pilha.indexOf(el); if (i < 0) return; pilha.splice(i, 1); el.inert = true; el.classList.add('saindo'); setTimeout(() => el.remove(), parado() ? 0 : 230); if (pilha.length) pilha.at(-1).inert = false; else { app.inert = false; if (sentinela && !recuando) { recuando = true; history.back(); } } el.aoFechar?.(); antes?.focus?.({preventScroll: true}); };
  if (tipo === 'folha') el.addEventListener('click', e => { if (e.target.closest('[data-fechar]')) { som.tocar('toque'); el.fechar(); } });
  el.focus({preventScroll: true}); return el;
}
window.voltar = () => { if (!pilha.length) return false; pilha.at(-1).fechar(); return true; }; // botão voltar do aplicativo
addEventListener('popstate', () => { sentinela = false;
  if (recuando) { recuando = false; if (pilha.length) { history.pushState(1, ''); sentinela = true; } return; } // fomos nós, ao fechar pelo botão
  if (window.voltar() && pilha.length) { history.pushState(1, ''); sentinela = true; } });
window.margens = (t, b) => { document.documentElement.style.setProperty('--topo', t + 'px'); document.documentElement.style.setProperty('--base', b + 'px'); };
try { if (window.App?.topo) window.margens(App.topo(), App.base()); } catch { /* fora do aplicativo */ }
addEventListener('keydown', e => { if (e.key === 'Escape') window.voltar(); });
export function perguntar(titulo, texto, sim, perigo) {
  return new Promise(ok => { const el = camada(html`<h2>${titulo}</h2><p>${texto}</p><div class="botoes"><button class="btn ${perigo ? 'perigo' : ''}" data-sim>${sim}</button><button class="btn claro" data-fechar>Voltar</button></div>`, 'folha', titulo); let r = false; $('[data-sim]', el).onclick = () => { r = true; som.tocar('toque'); el.fechar(); }; el.aoFechar = () => ok(r); });
}
/** Uma ação por vez, com o botão travado e o erro dito em português. */
export async function fazer(rota, dados, botao) {
  if (ocupado) return null; ocupado = true; if (botao) { botao.disabled = true; botao.classList.add('espera'); }
  try { return await api(rota, dados); }
  catch (e) { recado(e.message, true); if ((e.codigo === 401 || e.codigo === 409) && E?.papel) carregar(); return null; }
  finally { ocupado = false; if (botao) { botao.disabled = false; botao.classList.remove('espera'); } }
}

/* ---------- dados ---------- */
let buscando = null, denovo = false;
export function carregar() {
  if (buscando) { denovo = true; return buscando; }
  return buscando = (async () => { do { denovo = false; try { receber(await api('estado')); } catch (e) { if (e.link) { E = null; ligado = false; calar(); telaLink(e.message); } else if (!E) telaFora(e); } } while (denovo); buscando = null; })();
}
function receber(n) {
  if (versao && n.v !== versao && !pilha.length && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return location.reload(); // o jogo foi atualizado
  if (!n.papel) { if (n.link) confirmarLink(); else if (outroLink(true)) { denovo = true; return; } } // o convite do endereço venceu: tenta o guardado
  const a = E; E = n; versao ||= n.v; clearTimeout(foraT);
  if (!n.papel) {
    calar(); ligado = false; situacao(true); if (a?.papel === 'espera' && !saindo) recado('O gerente não autorizou este aparelho.', true); saindo = false;
    if (!a || a.papel || !$('.entrada')) { while (pilha.length) pilha.at(-1).fechar(); aba = 'banca'; n.link ? entrada() : telaLink(); } return;
  }
  if (n.papel !== 'espera') { n.bingos ||= []; n.ganhos ||= []; } // página nova com servidor de antes do bingo
  usarEpoca(n.zerado); if (n.papel === 'gerente' && n.link) usarLink(n.link, true);
  if (!ligado) { ligado = true; ouvir(() => carregar(), situacao); }
  if (n.papel === 'espera') { if (a?.papel !== 'espera') { while (pilha.length) pilha.at(-1).fechar(); telaEspera(); } return; }
  if (a?.papel === 'espera') { som.tocar('chegou'); recado('Aparelho autorizado. Bom jogo!'); }
  const outra = a?.papel === 'jogador' && n.papel === 'jogador' && a.eu.login !== n.eu.login; // trocaram de conta em outra aba
  if (outra) while (pilha.length) pilha.at(-1).fechar();
  const zerou = a?.papel === n.papel && a.zerado !== n.zerado; // o gerente começou do zero: nada do que estava aberto vale mais
  if (zerou) { while (pilha.length) pilha.at(-1).fechar(); if (n.papel === 'jogador') { aba = 'banca'; recado('O gerente começou tudo de novo.'); } }
  if (!outra && !zerou && a?.papel === 'jogador' && n.papel === 'jogador') {
    const eram = new Set(a.cartoes.map(c => c.id)), novos = n.cartoes.filter(c => c.estado === 'novo' && !eram.has(c.id));
    if (novos.length) chegaram(novos);
    const fichas = new Set(a.torneios.map(t => t.ficha)), t = n.torneios.find(x => x.ficha && !fichas.has(x.ficha)); if (t && n.chamada?.ficha !== t.ficha) rodadaNova(t);
    for (const p of n.pedidos) if (p.estado === 'recusado' && a.pedidos.find(q => q.id === p.id)?.estado === 'pendente') recado(`O gerente não liberou seu pedido de ${n.todos_jogos[p.jogo].nome}.`, true);
    novidadesBingo(a, n);
  }
  if (a?.papel === 'gerente' && n.papel === 'gerente') {
    const tinha = new Set(a.aparelhos.map(x => x.id)), ap = n.aparelhos.find(x => !x.autorizado && !tinha.has(x.id)); if (ap) { som.tocar('chamado'); recado(`${ap.nome} quer entrar. Autorize em Jogadores.`); }
    const eram = new Set(a.pendentes.map(p => p.id)), p = n.pendentes.find(q => !eram.has(q.id)); if (p) { som.tocar('chamado'); recado(`${p.nome} pediu ${p.tipo ? plural(p.qtd, 'cartela', 'cartelas') + ' do bingo' : plural(p.qtd, 'cartão', 'cartões')}.`); }
    novidadesBingo(a, n);
    const pronto = t => t.estado === 'aberto' && t.rodada > 0 && !t.faltam, t = n.torneios.find(x => pronto(x) && a.torneios.some(y => y.id === x.id && !pronto(y))); if (t) { som.tocar('chamado'); recado(`${t.nome}: todos rasparam a rodada ${t.rodada}.`); }
    const f = n.torneios.find(x => x.estado === 'fim' && a.torneios.some(y => y.id === x.id && y.estado === 'aberto')); if (f) { som.tocar('chegou'); recado(`${f.participantes[0].nome} ganhou o torneio ${f.nome}!`); }
    const g = new Set(a.a_entregar.map(c => c.id)), w = n.a_entregar.find(c => !g.has(c.id) && !a.entregues.some(x => x.id === c.id)); if (w) { som.tocar('chegou'); recado(`${w.nome} ganhou: ${w.premio_nome}!`); }
  }
  if (a?.papel !== n.papel || outra) { aba = n.papel === 'gerente' ? 'pedidos' : 'banca'; montar(); }
  // não apaga o que está sendo digitado, nem troca o botão debaixo do dedo
  else if (apertando) pendente = true;
  else if ($('#ajustes[data-sujo]')) contadores();
  else if (!(app.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.type !== 'checkbox')) desenhar(); else contadores();
  bingo.atualizar();
  if (n.papel === 'jogador') { informar(); if (n.chamada && n.chamada.n > atendida) atender(); }
}
/** Bingo para quem está fora do salão. Lá dentro, a animação da bola conta tudo na hora certa. */
function novidadesBingo(a, n) {
  const eu = n.papel === 'jogador';
  for (const b of n.bingos) {
    const v = a.bingos.find(x => x.id === b.id); if (!v || bingo.aberto() === b.id) continue;
    if (eu && b.minhas.length > v.minhas.length) bingo.chamar(b, `${plural(b.minhas.length - v.minhas.length, 'cartela liberada', 'cartelas liberadas')}!`, 'Ver minhas cartelas');
    if (eu && v.estado === 'venda' && b.estado !== 'venda' && n.chamada?.bingo !== b.id) b.minhas.length ? bingo.chamar(b, 'O bingo começou!', 'Jogar agora') : recado(`O bingo ${b.nome} começou.`);
    const saiu = b.premios.filter((p, i) => p.ganhadores.length && !v.premios[i]?.ganhadores.length); if (saiu.length) setTimeout(() => { // espera a bola aparecer para quem está assistindo
      const p = saiu.at(-1), meu = saiu.find(q => q.ganhadores.some(g => g.eu && g.venceu)); if (E?.papel !== n.papel || bingo.aberto() === b.id) return;
      if (meu) return bingo.chamar(E.bingos.find(x => x.id === b.id) || b, `Você bateu: ${bingo.PADRAO[meu.padrao].toLowerCase()}!`, 'Ver o bingo'); som.tocar('chegou'); recado(`${bingo.nomes(p.ganhadores.filter(g => g.venceu).map(g => g.nome))} bateu no ${b.nome}: ${bingo.PADRAO[p.padrao].toLowerCase()}!`);
    }, 2600);
  }
  if (eu) for (const v of a.bingos) if (v.estado !== 'fim' && (v.minhas.length || v.meus) && bingo.aberto() !== v.id && !n.bingos.some(b => b.id === v.id)) recado(`O bingo ${v.nome} foi cancelado.`, true);
}
let apertando = false, pendente = false;
addEventListener('pointerdown', () => { apertando = true; }, true);
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => setTimeout(() => { apertando = false; if (pendente) { pendente = false; if (E?.papel) receber(E); } }, 60), true);

/* ---------- sala de controle: o painel sabe em que tela este celular está e pode abrir o cartão ---------- */
let atendida = 0, atendendo = false, dito = '', ditoEm = 0; const estaAba = Math.random().toString(36).slice(2, 12);
/* Tela acesa enquanto a pessoa raspa, joga bingo ou está num torneio: apagada, o painel não alcança o celular. */
let acesa = null; async function manterAcesa() {
  const quer = !document.hidden && (bingo.aberto() || E?.papel === 'jogador' && (mesaAberta() || E.bingos.some(b => b.estado === 'jogo' && b.minhas.length) || E.torneios.some(t => t.estado === 'aberto' && t.eu.situacao !== 'saiu')));
  if (quer && !acesa && navigator.wakeLock) try { acesa = 1; acesa = await navigator.wakeLock.request('screen'); acesa.addEventListener('release', () => { acesa = null; }); } catch { acesa = null; }
  else if (!quer && acesa?.release) acesa.release();
}
setInterval(manterAcesa, 3000);
const mesaAberta = () => [...document.querySelectorAll('.camada:not(.saindo) .mesa')].at(-1);
function informar(saindo) {
  if (E?.papel !== 'jogador') return; const m = mesaAberta(), visivel = !saindo && !document.hidden;
  const d = JSON.stringify({aba: estaAba, visivel, tela: m ? 'mesa' : bingo.aberto() ? 'bingo' : aba, ficha: m?.dataset.ficha ? +m.dataset.ficha : null, bingo: !m && bingo.aberto() || null, casas: m ? m.querySelectorAll('.casa.vista').length : 0}), t = Date.now();
  if (d === dito && t - ditoEm < 6000) return; dito = d; ditoEm = t;
  avisar('onde', JSON.parse(d)).then(c => { if (c === 401) carregar(); else if (c !== 200) dito = ''; });
}
setInterval(informar, 1200); addEventListener('pagehide', () => informar(true));
async function atender() {
  if (atendendo) return; atendendo = true;
  try {
    for (let i = 0; i < 12; i++) {
      const c = E?.chamada; if (c?.bingo) {
        if (c.n <= atendida || !E.bingos.some(b => b.id === c.bingo)) return; if (bingo.aberto() === c.bingo && !mesaAberta()) { atendida = c.n; return; }
        if (!ocupado) { while (pilha.length) pilha.at(-1).fechar(); bingo.abrir(c.bingo); atendida = c.n; som.tocar('chegou'); return informar(); }
        await new Promise(r => setTimeout(r, 500)); continue;
      }
      const t = c && E.torneios.find(x => x.ficha === c.ficha); if (!t || c.n <= atendida) return;
      if (mesaAberta()?.dataset.ficha === String(c.ficha)) { atendida = c.n; return; }
      if (!ocupado) { while (pilha.length) pilha.at(-1).fechar(); jogarFicha(t.id); }
      await new Promise(r => setTimeout(r, 500));
    }
  } finally { atendendo = false; }
}
/** Faixa de conexão: só aparece se a queda durar, para não piscar à toa. */
let redeT = 0; function situacao(ok) { clearTimeout(redeT); if (ok) $('#rede').hidden = true; else redeT = setTimeout(() => { $('#rede').hidden = false; }, 1800); }
document.addEventListener('visibilitychange', () => { informar(); if (!document.hidden && E?.papel) carregar(); });

/* ---------- antes de entrar: sem servidor, sem link, esperando autorização ---------- */
/** Depois de 4 s, diz que ainda está procurando: parado, parece travado. */
function abrindo() { clearTimeout(abrindo.t); abrindo.t = setTimeout(() => { const p = $('.carregando p', app); if (p) p.textContent = 'Procurando o servidor…'; }, 4000); }
let foraT = 0;
const moldura = c => { app.className = 'entrada'; app.innerHTML = html`<div class="raios"></div><div class="marca"><h1>Raspou!</h1></div><div class="ficha-login">${c}</div>`; };
function telaFora(e) {
  clearTimeout(foraT); foraT = setTimeout(() => { if (!E) carregar(); }, 6000); if ($('.fora', app)) return;
  moldura(html`<h2 class="fora">Procurando o servidor</h2><p>${e.message} O jogo continua tentando sozinho.</p><button class="btn" data-ac="recarregar">Tentar agora</button>${remoto ? html`<button class="link" data-ac="outro_link">Recebi um link novo</button>` : ''}`);
}
function telaLink(aviso) {
  clearTimeout(foraT);
  moldura(html`<h2>Entre pelo convite</h2><p>${aviso || 'Abra o link que o gerente mandou, ou cole ele aqui.'}</p><form novalidate>${campo('link', 'Link do convite', attr('autocomplete="off" autocapitalize="none" spellcheck="false"'))}<p class="erro" role="alert"></p><button class="btn">Continuar</button></form>${remoto ? '' : html`<button class="link" data-ac="sou_gerente">Sou o gerente</button>`}`);
  $('form', app).onsubmit = e => { e.preventDefault(); const k = chaveDe(e.target.link.value); if (!k) { $('.erro', app).textContent = 'Esse não é o link do convite. Copie ele inteiro.'; return; } usarLink(k); E = null; app.className = ''; app.innerHTML = html`<div class="carregando"><i class="relogio"></i><p role="status">Abrindo a banca…</p></div>`; abrindo(); carregar(); };
}
function telaEspera() { moldura(html`<h2>Quase lá, ${E.eu.nome}</h2><i class="relogio"></i><p>O gerente precisa autorizar este aparelho. Assim que ele autorizar, o jogo abre sozinho aqui.</p><button class="link" data-ac="sair">Sair</button>`); }

/* ---------- entrada ---------- */
const campo = (n, r, x) => html`<label class="campo"><span>${r}</span><input name="${n}" ${x}></label>`;
const attr = s => Object.assign(html``, {s});
function entrada(novo = false) {
  app.className = 'entrada'; app.innerHTML = html`<div class="raios"></div><div class="marca"><h1>Raspou!</h1><canvas aria-hidden="true"></canvas></div>
    <form class="ficha-login" novalidate><h2>${novo ? 'Criar conta' : 'Entrar'}</h2>
    ${novo ? campo('nome', 'Seu nome', attr('autocomplete="name" maxlength="30" autocapitalize="words" enterkeyhint="next"')) : ''}
    ${campo('login', 'Usuário', attr(`autocomplete="username" maxlength="${novo ? 20 : 60}" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next"`))}
    ${campo('senha', novo ? 'Senha (6 ou mais caracteres)' : 'Senha', attr(`type="password" autocomplete="${novo ? 'new' : 'current'}-password" maxlength="100" enterkeyhint="go"`))}
    <p class="erro" role="alert"></p><button class="btn">${novo ? 'Criar e entrar' : 'Entrar'}</button>
    ${novo || E?.cadastro !== false ? html`<button type="button" class="link" data-ac="trocar">${novo ? 'Já tenho conta' : 'Criar minha conta'}</button>` : html`<p class="nota">Para criar uma conta, fale com o gerente.</p>`}</form>
    ${ios && !instalado ? html`<p class="nota">Instale antes de criar a conta.</p>` : ''}${instalado ? '' : html`<button class="link instalar" data-ac="instalar">${traco('baixar')} Instalar no celular</button>`}`;
  app.querySelector('[data-ac=trocar]')?.addEventListener('click', () => { som.tocar('toque'); entrada(!novo); });
  $('form', app).onsubmit = async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), b = $('.btn', e.target); $('.erro', app).textContent = ''; b.disabled = true; som.acordar();
    try { await api(novo ? 'cadastro' : 'entrar', {...d, ...await aparelho()}); document.activeElement?.blur(); som.tocar('chegou'); await carregar(); }
    catch (x) { $('.erro', app).textContent = x.message; som.tocar('erro'); b.disabled = false; }
  };
  const tela = $('canvas', app); document.fonts.load('60px Lilita').catch(() => 0).then(async () => { // o nome nasce coberto e é raspado
    if (!tela.isConnected) return; if (parado() || novo) return tela.remove();
    const L = tela.clientWidth, A = tela.clientHeight, f = new Folha(tela, ['#b9b3a6', '#fffdf5', '#cfc9ba', '#ffffff', '#a8a294'], [{x: 0, y: 0, l: L, a: A}], A * .2); await new Promise(r => setTimeout(r, 420));
    let a = [0, A * .2]; const N = 46; for (let i = 1; i <= N && tela.isConnected; i++) { await new Promise(requestAnimationFrame); const p = [L * i / N + (i % 2 ? 26 : -26), i % 2 ? A * .92 : A * .08]; f.riscar(a[0], a[1], p[0], p[1]); if (i % 3 === 0) { const b = tela.getBoundingClientRect(); fx.po(b.left + p[0], b.top + A * .7, 60, 0, f.tons, 3); } a = p; }
    tela.classList.add('sumiu'); setTimeout(() => tela.remove(), 400);
  });
}

/* ---------- moldura ---------- */
const ABAS = {jogador: [['banca', 'Banca', 'banca'], ['cartoes', 'Jogar', 'cartao'], ['premios', 'Prêmios', 'premio'], ['conta', 'Conta', 'conta']],
  gerente: [['pedidos', 'Pedidos', 'lista'], ['cartelas', 'Jogos', 'cartao'], ['entregas', 'Prêmios', 'premio'], ['jogadores', 'Jogadores', 'conta'], ['financeiro', 'Financeiro', 'dinheiro']]};
function montar() {
  app.className = 'dentro ' + E.papel; app.innerHTML = html`<header class="barra"><b class="logo">Raspou!</b><span class="quem">${E.papel === 'gerente' ? 'Gerenciador' : E.eu.nome}</span>${E.papel === 'gerente' ? html`<button class="redondo" data-ir="ajustes" aria-label="Ajustes">${traco('ajuste')}</button>` : ''}<button class="redondo" data-ac="som"></button></header><main id="tela"></main>
    <nav class="abas" aria-label="Seções">${ABAS[E.papel].map(([k, n, i]) => html`<button data-aba="${k}">${traco(i)}<span>${n}</span><em hidden></em></button>`)}</nav>`;
  botaoSom(); desenhar(true);
}
function botaoSom() { const b = $('[data-ac=som]', app); if (b) { b.innerHTML = traco(som.pref.som ? 'som' : 'mudo'); b.setAttribute('aria-label', som.pref.som ? 'Desligar o som' : 'Ligar o som'); } }
export function desenhar(entrou) {
  const tela = $('#tela'); if (!tela) return; const y = scrollY, T = E.papel === 'gerente' ? ger.telas : telas;
  tela.innerHTML = html`<div class="${entrou ? 'chega' : ''}">${T[aba](E)}</div>`; vestir(tela); scrollTo(0, entrou ? 0 : y); contadores();
}
function contadores() {
  const n = E.papel === 'gerente' ? {jogadores: E.aparelhos.filter(a => !a.autorizado).length, pedidos: E.pendentes.length, entregas: E.a_entregar.length + E.torneios.filter(t => t.estado === 'fim' && !t.entregue).length + E.ganhos.filter(g => !g.entregue).length, cartelas: E.torneios.filter(t => t.estado === 'aberto' && !t.faltam).length + E.bingos.filter(b => b.estado === 'jogo').length} : {cartoes: fechados().length + E.torneios.filter(t => t.ficha).length + E.bingos.filter(b => b.estado === 'jogo' && b.minhas.length).length, premios: E.cartoes.filter(c => c.premio && !c.entregue).length + ganhos().filter(t => !t.entregue).length + E.ganhos.filter(g => !g.entregue).length};
  for (const b of app.querySelectorAll('[data-aba]')) { const k = b.dataset.aba, em = $('em', b); b.setAttribute('aria-current', k === aba ? 'page' : 'false'); em.hidden = !n[k]; em.textContent = n[k] > 99 ? '99+' : n[k] || ''; }
}
export function ir(k) { aba = k; desenhar(true); }
const fechados = () => E.cartoes.filter(c => c.estado !== 'raspado');

const ganhos = () => E.torneios.filter(t => t.eu.situacao === 'venceu');

/* ---------- eliminação ---------- */
const dizer = t => ({raspar: 'Sua vez: raspe para continuar', passou: html`Você passou! Restam <b>${t.total - t.rodada}</b>`, espera: html`<b>${t.total}</b> pessoas, sai uma por rodada`, saiu: html`Você saiu em <b>${t.eu.lugar}º lugar</b>`, venceu: html`<b>Você ganhou!</b>`})[t.eu.situacao] || 'Você passou!';
const bilheteTorneio = t => html`<button class="oferta ${t.eu.situacao === 'saiu' ? 'esgotou' : ''}" data-ac="${t.ficha ? 'raspar_ficha' : 'ver_torneio'}" data-id="${t.id}">${cartelaTorneio(t, dizer(t))}</button>`;
const emCartaz = () => E.torneios.filter(t => t.estado === 'aberto' || t.ficha || Date.now() / 1000 - t.fim < 86400);
function verTorneio(id) {
  const t = E.torneios.find(x => x.id === id); if (!t) return;
  camada(html`${cartelaTorneio(t, dizer(t))}${t.entrada ? html`<p class="nota">Entrada de ${valor(t.entrada)} por pessoa, ${t.direto ? 'paga direto a quem ganhar' : 'paga ao gerente'}.</p>` : ''}<h3>Quem está jogando</h3>${participantes(t)}<p class="nota">A cada rodada todos raspam um cartão e um deles elimina. Quem achar três símbolos iguais passa. O último que ficar leva ${oPremio(t)}.</p>`, 'folha', t.nome);
}
function rodadaNova(t) {
  if (pilha.some(e => e.classList.contains('cheia'))) return recado(`${t.nome}: a rodada ${t.rodada} foi liberada!`);
  avisoChegada?.fechar(); som.tocar('chegou');
  const el = avisoChegada = camada(html`<div class="chegada"><h2>${t.restam === 2 ? 'Final liberada!' : `Rodada ${t.rodada} liberada!`}</h2>${cartelaTorneio(t, html`Restam <b>${t.restam}</b>, sai uma pessoa`)}<button class="btn" data-ja>Raspar agora</button></div>`, 'folha', 'Rodada liberada');
  $('[data-ja]', el).onclick = () => { el.fechar(); jogarFicha(t.id); };
}
async function jogarFicha(id) {
  const t = E.torneios.find(x => x.id === id); if (!t?.ficha) return carregar(); const r = await fazer('ficha_abrir', {id: t.ficha}); if (!r || r.cartao.estado === 'raspado') return carregar();
  const final = t.total - t.rodada === 1;
  const jogando = mesa({cartao: r.cartao, jogo: {...t, premios: []}, restam: () => 0, camada, aoTerminar: carregar, rota: 'ficha_raspada', numero: final ? 'Final' : `Rodada ${t.rodada}`, regra: final ? 'Três iguais e o prêmio é seu' : 'Três iguais e você passa',
    legenda: html`<span>${icone(t.icone, 26)}Três destes: ${final ? t.premio : 'próxima rodada'}</span>`,
    premiado: c => c.venceu ? {selo: 'Você é o último de pé!', titulo: t.premio, frase: t.direto ? `Cada participante paga ${valor(t.entrada)} para você. Acompanhe em Conta.` : 'Você ganhou o torneio. O gerente já foi avisado.', grande: true, sair: 'premios'} : {selo: `Rodada ${c.rodada}`, titulo: 'Você passou para a próxima rodada!', frase: `Agora restam ${c.restam} pessoas. Espere o gerente liberar a próxima.`, grande: false},
    perdeu: c => ({titulo: 'Você saiu', frase: `Este era o cartão que eliminava. Você ficou em ${c.lugar}º lugar.`})});
  mesaAberta().dataset.ficha = t.ficha; if (E.chamada?.ficha === t.ficha) atendida = E.chamada.n; informar(); const s = await jogando;
  await carregar(); ir(s === 'premios' ? 'premios' : 'banca');
}

/* ---------- telas do jogador ---------- */
const maior = j => j.premios.find(p => p.grande && p.restam > 0) || j.premios.find(p => p.restam > 0);
function esperas() {
  const ps = E.pedidos.filter(p => p.estado === 'pendente'); if (!ps.length) return '';
  return html`<section class="esperas"><h2>Esperando o gerente liberar</h2>${ps.map(p => html`<div class="linha"><i class="relogio"></i><div><b>${p.qtd}× ${E.todos_jogos[p.jogo].nome}</b><small>${real(p.valor)}</small></div><button class="btn mini claro" data-ac="cancelar" data-id="${p.id}">Cancelar</button></div>`)}${E.aviso ? html`<p class="nota">${E.aviso}</p>` : ''}</section>`;
}
const telas = {
  banca: () => html`${esperas()}${emCartaz().map(bilheteTorneio)}${E.bingos.map(bingo.bilhete)}${E.jogos.length ? E.jogos.map(j => { const p = maior(j), fim = j.livres <= 0; return html`<button class="oferta ${fim ? 'esgotou' : ''}" data-ac="ver" data-id="${j.id}">${cartela(j, html`<div class="rodape"><span class="preco">${real(j.preco)}</span><span>${fim ? 'Esgotou' : p ? html`Vale até <b>${p.nome}</b>` : 'Boa sorte'}</span></div>`)}</button>`; })
    : emCartaz().length + E.bingos.length ? '' : html`<div class="vazio">${icone('presente', 150)}<h2>A banca está vazia</h2><p>Quando o gerente puser uma cartela à venda, ela aparece aqui na hora.</p></div>`}`,
  cartoes: () => { const f = fechados(), g = {}; f.forEach(c => (g[c.jogo] ||= []).push(c)); const ts = E.torneios.filter(t => t.ficha), bs = bingo.meusBingos(E);
    return f.length || ts.length || bs.length ? html`<h1>${bs.length ? 'Toque para jogar' : 'Toque para raspar'}</h1>${ts.map(bilheteTorneio)}${bs}${Object.entries(g).map(([j, cs]) => { const J = E.todos_jogos[j]; return html`<button class="oferta pilha n${Math.min(cs.length, 3)}" data-ac="raspar" data-id="${cs[0].id}">${cartela(J, html`<div class="rodape"><span class="preco">${plural(cs.length, 'cartão', 'cartões')}</span><span>${cs[0].estado === 'aberto' ? 'Continuar raspando' : 'Raspar agora'}</span></div>`)}</button>`; })}`
      : html`${esperas()}<div class="vazio">${icone('moeda', 150)}<h2>Nada para jogar agora</h2><p>Peça na banca. Assim que o gerente liberar, seus cartões e cartelas caem aqui.</p><button class="btn" data-ir="banca">Ir para a banca</button></div>`; },
  premios: () => { const g = E.cartoes.filter(c => c.premio), a = g.filter(c => !c.entregue), e = g.filter(c => c.entregue), sem = E.sem_premio, tr = ganhos(), ba = E.ganhos.filter(x => !x.entregue), be = E.ganhos.filter(x => x.entregue);
    if (!g.length && !sem && !tr.length && !E.ganhos.length) return html`<div class="vazio">${icone('coroa', 150)}<h2>Seus prêmios ficam aqui</h2><p>Ache três símbolos iguais na raspadinha ou bata no bingo.</p></div>`;
    const l = c => html`<div class="linha premio ${c.entregue ? 'feito' : ''}">${icone(c.premio.icone, 56)}<div><b>${c.premio.nome}</b><small>${E.todos_jogos[c.jogo].nome}, cartão nº ${String(c.id).padStart(5, '0')}</small><small>${c.entregue ? 'Entregue ' + quando(c.entregue) : 'Ganho ' + quando(c.raspado)}</small></div></div>`;
    const lt = t => html`<div class="linha premio ${t.entregue ? 'feito' : ''}">${icone(t.icone, 56)}<div><b>${t.premio}</b><small>${t.nome}, 1º de ${t.total}</small><small>${t.entregue ? 'Entregue ' + quando(t.entregue) : 'Ganho ' + quando(t.fim)}</small></div></div>`, ta = tr.filter(t => !t.entregue), te = tr.filter(t => t.entregue);
    return html`${a.length + ta.length + ba.length ? html`<h1>Para receber</h1><p class="nota">Mostre esta tela ao gerente para retirar.</p>${ba.map(x => bingo.linhaGanho(x))}${ta.map(lt)}${a.map(l)}` : html`<h1>Prêmios</h1>`}${e.length + te.length + be.length ? html`<h2>Já recebidos</h2>${be.map(x => bingo.linhaGanho(x))}${te.map(lt)}${e.map(l)}` : ''}${sem ? html`<p class="nota">${plural(sem, 'cartão raspado sem prêmio', 'cartões raspados sem prêmio')}.</p>` : ''}`; },
  conta: () => html`<h1>${E.eu.nome}</h1><p class="nota">Usuário: ${E.eu.login}</p>
    ${E.contas.length ? html`<h2>Suas contas</h2>${E.contas.map(c => { const devo = c.de === E.eu.id, ger = !(devo ? c.para : c.de); return html`<div class="linha fina"><div><b>${devo ? c.pago ? 'Você pagou' : 'Você deve' : c.pago ? 'Você recebeu' : 'Você recebe'} ${ger ? devo ? 'ao gerente' : 'do gerente' : `${devo ? 'para' : 'de'} ${devo ? c.para_nome : c.de_nome}`}</b><small>${c.motivo}</small></div><span class="selo ${c.pago ? 'liberado' : devo ? 'recusado' : 'pendente'}">${valor(c.valor)}</span></div>`; })}<h2>Este celular</h2>` : ''}${sons()}${instalado ? '' : html`<button class="linha acao" data-ac="instalar">${traco('baixar')}<div><b>Instalar no celular</b><small>Abre em tela cheia, com ícone próprio</small></div></button>`}
    <button class="linha acao" data-ac="senha">${traco('ajuste')}<div><b>Trocar senha</b></div></button><button class="linha acao" data-ac="sair">${traco('sair')}<div><b>Sair da conta</b></div></button>
    ${E.pedidos.length ? html`<h2>Seus pedidos</h2>${E.pedidos.map(p => html`<div class="linha fina"><div><b>${p.qtd}× ${E.todos_jogos[p.jogo].nome}</b><small>${quando(p.criado)}</small></div><span class="selo ${p.estado}">${p.presente ? 'Presente' : {pendente: 'Esperando', liberado: 'Liberado', recusado: 'Não liberado', cancelado: 'Cancelado'}[p.estado]}</span></div>`)}` : ''}`
};
export const sons = () => html`<label class="linha acao">${traco('som')}<div><b>Sons e vibração</b></div><input type="checkbox" role="switch" data-som="som" ${som.pref.som ? attr('checked') : ''}></label>
  <label class="linha acao">${traco('estrela')}<div><b>Música de fundo</b></div><input type="checkbox" role="switch" data-som="musica" ${som.pref.musica ? attr('checked') : ''}></label>`;

function comprar(id) {
  const j = E.jogos.find(x => x.id === id); if (!j) return; const resta = j.por_pessoa ? Math.max(0, j.por_pessoa - j.meus) : Infinity, max = Math.min(j.limite, j.livres, resta); let q = 1;
  const el = camada(html`${cartela(j)}<div class="premiacao"><h3>Prêmios nesta cartela</h3>${j.premios.map(p => html`<div class="${p.restam ? '' : 'acabou'}">${icone(p.icone, 40)}<b>${p.nome}</b><span>${p.restam ? p.bolo ? html`${valor(j.recolhido)}<small>até agora</small>` : html`${p.restam} de ${p.qtd}` : 'já saiu'}</span></div>`)}
    <p class="nota">${j.total.toLocaleString('pt-BR')} cartões no lote, ${j.raspados.toLocaleString('pt-BR')} já raspados. Os números acima são os prêmios que ainda não apareceram.</p></div>
    ${max > 0 ? html`<div class="compra"><div class="conta-qtd"><button class="redondo" data-m="-1" aria-label="Menos um">${traco('menos')}</button><output aria-live="polite">1</output><button class="redondo" data-m="1" aria-label="Mais um">${traco('mais')}</button></div><button class="btn" data-pedir></button></div>${E.aviso ? html`<p class="nota">${E.aviso}</p>` : ''}${j.por_pessoa ? html`<p class="nota">Limite de ${plural(j.por_pessoa, 'cartão', 'cartões')} por pessoa${j.meus ? `, você já pediu ${j.meus}` : ''}.</p>` : ''}<p class="nota">O gerente libera os cartões e anota o pagamento.</p>` : html`<p class="nota forte">${j.livres > 0 ? `Você já pegou o limite de ${j.por_pessoa} por pessoa.` : 'Esta cartela esgotou.'}</p>`}`, 'folha', j.nome);
  if (max <= 0) return;
  const pinta = () => { $('output', el).textContent = q; $('[data-pedir]', el).textContent = `Pedir por ${real(j.preco * q)}`; if (!j.preco) $('[data-pedir]', el).textContent = 'Pedir grátis'; $('[data-m="-1"]', el).disabled = q <= 1; $('[data-m="1"]', el).disabled = q >= max; }; pinta();
  el.addEventListener('click', async e => {
    const m = e.target.closest('[data-m]'); if (m) { q = Math.max(1, Math.min(max, q + +m.dataset.m)); som.tocar('mudou'); return pinta(); }
    const b = e.target.closest('[data-pedir]'); if (!b) return;
    if (await fazer('pedir', {jogo: id, qtd: q, preco: j.preco}, b)) { som.tocar('pedido'); el.fechar(); recado('Pedido enviado ao gerente.'); await carregar(); return ir('banca'); }
    await carregar(); const n = E?.jogos?.find(x => x.id === id); if (el.isConnected && n && n.preco !== j.preco) { el.fechar(); comprar(id); } // mostra o preço novo
  });
}
let avisoChegada = null;
function chegaram(novos) {
  if (pilha.some(e => e.classList.contains('cheia'))) return recado(`Mais ${plural(novos.length, 'cartão liberado', 'cartões liberados')}!`);
  avisoChegada?.fechar(); som.tocar('chegou'); const J = E.todos_jogos[novos[0].jogo];
  const el = avisoChegada = camada(html`<div class="chegada"><h2>${plural(novos.length, 'cartão liberado', 'cartões liberados')}!</h2>${cartela(J)}<button class="btn" data-ja>Raspar agora</button></div>`, 'folha', 'Cartões liberados');
  fx.confete([TEMAS[J.tema].brilho, TEMAS[J.tema].a, '#fff'], 50); $('[data-ja]', el).onclick = () => { el.fechar(); const c = novos.find(x => fechados().some(y => y.id === x.id)) || fechados()[0]; c ? jogar(c.id) : ir('premios'); };
}
async function jogar(id) {
  for (;;) {
    const r = await fazer('abrir', {id}); if (!r) return carregar(); const c = r.cartao, J = E.todos_jogos[c.jogo];
    if (c.estado === 'raspado') return carregar();
    const outros = fechados().filter(x => x.id !== id), prox = outros.find(x => x.jogo === c.jogo) || outros[0]; let acabou = false;
    const s = await mesa({cartao: c, jogo: J, restam: () => fechados().filter(x => x.id !== id).length, camada, aoTerminar: () => { acabou = true; carregar(); }});
    await carregar(); if (!acabou) return;
    if (s === 'proximo') { const p = fechados().find(x => x.id === prox?.id) || fechados()[0]; if (p) { id = p.id; continue; } }
    return ir(s === 'premios' ? 'premios' : 'cartoes');
  }
}
export function trocarSenha(rota, minimo) {
  const el = camada(html`<h2>Trocar senha</h2><form novalidate>${campo('atual', 'Senha atual', attr('type="password" autocomplete="current-password" maxlength="100"'))}${campo('nova', `Senha nova (${minimo} ou mais caracteres)`, attr('type="password" autocomplete="new-password" maxlength="100"'))}<button class="btn">Salvar senha</button></form>`, 'folha', 'Trocar senha');
  $('form', el).onsubmit = async e => { e.preventDefault(); if (await fazer(rota, Object.fromEntries(new FormData(e.target)), $('.btn', el))) { el.fechar(); recado('Senha trocada.'); } };
}
async function pedirInstalacao() {
  if (instalar) { const i = instalar; instalar = null; i.prompt(); return; }
  if (remoto && android) return camada(html`<h2>Instalar no Android</h2><ol class="passos"><li>Abra o link do convite no <b>Chrome</b>.</li><li>Toque nos <b>três pontinhos</b>, no alto.</li><li>Escolha <b>Adicionar à tela inicial</b> e depois <b>Instalar</b>.</li></ol>`, 'folha', 'Instalar');
  camada(remoto && ios ? html`<h2>Instalar no iPhone</h2><ol class="passos"><li>Abra esta página no <b>Safari</b>.</li><li>Toque no botão <b>Compartilhar</b>.</li><li>Escolha <b>Adicionar à Tela de Início</b>.</li></ol><p class="nota">Crie a conta já pelo ícone: no iPhone, o aplicativo conta como outro aparelho.</p>` : html`<h2>Instalar no celular</h2>${E?.papel === 'gerente' ? html`<p>Abra este link no celular:</p><p class="endereco">${convite(E.link)}</p>` : html`<p>Abra no celular o link do convite que o gerente mandou.</p>`}`, 'folha', 'Instalar');
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; });

/* ---------- toques ---------- */
const acoes = {
  recarregar: () => carregar(), outro_link: () => telaLink(), sou_gerente: () => entrada(), som: () => { som.mudar('som', !som.pref.som); botaoSom(); som.tocar('toque'); if (aba === 'conta' || aba === 'ajustes') desenhar(); }, instalar: pedirInstalacao,
  ver: b => comprar(+b.dataset.id), ver_bingo: b => bingo.comprar(+b.dataset.id), abrir_bingo: b => bingo.abrir(+b.dataset.id), raspar: b => jogar(+b.dataset.id), raspar_ficha: b => jogarFicha(+b.dataset.id), ver_torneio: b => verTorneio(+b.dataset.id), senha: () => trocarSenha('senha', 6),
  cancelar: async b => { if (await perguntar('Cancelar o pedido?', 'O gerente deixa de ver este pedido.', 'Cancelar pedido', true) && await fazer('cancelar', {id: +b.dataset.id})) carregar(); },
  sair: async () => { if (await perguntar('Sair da conta?', E.papel === 'gerente' ? 'Você vai precisar da senha para voltar.' : 'Seus cartões e prêmios continuam guardados.', 'Sair')) { saindo = true; if (await fazer('sair', {})) carregar(); else saindo = false; } }
};
app.addEventListener('click', e => {
  const b = e.target.closest('[data-aba],[data-ir],[data-ac]'); if (!b) return; som.acordar();
  if (b.dataset.aba || b.dataset.ir) { som.tocar('toque'); return ir(b.dataset.aba || b.dataset.ir); }
  if (b.dataset.ac !== 'som') som.tocar('toque'); (E?.papel === 'gerente' && ger.acoes[b.dataset.ac] || acoes[b.dataset.ac])?.(b, E);
});
app.addEventListener('input', e => { const f = e.target.closest('#ajustes'); if (f) f.dataset.sujo = 1; });
app.addEventListener('change', e => { if (e.target.name === 'conduzir') return ger.acoes.conduzir(e.target); const k = e.target.dataset.som; if (k) { som.mudar(k, e.target.checked); botaoSom(); som.tocar('mudou'); } });
document.addEventListener('pointerdown', () => { if (E?.papel) som.acordar(); }, {passive: true});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => 0);
if (ios) $('link[rel=manifest]')?.remove(); // sem ele, o ícone do iPhone guarda o endereço inteiro, com a chave do convite
mostrarLink(); abrindo();
carregar();
