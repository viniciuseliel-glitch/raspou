import {$, html, icone, TEMAS, vars, vestir, valor, api, parado, ICONES} from './comum.js?v=4cd7a231bb';
import {qualEpoca} from './rede.js?v=4cd7a231bb'; import * as som from './som.js?v=4cd7a231bb'; import * as fx from './efeitos.js?v=4cd7a231bb';

/** Folha metálica raspável. Guarda por pontos o que já saiu, sem ler pixels de volta. */
export class Folha {
  constructor(tela, tons, casas, raio) {
    this.tela = tela; const e = Math.min(devicePixelRatio || 1, 2);
    this.L = tela.clientWidth; this.A = tela.clientHeight; this.e = e; tela.width = this.L * e; tela.height = this.A * e;
    this.x = tela.getContext('2d'); this.x.scale(e, e); this.raio = raio || this.L * .062; this.tons = tons; this.casas = casas; this.brilho = -1;
    this.base = document.createElement('canvas'); this.base.width = tela.width; this.base.height = tela.height; this.imprimir(); this.x.drawImage(this.base, 0, 0, this.L, this.A);
    this.pontos = casas.map(q => { const l = []; for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) l.push([q.x + q.l * (.12 + .76 * i / 9), q.y + q.a * (.12 + .76 * j / 9), 0]); return l; });
    this.saiu = casas.map(() => 0); this.feitas = casas.map(() => false);
  }
  imprimir() {
    const c = this.base.getContext('2d'), {L, A} = this; c.scale(this.e, this.e);
    const g = c.createLinearGradient(0, 0, L, A); this.tons.forEach((t, i) => g.addColorStop(i / (this.tons.length - 1), t)); c.fillStyle = g; c.fillRect(0, 0, L, A);
    // metal escovado
    for (let i = 0; i < 620; i++) { c.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.05)'; c.fillRect(Math.random() * L - 40, Math.random() * A, 30 + Math.random() * 110, .7); }
    // trama impressa
    c.save(); c.translate(L / 2, A / 2); c.rotate(-.42); c.textAlign = 'center'; c.textBaseline = 'middle'; const p = Math.max(L / 8.5, 26); c.font = `${p * .48}px Lilita, sans-serif`;
    for (let l = -9; l <= 9; l++) for (let k = -5; k <= 5; k++) { c.fillStyle = 'rgba(40,20,0,.16)'; c.fillText('RASPE', k * p * 1.95 + (l % 2) * p, l * p * .74); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillText('RASPE', k * p * 1.95 + (l % 2) * p - .8, l * p * .74 - .8); }
    c.restore();
    if (this.casas.length > 1) for (const q of this.casas) { c.strokeStyle = 'rgba(40,20,0,.2)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect?.(q.x + 4, q.y + 4, q.l - 8, q.a - 8, 12); c.stroke(); }
  }
  /** Reflexo que passeia pela folha enquanto ninguém tocou. */
  reluzir(t) { const {x, L, A} = this; x.globalCompositeOperation = 'source-over'; x.drawImage(this.base, 0, 0, L, A); const p = (t / 2600 % 1) * 2.2 - .6, g = x.createLinearGradient(L * p, 0, L * (p + .34), A * .34); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.62)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, L, A); }
  /** Risca de um ponto a outro; devolve as casas que acabaram de aparecer. */
  riscar(x0, y0, x1, y1) {
    const c = this.x, d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / (this.raio * .3))), r = this.raio;
    c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round'; c.lineWidth = r * 1.62; c.strokeStyle = '#000'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 + .01, y1); c.stroke();
    c.beginPath(); // borda irregular: lascas em volta do risco
    for (let i = 0; i <= n; i++) { const px = x0 + (x1 - x0) * i / n, py = y0 + (y1 - y0) * i / n; for (let k = 0; k < 4; k++) { const a = Math.random() * 6.283, q = r * (.7 + Math.random() * .34), s = r * (.07 + Math.random() * .17), u = px + Math.cos(a) * q, v = py + Math.sin(a) * q; c.moveTo(u + s, v); c.arc(u, v, s, 0, 6.283); } } c.fill();
    const novas = [], dx = x1 - x0, dy = y1 - y0, dd = dx * dx + dy * dy || 1, r2 = (r * .92) ** 2;
    this.pontos.forEach((l, i) => { if (this.feitas[i]) return; for (const p of l) if (!p[2]) { const t = Math.max(0, Math.min(1, ((p[0] - x0) * dx + (p[1] - y0) * dy) / dd)); if ((p[0] - x0 - dx * t) ** 2 + (p[1] - y0 - dy * t) ** 2 < r2) { p[2] = 1; this.saiu[i]++; } } if (this.saiu[i] >= 58) { this.feitas[i] = true; novas.push(i); } });
    return novas;
  }
  abrirCasa(i) { const q = this.casas[i], c = this.x; let k = 0; const f = () => { c.globalCompositeOperation = 'destination-out'; c.globalAlpha = .34; c.fillStyle = '#000'; c.beginPath(); c.roundRect ? c.roundRect(q.x + 3, q.y + 3, q.l - 6, q.a - 6, 12) : c.rect(q.x, q.y, q.l, q.a); c.fill(); c.globalAlpha = 1; if (++k < 9 && this.tela.isConnected) requestAnimationFrame(f); }; f(); }
}

