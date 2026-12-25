/* Caminho até o servidor. No Wi-Fi de casa a página fala direto com ele; na página do GitHub,
   fala por WebRTC com a ponte do minipc. Os dois caminhos se refazem sozinhos depois de uma queda. */
const SINAL = document.querySelector('meta[name=ponte]')?.content || '', CHAVE = document.querySelector('meta[name=ponte-chave]')?.content || '', LOCAL = SINAL.startsWith('ws:');
export const remoto = !!SINAL, PAGINA = 'https://viniciuseliel-glitch.github.io/raspou/';
const ICE = LOCAL ? [] : [{urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302']}];
const ler = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, por = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* navegação privada */ } };
const acaso = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''), espera = ms => new Promise(r => setTimeout(r, ms));
const queda = (t = 'Sem conexão. Confira a internet e tente de novo.') => Object.assign(new Error(t), {rede: true});

/* ---------- o link ---------- */
export const chaveDe = t => /(?:^|[#&]k=)([\w-]{16,64})\s*$/.exec(t.trim())?.[1] || '';
/* Pode haver duas chaves: a do endereço e a guardada. Só a que o servidor aceita fica guardada; as outras viram velhas e são tentadas
   por último, porque o ícone do iPhone abre para sempre o endereço do primeiro convite. */
let guardada = ler('raspou-link'), sessao = remoto ? ler('raspou-sessao') : ''; const unicas = l => [...new Set(l.filter(Boolean))], velhas = () => ler('raspou-velhas').split(' ');
let opcoes = unicas([chaveDe(location.hash), guardada]); if (velhas().includes(opcoes[0])) opcoes.reverse();
let link = opcoes[0] || '';
/** Deixa a chave no endereço: no iPhone, é o endereço que vai para a Tela de Início. */
export function mostrarLink() { if (link && location.hash !== '#k=' + link) history.replaceState(history.state, '', '#k=' + link); }
/** O servidor aceitou a chave em uso. */
export function confirmarLink() {
  if (!link || guardada === link && opcoes.length < 2) return;
  por('raspou-velhas', unicas([...velhas(), guardada, ...opcoes]).filter(k => k !== link).slice(-6).join(' ')); opcoes = [link]; por('raspou-link', guardada = link); mostrarLink();
}
/** A chave em uso não serviu. Passa para a outra, se houver; 'morta' não é mais tentada. */
export function outroLink(morta) { if (opcoes.length < 2) return false; const k = opcoes.shift(); if (!morta) opcoes.push(k); link = opcoes[0]; mostrarLink(); return true; }
/** Passa a usar esta chave. 'certa': veio do próprio servidor. */
export function usarLink(k, certa) { const era = link; opcoes = unicas([k, certa ? era : guardada]); link = k; certa ? confirmarLink() : mostrarLink(); if (k !== era && canal) derrubar(canal); }
addEventListener('hashchange', () => { const k = chaveDe(location.hash); if (k && k !== link) location.reload(); });

/* ---------- ponte ---------- */
let canal = null, abrindo = null, seq = 0, ping = 0; const pedidos = new Map(), bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
/** Impressão digital da ligação cifrada. Tem de ser uma só: duas poderiam esconder a de outra pessoa. */
const digital = s => { const d = [...new Set([...s.matchAll(/^a=fingerprint:(\S+)\s+(\S+)/gim)].map(x => (x[1] + ' ' + x[2]).toLowerCase()))]; return d.length === 1 ? d[0] : ''; };
/** Só a ponte verdadeira assina esta ligação. Quem ocupar o endereço dela não recebe convite nem senha. */
async function verdadeira(pc, cid, assinatura) {
  const eu = digital(pc.localDescription.sdp), ela = digital(pc.remoteDescription.sdp); if (!eu || !ela) return false;
  const k = await crypto.subtle.importKey('spki', bytes(CHAVE), {name: 'ECDSA', namedCurve: 'P-256'}, false, ['verify']);
  return crypto.subtle.verify({name: 'ECDSA', hash: 'SHA-256'}, k, bytes(assinatura), new TextEncoder().encode(`raspou|${cid}|${eu}|${ela}`));
}
async function discar() {
  if (!link) throw Object.assign(new Error('Abra o link que o gerente mandou, ou cole ele aqui.'), {link: true});
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('raspou:' + link)), alvo = 'raspou-' + [...new Uint8Array(h)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
  const cid = 'dc_' + acaso(), ws = new WebSocket(`${SINAL}/peerjs?key=peerjs&id=r${acaso()}&token=${acaso()}&version=1.5.4`), pc = new RTCPeerConnection({iceServers: ICE}), dc = pc.createDataChannel(cid); dc.pc = pc;
  return new Promise((ok, no) => {
    let fim = false, ofereci = false, ouvi = false, certa = false; const minhas = [], dele = [], dizer = (type, x) => { if (ws.readyState === 1) ws.send(JSON.stringify({type, dst: alvo, payload: {...x, type: 'data', connectionId: cid}})); };
    const falhou = e => { if (fim) return; fim = true; clearTimeout(t); ws.close(); pc.close(); no(e); }, ausente = () => Object.assign(queda('O servidor do jogo não respondeu. Se o gerente trocou o link, peça o novo.'), {outro: true}), t = setTimeout(() => falhou(ofereci ? ausente() : queda()), 12000);
    const rota = c => pc.addIceCandidate(c).catch(() => 0);
    ws.onerror = ws.onclose = () => { if (!ouvi) falhou(queda()); };
    ws.onmessage = async ev => { try { const m = JSON.parse(ev.data);
      if (m.type === 'OPEN') { await pc.setLocalDescription(await pc.createOffer()); dizer('OFFER', {sdp: {type: 'offer', sdp: pc.localDescription.sdp}, label: cid, serialization: 'raw', reliable: true}); ofereci = true; minhas.splice(0).forEach(c => dizer('CANDIDATE', {candidate: c})); }
      else if (m.type === 'ANSWER' && m.payload.connectionId === cid) { await pc.setRemoteDescription(m.payload.sdp); ouvi = true; dele.splice(0).forEach(rota); }
      else if (m.type === 'CANDIDATE' && m.payload.connectionId === cid) ouvi ? rota(m.payload.candidate) : dele.push(m.payload.candidate);
      else if (m.type === 'EXPIRE' && !ouvi) falhou(ausente());
    } catch { falhou(queda()); } };
    pc.onicecandidate = e => { if (!e.candidate) return; const c = e.candidate.toJSON(); ofereci ? dizer('CANDIDATE', {candidate: c}) : minhas.push(c); };
    pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) { falhou(queda()); derrubar(dc); } };
    dc.onclose = () => { falhou(queda()); derrubar(dc); };
    dc.onmessage = async ev => { const m = JSON.parse(ev.data); if (fim) return chegou(m);
      if (m.as) { certa = await verdadeira(pc, cid, m.as).catch(() => false); return certa ? dc.send(JSON.stringify({k: link})) : falhou(Object.assign(queda('Não deu para confirmar que este é o servidor do jogo. Avise o gerente.'), {outro: true})); }
      if (!certa) return;
      if (m.nao) return falhou(Object.assign(new Error('Esse link não vale mais. Peça o novo ao gerente.'), {link: true, outro: true}));
      if (m.ok) { fim = true; clearTimeout(t); ws.close(); canal = dc; ping = 0; ok(dc); } };
  });
}
async function ligar() { for (let n = opcoes.length; ;) try { const dc = await discar(); confirmarLink(); return dc; } catch (e) { if (!e.outro || --n < 1 || !outroLink()) throw e; } }
const abrir = () => canal ? Promise.resolve(canal) : abrindo ||= ligar().finally(() => { abrindo = null; });
function derrubar(dc) { if (canal !== dc) return; canal = null; try { dc.close(); dc.pc.close(); } catch { /* já caiu */ } for (const p of [...pedidos.values()]) p.no(queda()); pedidos.clear(); acordar(); }
function chegou(m) {
  ping = 0; if (m.a) return ouvinte?.(m.a); const p = pedidos.get(m.i); if (!p) return; p.t += m.t; if (!m.f) return; pedidos.delete(m.i); p.ok(JSON.parse(p.t));
}
async function pelaPonte(rota, dados, vez) {
  const dc = await abrir(), i = ++seq; let t;
  const r = await new Promise((ok, no) => { t = setTimeout(() => { pedidos.delete(i); no(queda()); conferir(); }, 10000); pedidos.set(i, {ok, no, t: ''}); try { dc.send(JSON.stringify({i, r: rota, d: dados, s: sessao, v: vez})); } catch { no(queda()); derrubar(dc); } }).finally(() => clearTimeout(t));
  if (r.s !== undefined) { sessao = r.s; por('raspou-sessao', sessao); }
  if (r.rede) throw queda(r.d.erro); return r;
}
/** Pergunta se o outro lado está vivo; sem resposta, refaz a ligação. */
function conferir(prazo = 3000) { const dc = canal; if (!dc) return; const t = ping = Date.now(); try { dc.send('{"p":1}'); } catch { return derrubar(dc); } setTimeout(() => { if (canal === dc && ping === t) derrubar(dc); }, prazo); }
if (remoto) setInterval(() => { if (canal && !ping) conferir(6000); }, 4000);

