import {$, html, icone, traco, cartela, vestir, vars, real, valor, centavos, plural, lembrar, TEMAS} from './comum.js?v=98e6a48703';
import * as som from './som.js?v=98e6a48703'; import {camada, perguntar, fazer, carregar, recado, estado} from './app.js?v=98e6a48703'; import {PADRAO, vale, abrir} from './bingo.js?v=98e6a48703';
/** Painel do gerente: criar, editar, começar e cancelar o bingo. O sorteio em si acontece no salão (bingo.js). */
const attr = s => Object.assign(html``, {s}), ICONE = {cantos: 'estrela', linha: 'sino', cheia: 'coroa'}, DIZ = {cantos: 'Os quatro cantos da cartela', linha: 'Deitada, em pé ou na diagonal', cheia: 'Termina o bingo'};
const amostra = b => html`<i class="amostra" data-tema="${b.tema}" style="${vars(b.tema)}">${icone('bingo', 38)}</i>`;
const quem = p => p.ganhadores.filter(g => g.venceu).map(g => g.nome).join(', ');

export const lote = b => {
  const venda = b.estado === 'venda', fim = b.estado === 'fim';
  return html`<article class="lote bingo ${fim ? 'parado' : ''}"><div class="linha lisa">${amostra(b)}<div><b>${b.nome}</b><small>${real(b.preco)} por cartela${b.por_pessoa ? `, até ${b.por_pessoa} por pessoa` : ''}</small></div><span class="selo ${fim ? '' : 'liberado'}">${venda ? 'À venda' : fim ? 'Terminou' : b.ritmo ? 'Sorteando' : 'Em jogo'}</span></div>
    <div class="numeros"><span><b>${b.vendidas}</b>${b.vendidas === 1 ? 'cartela' : 'cartelas'}</span><span><b>${b.pessoas}</b>${b.pessoas === 1 ? 'pessoa' : 'pessoas'}</span><span><b>${venda ? b.reservadas : b.bolas.length}</b>${venda ? 'por liberar' : b.bolas.length === 1 ? 'bola' : 'bolas'}</span><span><b>${valor(b.recolhido).replace(/,00$/, '')}</b>recolhido</span></div>
    <div class="restos">${b.premios.map(p => html`<span>${icone(p.icone, 24)}${PADRAO[p.padrao]}: <b class="solto">${p.ganhadores.length ? quem(p) : vale(b, p)}</b></span>`)}</div>
    ${fim ? html`<button class="btn mini claro" data-ac="abrir_bingo" data-id="${b.id}">Ver o resultado</button>` : html`<button class="btn verde" data-ac="abrir_bingo" data-id="${b.id}">${venda ? 'Abrir a sala do bingo' : 'Voltar ao sorteio'}</button>`}
    ${venda ? html`<div class="dupla"><button class="btn mini claro" data-ac="editar_bingo" data-id="${b.id}">Editar</button><button class="btn mini claro" data-ac="cancelar_bingo" data-id="${b.id}">Cancelar</button></div>` : !fim && !b.premios.some(p => p.ganhadores.length) ? html`<button class="link perigo" data-ac="cancelar_bingo" data-id="${b.id}">Cancelar bingo</button>` : ''}</article>`;
};
export const lista = E => html`<div class="titulo"><h1>Bingo</h1><button class="btn mini" data-ac="novo_bingo">${traco('mais')} Novo</button></div>${E.bingos.length ? E.bingos.map(lote)
  : html`<div class="vazio">${icone('bingo', 150)}<h2>Nenhum bingo criado</h2><p>As pessoas pedem as cartelas, você libera e sorteia por aqui. O sistema avisa todo mundo quando alguém bater.</p><button class="btn" data-ac="novo_bingo">Criar bingo</button></div>`}`;

