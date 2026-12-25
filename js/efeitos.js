import {parado} from './comum.js?v=daf739fe90';
/** Partículas por cima de tudo: pó da folha metálica, confete e chuva de moedas. */
const tela = document.getElementById('efeitos'), x = tela.getContext('2d'); let ps = [], rodando = false, antes = 0, L = 0, A = 0;
const imgs = {}; export const imagem = n => imgs[n] ||= Object.assign(new Image(), {src: `img/${n}.webp`});
function medir() { const e = Math.min(devicePixelRatio || 1, 1.5); L = innerWidth; A = innerHeight; tela.width = L * e; tela.height = A * e; x.setTransform(e, 0, 0, e, 0, 0); }
addEventListener('resize', medir); medir();
function quadro(t) {
  const d = Math.min((t - antes) / 1000, .04); antes = t; x.clearRect(0, 0, L, A);
  ps = ps.filter(p => {
    p.t += d; if (p.t < 0) return true; if (p.t > p.vida || p.y > A + 60) return false;
    p.vy += p.g * d; p.vx *= 1 - p.ar * d; p.vy *= 1 - p.ar * d * .5; p.x += p.vx * d + (p.balanco ? Math.sin(p.t * 5 + p.f) * p.balanco * d : 0); p.y += p.vy * d; p.r += p.vr * d;
    x.save(); x.globalAlpha = Math.min(1, (p.vida - p.t) * 2.5); x.translate(p.x, p.y); x.rotate(p.r);
    if (p.img) { x.scale(Math.cos(p.t * p.gira + p.f), 1); if (p.img.complete) x.drawImage(p.img, -p.s / 2, -p.s / 2, p.s, p.s); }
    else { if (p.gira) x.scale(1, Math.cos(p.t * p.gira + p.f)); x.fillStyle = p.cor; x.fillRect(-p.s / 2, -p.h / 2, p.s, p.h); }
    x.restore(); return true;
  });
  if (ps.length) requestAnimationFrame(quadro); else { rodando = false; x.clearRect(0, 0, L, A); }
}
function por(l) { if (parado()) return; ps.push(...l); if (ps.length > 520) ps.splice(0, ps.length - 520); if (!rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); } }
const R = (a, b) => a + Math.random() * (b - a), um = l => l[Math.random() * l.length | 0];
export const limpar = () => { ps = []; };
/** Na vitória o confete passa por trás do texto e dos botões. */
export const mover = pai => (pai || document.body).prepend(tela);
export function po(px, py, vx, vy, cores, n = 3) {
  por(Array.from({length: n}, () => ({x: px + R(-9, 9), y: py + R(-9, 9), vx: vx * .16 + R(-55, 55), vy: vy * .1 + R(-80, 10), g: 780, ar: .6, r: R(0, 6), vr: R(-9, 9), s: R(1.5, 5), h: R(1, 3.2), cor: um(cores), t: 0, vida: R(.45, 1), f: 0})));
}
export function confete(cores, n = 90) {
  const l = []; for (let i = 0; i < n; i++) { const e = i % 2; l.push({x: e ? L + 8 : -8, y: A * .62, vx: (e ? -1 : 1) * R(130, 620), vy: R(-1050, -420), g: 620, ar: 1.1, r: R(0, 6), vr: R(-6, 6), s: R(6, 11), h: R(8, 15), cor: um(cores), gira: R(5, 12), f: R(0, 6), balanco: 40, t: -R(0, .25), vida: R(2.4, 4)}); } por(l);
}
export function chuva(nomes, n = 40, dur = 2.4) {
  por(Array.from({length: n}, () => { const s = R(26, 58); return {x: R(0, L), y: -50, vx: R(-20, 20), vy: R(120, 330), g: 520, ar: .1, r: R(-.4, .4), vr: R(-1, 1), s, img: imagem(um(nomes)), gira: R(3, 8), f: R(0, 6), t: -R(0, dur), vida: 5}; }));
}