/* ---------- caminho direto ---------- */
async function direto(rota, dados, vez) {
  let r; const h = link ? {'X-Link': link} : {}, signal = AbortSignal.timeout?.(10000);
  try { r = await fetch('api/' + rota, dados === undefined ? {cache: 'no-store', signal, headers: h} : {signal, method: 'POST', headers: {...h, 'Content-Type': 'application/json', 'X-Vez': vez}, body: JSON.stringify(dados)}); return {st: r.status, d: await r.json()}; }
  catch { throw queda('Sem conexão com o servidor. Confira o Wi-Fi.'); }
}

/* ---------- o que o jogo usa ---------- */
/* Época que a tela conhece. Vai em cada ação: se o gerente começou do zero no meio, o servidor recusa em vez de acertar o pedido de outra pessoa. */
let epoca; export const usarEpoca = z => { epoca = z; }, qualEpoca = () => epoca;
/** Repete sozinho se a rede falhar. 'vez' identifica a ação: o servidor nunca a faz duas vezes. */
export async function api(rota, dados) {
  if (dados && epoca !== undefined && dados.zerado === undefined && !/^(entrar|cadastro|sair)$/.test(rota)) dados = {...dados, zerado: epoca};
  const vez = dados === undefined ? undefined : acaso(), ini = Date.now(); let r;
  for (let n = 1; ; n++) { try { r = await (remoto ? pelaPonte : direto)(rota, dados, vez); break; } catch (e) { if (!e.rede || n >= 4 || Date.now() - ini > 18000) throw e; await espera(600 * n); } }
  if (r.st < 200 || r.st > 299) throw Object.assign(new Error(r.d.erro || 'Algo deu errado. Tente de novo.'), {codigo: r.st});
  return r.d;
}
/** Aviso sem resposta: perder um não faz falta. Devolve o código, ou 0 se não chegou. */
export async function avisar(rota, dados) {
  try { if (remoto) return canal ? (await pelaPonte(rota, dados)).st : 0; return (await fetch('api/' + rota, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(dados), keepalive: true})).status; } catch { return 0; }
}