export function editor(E, b) {
  const novo = !b, preso = !!b?.pedidos, em = k => b?.premios.find(p => p.padrao === k), num = v => /^\d{1,3}$/.test(v.trim()) ? +v.trim() : null;
  const ps = Object.fromEntries(Object.keys(PADRAO).map(k => { const p = em(k); return [k, {sim: k === 'cheia' || !!p, total: p ? p.parte > 0 : k === 'cheia', parte: p?.parte || (k === 'cheia' ? 100 : 20), nome: p?.nome || ''}]; })); let mexeu = !novo;
  const d = b || {nome: '', frase: '', tema: Object.keys(TEMAS).find(t => !E.bingos.some(x => x.tema === t)) || 'festa', preco: 500, por_pessoa: 0};
  const el = camada(html`<form class="editor" novalidate><header><button type="button" class="redondo" data-fechar aria-label="Fechar sem salvar">✕</button><h2>${novo ? 'Novo bingo' : 'Editar bingo'}</h2></header><div class="corpo">
    <div class="previa"></div>
    <label class="campo"><span>Nome</span><input name="nome" maxlength="24" value="${d.nome}" autocomplete="off" placeholder="Ex.: Bingo de domingo"></label>
    <label class="campo"><span>Frase (opcional)</span><input name="frase" maxlength="48" value="${d.frase}" autocomplete="off"></label>
    <fieldset class="temas"><legend>Tema</legend>${Object.entries(TEMAS).map(([k, t]) => html`<label data-tema="${k}" style="${vars(k)}"><input type="radio" name="tema" value="${k}" ${k === d.tema ? attr('checked') : ''}><span>${t.nome}</span></label>`)}</fieldset>
    <div class="trio par"><label class="campo"><span>Preço da cartela (R$)</span><input name="preco" inputmode="decimal" value="${(d.preco / 100).toFixed(2).replace('.', ',')}" autocomplete="off"></label><label class="campo"><span>Limite por pessoa</span><input name="por_pessoa" inputmode="numeric" value="${d.por_pessoa || ''}" placeholder="Livre" autocomplete="off"></label></div>
    <h3>Prêmios</h3>${preso ? html`<p class="nota">Já há pedidos deste bingo: dos prêmios, só dá para mudar o nome dos presentes.</p>` : ''}<div class="premios"></div><p class="resumo" role="status"></p></div>
    <footer><button class="btn verde">${novo ? 'Criar e pôr à venda' : 'Salvar bingo'}</button></footer></form>`, 'cheia', novo ? 'Novo bingo' : 'Editar bingo');
  const f = $('form', el); vestir(el);
  const premios = () => { $('.premios', el).innerHTML = html`${Object.keys(PADRAO).map(k => { const p = ps[k]; return html`<div class="premio-bingo ${p.sim ? '' : 'fora'}"><div class="linha lisa">${icone(ICONE[k], 40)}<div><b>${PADRAO[k]}</b><small>${DIZ[k]}</small></div>${k === 'cheia' ? '' : html`<input type="checkbox" role="switch" name="s_${k}" aria-label="Ter prêmio de ${PADRAO[k].toLowerCase()}" ${p.sim ? attr('checked') : ''} ${preso ? attr('disabled') : ''}>`}</div>
    ${p.sim ? html`<div class="troca opcoes"><label><input type="radio" name="t_${k}" value="" ${p.total ? '' : attr('checked')} ${preso ? attr('disabled') : ''}><span>Um presente</span></label><label><input type="radio" name="t_${k}" value="1" ${p.total ? attr('checked') : ''} ${preso ? attr('disabled') : ''}><span>Parte do total</span></label></div>
      ${p.total ? html`<label class="parte"><input name="v_${k}" inputmode="numeric" value="${p.parte ?? ''}" maxlength="3" autocomplete="off" ${preso ? attr('readonly') : ''}><span>% do total recolhido</span></label>` : html`<label><span class="sr">Prêmio de ${PADRAO[k].toLowerCase()}</span><input name="v_${k}" maxlength="40" value="${p.nome}" placeholder="Ex.: ${k === 'cheia' ? 'Cesta de café' : 'Caixa de bombom'}" autocomplete="off"></label>`}` : ''}</div>`; })}`.s; };
  const usados = () => Object.entries(ps).filter(([, p]) => p.sim);
  const acertar = () => { if (!mexeu && ps.cheia.total) ps.cheia.parte = Math.max(0, 100 - usados().reduce((t, [k, p]) => t + (k !== 'cheia' && p.total ? p.parte || 0 : 0), 0)); };
  const pintar = () => { const c = centavos(f.preco.value) || 0, t = usados().filter(([, p]) => p.total), soma = t.reduce((a, [, p]) => a + (p.parte || 0), 0), r = $('.resumo', el), ruim = soma > 100 || t.length && !c, cem = 20 * c;
    $('.previa', el).innerHTML = cartela({nome: f.nome.value || 'Seu bingo', tema: f.tema.value, frase: f.frase.value || (usados().length > 1 ? `Bingo: ${usados().length} prêmios` : 'Bingo: cartela cheia'), premios: [{icone: 'bingo', grande: 1}, ...usados().slice(-2).reverse().map(([k]) => ({icone: ICONE[k], grande: 0}))]}, html`<div class="rodape"><span class="preco">${real(c)}</span><span>Vale <b>${ps.cheia.total ? `${ps.cheia.parte ?? '?'}% do total` : ps.cheia.nome || 'cartela cheia'}</b></span></div>`).s; vestir($('.previa', el));
    r.classList.toggle('ruim', !!ruim); r.textContent = soma > 100 ? `As partes somam ${soma}%. O máximo é 100%.` : t.length && !c ? 'Para o prêmio sair do total recolhido, a cartela precisa ter preço.' : t.length ? `Exemplo com 20 cartelas vendidas, ${valor(cem)}: ${t.map(([k, p]) => `${PADRAO[k].toLowerCase()} leva ${valor(cem * (p.parte || 0) / 100 | 0)}`).join(', ')}${soma < 100 ? `, sobram ${valor(cem - (cem * soma / 100 | 0))} para o gerente` : ''}.` : 'O sistema confere as cartelas a cada bola e avisa todo mundo quando alguém bater.'; };
  premios(); pintar();
  f.addEventListener('input', e => { const [q, k] = e.target.name.split('_'); if (ps[k] && q === 'v') { if (ps[k].total) { ps[k].parte = num(e.target.value); if (k === 'cheia') mexeu = true; else if (!mexeu) { acertar(); if (ps.cheia.total) f.v_cheia.value = ps.cheia.parte; } } else ps[k].nome = e.target.value; } pintar(); });
  f.addEventListener('change', e => { const [q, k] = e.target.name.split('_'); if (!ps[k] || q === 'v' || q === 'por') return; if (q === 's') ps[k].sim = e.target.checked; else ps[k].total = !!e.target.value; som.tocar('mudou'); acertar(); premios(); pintar(); });
  $('[data-fechar]', el).onclick = () => { som.tocar('toque'); el.fechar(); };
  f.onsubmit = async e => { e.preventDefault(); const preco = f.preco.value.trim() ? centavos(f.preco.value) : 0, por = f.por_pessoa.value.trim() ? num(f.por_pessoa.value) : 0;
    if (preco === null) return recado('Preço: use um valor como 5,00, ou 0 para grátis.', true); if (por === null) return recado('Limite por pessoa: use um número inteiro.', true); if (usados().some(([, p]) => p.total && !p.parte)) return recado('Informe a parte do total de cada prêmio, de 1 a 100.', true);
    const r = await fazer('g/bingo', {...(novo ? {} : {id: b.id}), nome: f.nome.value, frase: f.frase.value, tema: f.tema.value, preco, por_pessoa: por, premios: usados().map(([padrao, p]) => p.total ? {padrao, parte: p.parte} : {padrao, nome: p.nome})}, $('footer .btn', el));
    if (r) { som.tocar('chegou'); el.fechar(); recado(novo ? 'Bingo à venda. Os pedidos chegam em Pedidos.' : 'Bingo salvo.'); carregar(); } };
}