const espera = ms => new Promise(r => setTimeout(r, ms));

/** Mesa de raspar em tela cheia. Resolve quando o jogador sai: 'proximo', 'premios' ou undefined. */
export function mesa({cartao, jogo, restam, camada, aoTerminar, rota = 'raspado', numero, regra, legenda, premiado, perdeu}) {
  premiado ||= c => ({selo: c.premio.grande ? 'Prêmio grande!' : 'Raspou, ganhou!', titulo: c.premio.nome, frase: c.premio.valor ? `${valor(c.premio.valor)} recolhidos até agora. O gerente já foi avisado.` : 'Está guardado em Prêmios. O gerente já foi avisado.', grande: !!c.premio.grande, sair: 'premios'});
  perdeu ||= () => ({titulo: 'Não foi desta vez', frase: ''});
  const m = TEMAS[jogo.tema] || TEMAS.ouro, grade = cartao.grade;
  const conta = {}; grade.forEach(i => conta[i] = (conta[i] || 0) + 1); const vence = Object.keys(conta).find(i => conta[i] >= 3);
  const el = camada(html`<section class="mesa" data-tema="${jogo.tema}" style="${vars(jogo.tema)}" aria-label="Raspar cartão">
    <div class="raios"></div>
    <header><button class="redondo" data-fechar aria-label="Fechar">✕</button><span>${numero || `Cartão nº ${String(cartao.id).padStart(5, '0')}`}</span><i></i></header>
    <div class="bilhete"><div class="papel">
      <div class="topo"><strong style="--letras:${Math.max(jogo.nome.length, 7)}">${jogo.nome}</strong><span>${regra || 'Ache 3 símbolos iguais'}</span></div>
      <div class="area"><div class="grade">${grade.map(i => html`<div class="casa" data-i="${i}">${icone(i, 96)}</div>`)}</div><canvas></canvas><img class="ficha" src="img/moeda.webp" alt=""></div>
      <div class="legenda">${legenda || jogo.premios.slice(0, 12).map(p => html`<span class="${p.grande ? 'g' : ''}">${icone(p.icone, 26)}${p.nome}</span>`)}</div>
    </div></div>
    <footer><p class="dica" role="status">Passe o dedo para raspar</p><button class="btn claro" data-tudo>Raspar tudo</button></footer>
    <div class="fim" role="status"></div></section>`, 'cheia');
  vestir(el);
  const raiz = $('.mesa', el), tela = $('canvas', el), casas = [...el.querySelectorAll('.casa')], ficha = $('.ficha', el), dica = $('.dica', el);
  let folha, abertas = 0, vistos = {}, fim = false, tocou = false, ultimo = null, batida = 0, auto = false, tick = 0, parar = 0, mexeu = 0; const zerado = qualEpoca();
  som.tocar('abrir'); som.abaixar(true);
  const vivo = () => el.isConnected;

  function montar() {
    // offset*, e não getBoundingClientRect: o bilhete ainda pode estar girando na entrada
    folha = new Folha(tela, m.folha, casas.map(q => ({x: q.offsetLeft, y: q.offsetTop, l: q.offsetWidth, a: q.offsetHeight})));
    raiz.classList.add('pronta');
    const luz = t => { if (tocou || !vivo()) return; folha.reluzir(t); requestAnimationFrame(luz); }; if (!parado()) requestAnimationFrame(luz);
  }
  (document.fonts?.load('20px Lilita') ?? Promise.resolve()).catch(() => 0).then(() => requestAnimationFrame(() => vivo() && montar()));

  function apareceu(i) {
    const q = casas[i], n = q.dataset.i; if (q.classList.contains('vista')) return;
    q.classList.add('vista'); folha.feitas[i] = true; folha.abrirCasa(i); som.tocar('revela', abertas++); vistos[n] = (vistos[n] || 0) + 1;
    if (fim) return;
    if (vistos[n] === 2) { som.tocar('par'); casas.forEach(z => { if (z.dataset.i === n && z.classList.contains('vista')) { z.classList.remove('par'); void z.offsetWidth; z.classList.add('par'); } }); }
    if (n === vence && vistos[n] === 3) return ganhou();
    if (abertas === 9) return naoFoi();
    if (abertas >= 6 && Object.values(vistos).includes(2) && !batida) { dica.textContent = 'Falta pouco…'; som.tocar('coracao'); batida = setInterval(() => { if (!vivo() || fim) return clearInterval(batida); if (Date.now() - mexeu < 6000) som.tocar('coracao'); }, 820); }
  }
  function risco(x0, y0, x1, y1, v) {
    mexeu = Date.now();
    if (!tocou) { tocou = true; folha.x.globalCompositeOperation = 'source-over'; folha.x.drawImage(folha.base, 0, 0, folha.L, folha.A); raiz.classList.add('raspando'); }
    const novas = folha.riscar(x0, y0, x1, y1), b = tela.getBoundingClientRect(), d = Math.hypot(x1 - x0, y1 - y0), k = b.width / folha.L;
    if (d > 2 && ++tick % 2) fx.po(b.left + x1 * k, b.top + y1 * k, (x1 - x0) * 40, (y1 - y0) * 40, m.folha, 3);
    ficha.style.transform = `translate(${x1 * k}px,${y1 * k}px) translate(-50%,-50%) rotate(${(x1 + y1) * 1.4}deg)`;
    som.raspagem(Math.min(1, v / 1.6)); clearTimeout(parar); parar = setTimeout(() => som.raspagem(0), 70); novas.forEach(apareceu);
  }
  const pos = e => { const b = tela.getBoundingClientRect(), k = folha.L / b.width; return [(e.clientX - b.left) * k, (e.clientY - b.top) * k, e.timeStamp]; }; // a tela pode ter mudado de tamanho
  tela.addEventListener('pointerdown', e => { if (!folha || fim || auto) return; som.acordar(); try { tela.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ } ultimo = pos(e); ficha.classList.add('mao'); risco(ultimo[0], ultimo[1], ultimo[0], ultimo[1], .4); });
  tela.addEventListener('pointermove', e => { if (!ultimo || auto) return; for (const k of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = pos(k), d = Math.hypot(p[0] - ultimo[0], p[1] - ultimo[1]); if (d < 1) continue; risco(ultimo[0], ultimo[1], p[0], p[1], d / Math.max(4, p[2] - ultimo[2])); ultimo = p; } });
  const solta = () => { ultimo = null; som.raspagem(0); ficha.classList.remove('mao'); };
  tela.addEventListener('pointerup', solta); tela.addEventListener('pointercancel', solta);

  $('[data-tudo]', el).onclick = async e => {
    if (!folha || auto || fim) return; auto = true; e.target.disabled = true; som.acordar();
    if (!parado()) {
      ficha.classList.add('mao');
      for (let i = 0; i < 9 && !fim && vivo(); i++) {
        if (folha.feitas[i]) continue; const q = folha.casas[i], N = 17; let a = [q.x + q.l * .12, q.y + q.a * .14];
        for (let k = 1; k <= N && !folha.feitas[i] && vivo(); k++) { await new Promise(requestAnimationFrame); const p = [q.x + q.l * (k % 2 ? .88 : .12), q.y + q.a * (.14 + .74 * k / N)]; risco(a[0], a[1], p[0], p[1], 1.1); a = p; }
        if (vivo() && !folha.feitas[i] && !fim) apareceu(i); await espera(abertas >= 6 ? 420 : 110);
      }
      ficha.classList.remove('mao');
    } else { tocou = true; for (let i = 0; i < 9 && !fim; i++) if (!folha.feitas[i]) apareceu(i); }
  };

  async function registrar() {
    for (;;) { try { const r = await api(rota, {id: cartao.id, zerado}); aoTerminar(r.cartao); return r.cartao; } catch (e) {
      if (!vivo()) return null; if (!e.rede && !(e.codigo >= 500)) { dica.textContent = e.message; return null; }
      dica.textContent = 'Sem conexão. Seu cartão está guardado, tentando de novo…'; await espera(2500);
    } }
  }
  function encerrar() { fim = true; clearInterval(batida); solta(); raiz.classList.add('acabou'); dica.textContent = ''; }
  const botoes = premio => html`<div class="botoes">${restam() > 0 ? html`<button class="btn" data-sair="proximo">Raspar o próximo (${restam()})</button>` : ''}
    <button class="btn claro" data-sair="${premio || ''}">${premio ? 'Ver meus prêmios' : 'Voltar'}</button></div>`;
  async function ganhou() {
    encerrar(); casas.forEach(q => q.classList.add(q.dataset.i === vence ? 'vence' : 'apaga'));
    for (let i = 0; i < 9; i++) if (!folha.feitas[i]) { folha.feitas[i] = true; folha.abrirCasa(i); casas[i].classList.add('vista'); }
    const [c] = await Promise.all([registrar(), espera(parado() ? 100 : 650)]); if (!c || !vivo()) return;
    const f = premiado(c), g = f.grande; som.tocar(g ? 'grande' : 'vitoria'); raiz.classList.add('ganhou'); if (g) raiz.classList.add('grandao');
    const cores = [m.brilho, '#fff', m.a, '#ffcf3d', '#ff4f5e']; fx.confete(cores, g ? 130 : 80); fx.chuva(g ? ['moeda', vence] : [vence], g ? 44 : 14, g ? 2.4 : 1.2);
    if (g) setTimeout(() => vivo() && fx.confete(cores, 90), 1500);
    $('.fim', el).innerHTML = html`<div class="premiado"><small>${f.selo}</small>${icone(vence, 190)}<h2>${f.titulo}</h2><p>${f.frase}</p>${botoes(f.sair)}</div>`; fx.mover($('.fim', el));
  }
  async function naoFoi() {
    encerrar(); const [c] = await Promise.all([registrar(), espera(420)]); if (!c || !vivo()) return;
    const f = perdeu(c); som.tocar('nada'); $('.fim', el).innerHTML = html`<div class="nada"><h2>${f.titulo}</h2>${f.frase ? html`<p>${f.frase}</p>` : ''}${botoes()}</div>`; raiz.classList.add('sem');
  }
  return new Promise(ok => {
    el.addEventListener('click', e => { const b = e.target.closest('[data-sair],[data-fechar]'); if (!b) return; som.tocar('toque'); el.saida = b.dataset.sair; el.fechar(); });
    el.aoFechar = () => { clearInterval(batida); som.raspagem(0); som.abaixar(false); fx.limpar(); fx.mover(); ok(el.saida); };
  });
}
export const nomeIcone = i => ICONES[i];