let ouvinte = null, situar = () => 0, solta = null, volta = 0, fonte = null, sinalEm = 0;
const acordar = () => { solta?.(); solta = null; }, dormir = ms => new Promise(r => { solta = r; if (ms) setTimeout(r, ms); });
/** Liga os avisos ao vivo. 'aviso' recebe mudou/sair; 'situacao' recebe true (ligado) ou false (caiu). */
export function ouvir(aviso, situacao) { calar(); ouvinte = aviso; situar = situacao; const v = ++volta; remoto ? manter(v) : escutar(); }
export function calar() { if (remoto && ouvinte && canal) try { canal.send('{"e":0}'); } catch { /* caiu */ } volta++; ouvinte = null; fonte?.close(); fonte = null; acordar(); }
async function manter(v) {
  let n = 0, dito = null;
  while (v === volta) {
    if (canal && canal !== dito) { dito = canal; n = 0; try { canal.send(JSON.stringify({e: 1, s: sessao})); } catch { /* cai já */ } situar(true); ouvinte('mudou'); }
    if (canal) { await dormir(0); continue; }
    situar(false); try { await abrir(); } catch { if (v === volta) await dormir(Math.min(8000, 700 * 2 ** n++) + Math.random() * 400); }
  }
}
function escutar() {
  fonte?.close(); if (!ouvinte) return; const f = fonte = new EventSource('api/eventos'); sinalEm = Date.now();
  f.onmessage = e => { sinalEm = Date.now(); if (e.data === 'vivo') return; if (e.data === 'oi') situar(true); ouvinte?.(e.data); };
  f.onerror = () => { if (fonte !== f) return; situar(false); if (f.readyState === 2) setTimeout(() => { if (fonte === f) { ouvinte?.('mudou'); if (fonte === f) escutar(); } }, 3000); };
}
if (!remoto) setInterval(() => { if (fonte && Date.now() - sinalEm > 45000) { situar(false); escutar(); } }, 5000);
const voltou = () => { if (document.hidden) return; if (remoto) { canal ? conferir() : acordar(); } else if (fonte && (fonte.readyState !== 1 || Date.now() - sinalEm > 25000)) escutar(); };
addEventListener('online', voltou); document.addEventListener('visibilitychange', voltou); addEventListener('pageshow', voltou);

/* ---------- este aparelho ---------- */
/** Identidade do celular, criada uma vez e guardada nele; o gerente autoriza cada uma. */
export async function aparelho() {
  let a = ler('raspou-aparelho'); if (!/^\w{16,64}$/.test(a)) { a = acaso() + acaso(); por('raspou-aparelho', a); navigator.storage?.persist?.().catch(() => 0); }
  const u = navigator.userAgent; let m = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || /Mac/.test(u) && navigator.maxTouchPoints > 1 ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'PC com Windows' : /Mac/.test(u) ? 'Mac' : /Linux/.test(u) ? 'PC com Linux' : 'Aparelho';
  if (m === 'Android') try { const x = (await navigator.userAgentData.getHighEntropyValues(['model'])).model; if (x) m = 'Android ' + x; } catch { const x = /Android[^;)]*; ([^;)]+?)(?: Build|\))/.exec(u)?.[1]; if (x && x !== 'K') m = 'Android ' + x; }
  return {aparelho: a, modelo: m.slice(0, 40)};
}
export const convite = k => (remoto ? location.origin + location.pathname : PAGINA) + '#k=' + k;