/** Começar: como as bolas saem e como as cartelas são marcadas. Os dois podem mudar durante o jogo. */
export function comecar(b) {
  const p = estado().pendentes.filter(x => x.jogo === b.id), fora = b.participantes.filter(x => x.onde.estado === 'fora').map(x => x.nome), auto = lembrar('bingo-auto') === '1', dedo = lembrar('bingo-dedo') === '1', r = lembrar('bingo-ritmo') || '8'; som.tocar('toque');
  if (!b.vendidas) return recado('Ninguém tem cartela ainda. Libere um pedido, ou dê cartelas em Jogadores.', true);
  const op = (n, v, t, s, m) => html`<label><input type="radio" name="${n}" value="${v}" ${m ? attr('checked') : ''}><span><b>${t}</b><small>${s}</small></span></label>`;
  const el = camada(html`<h2>Começar o bingo</h2><form class="inicio" novalidate><p>${plural(b.vendidas, 'cartela', 'cartelas')} com ${plural(b.pessoas, 'pessoa', 'pessoas')}. As vendas fecham agora.</p>
    ${p.length ? html`<p class="resumo ruim">${p.length === 1 ? 'Há 1 pedido esperando' : `Há ${p.length} pedidos esperando`}: ${p.map(x => `${x.nome} (${x.qtd})`).join(', ')}. Ao começar, ${p.length === 1 ? 'ele é recusado' : 'eles são recusados'}.</p>` : ''}
    ${fora.length ? html`<p class="nota">Fora do jogo agora: ${fora.join(', ')}. A cartela deles é conferida do mesmo jeito.</p>` : ''}
    <fieldset><legend>Sorteio</legend><div class="modos">${op('auto', '', 'Eu sorteio', 'Uma bola a cada toque', !auto)}${op('auto', '1', 'Automático', 'As bolas saem sozinhas', auto)}</div>
      <label class="campo tempo"><span>Uma bola a cada</span><select name="ritmo">${[5, 8, 12, 20].map(t => html`<option value="${t}" ${String(t) === r ? attr('selected') : ''}>${t} segundos</option>`)}</select></label></fieldset>
    <fieldset><legend>Marcação das cartelas</legend><div class="modos">${op('dedo', '', 'Automática', 'Marca sozinha em cada celular', !dedo)}${op('dedo', '1', 'Com o dedo', 'Cada pessoa marca a sua', dedo)}</div></fieldset>
    <p class="nota">Nos dois jeitos o sistema confere tudo e avisa todos quando alguém bater. O automático para nessa hora, e você continua quando quiser.</p>
    <button class="btn verde">${p.length ? 'Recusar e começar' : 'Começar'}</button></form>`, 'folha', 'Começar o bingo');
  const f = $('form', el), pinta = () => { $('.tempo', el).hidden = !f.auto.value; }; pinta(); f.onchange = () => { som.tocar('mudou'); pinta(); };
  f.onsubmit = async e => { e.preventDefault(); lembrar('bingo-auto', f.auto.value ? '1' : '0'); lembrar('bingo-dedo', f.dedo.value ? '1' : '0'); lembrar('bingo-ritmo', f.ritmo.value);
    const ok = await fazer('g/bingo_comecar', {id: b.id, ritmo: f.auto.value ? +f.ritmo.value : 0, marcar: !f.dedo.value, recusar: p.length > 0}, $('.btn', f)); el.isConnected && (ok || estado()) && el.fechar(); await carregar(); };
}
export const acoes = {
  novo_bingo: (b, E) => editor(E), editar_bingo: (b, E) => { const x = E.bingos.find(y => y.id === +b.dataset.id); if (x) editor(E, x); }, abrir_bingo: b => abrir(+b.dataset.id),
  cancelar_bingo: async (b, E) => { const x = E.bingos.find(y => y.id === +b.dataset.id); if (x && await perguntar('Cancelar o bingo?', `Ele some para todos.${x.recolhido ? ' As cartelas não pagas saem das contas, e as pagas viram devolução no Financeiro.' : ''} Não dá para desfazer.`, 'Cancelar bingo', true) && await fazer('g/bingo_cancelar', {id: x.id})) { recado('Bingo cancelado.'); carregar(); } },
  entregar_g: async b => entregue(b, true), desfazer_g: async b => entregue(b, false)
};
async function entregue(b, sim) { if (await fazer('g/ganho_entregue', {id: +b.dataset.id, entregue: sim}, b)) { som.tocar(sim ? 'conta' : 'mudou'); recado(sim ? 'Marcado como entregue.' : 'Voltou para a lista de entrega.'); carregar(); } }
