/* =========================================================
   BSB JET — fundos.js
   Fundos animados e interativos desenhados em <canvas>.
   Não são arquivos de vídeo: são desenhos feitos por código, 60 quadros
   por segundo, que reagem ao mouse/toque. Pesam poucos KB, ficam nítidos
   em qualquer tela e podem ser personalizados.

   Estrutura do arquivo:
   1. Utilitários           → cores, mistura dia/noite, "aleatório" repetível, patinete
   2. criarCena()           → "motor": loop, tamanho, mouse, pausa fora da tela
   3. Cena do HERO          → Brasília de DIA ou de NOITE, patinetes passando
   4. Cena da PONTE JK      → Lago Paranoá de dia ou de noite, ondas ao tocar
   5. Cena da REDE          → mapa de rotas com pulsos (fundo do download)

   DIA × NOITE: cada cena guarda um número "n" (0 = dia, 1 = noite).
   Todas as cores são calculadas misturando a cor do dia com a da noite
   conforme "n". Ao clicar no seletor, "n" desliza até o novo valor = transição suave.

   Cada cena é um objeto com funções opcionais:
     medir(w,h) · desenhar(ctx,w,h,t,dt,ponteiro) · aoMover · aoClicar · periodo(p)
   ========================================================= */

/* Tudo dentro de uma função anônima: as variáveis deste arquivo
   não "vazam" nem colidem com as do script.js. */
(function () {
'use strict';

/* ---------- 1. UTILITÁRIOS ---------- */

const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const corCss = (nome) => getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
const limitar = (v, min, max) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;

// "Aleatório" repetível: o mesmo número dá sempre o mesmo resultado (estrelas não mudam de lugar)
const pseudo = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Cores: '#rrggbb' → [r,g,b]; misturar() faz a transição; rgba() devolve texto CSS
const hexRgb = (h) => { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const misturar = (dia, noite, n) => { const A = hexRgb(dia), B = hexRgb(noite); return A.map((v, i) => Math.round(lerp(v, B[i], n))); };
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mix = (dia, noite, n, a = 1) => rgba(misturar(dia, noite, n), a);   // atalho: misturar + converter

/* Desenha um patinete com piloto, de lado, virado para a direita.
   x,y = ponto do chão; k = escala; dir = 1 (→) ou -1 (←);
   luz = cor do farol; luzA = intensidade do farol (0 de dia, 1 de noite) */
function desenharPatinete(ctx, x, y, k, cor, luz, dir = 1, capacete = '#ffb81c', luzA = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k * dir, k);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = cor;
  ctx.fillStyle = cor;

  // farol: brilho + feixe (desenhado antes, fica atrás)
  if (luz && luzA > 0.03) {
    const antes = ctx.globalAlpha;
    ctx.globalAlpha = antes * luzA;
    const brilho = ctx.createRadialGradient(24, -34, 0, 24, -34, 34);
    brilho.addColorStop(0, luz + 'cc'); brilho.addColorStop(1, luz + '00');
    ctx.fillStyle = brilho; ctx.beginPath(); ctx.arc(24, -34, 34, 0, 6.3); ctx.fill();
    const feixe = ctx.createLinearGradient(24, 0, 150, 0);
    feixe.addColorStop(0, luz + '55'); feixe.addColorStop(1, luz + '00');
    ctx.fillStyle = feixe; ctx.beginPath(); ctx.moveTo(24, -34); ctx.lineTo(150, -6); ctx.lineTo(150, -62); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = antes; ctx.fillStyle = cor;
  }

  // rodas, prancha e coluna
  ctx.beginPath(); ctx.arc(-22, -8, 7, 0, 6.3); ctx.fill();
  ctx.beginPath(); ctx.arc(24, -8, 7, 0, 6.3); ctx.fill();
  ctx.lineWidth = 5;   ctx.beginPath(); ctx.moveTo(-22, -13); ctx.lineTo(22, -13); ctx.stroke();
  ctx.lineWidth = 4;   ctx.beginPath(); ctx.moveTo(24, -13); ctx.lineTo(19, -62); ctx.stroke();
  ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(15, -63); ctx.lineTo(24, -61); ctx.stroke();

  // piloto: pernas, tronco, braço e cabeça (capacete colorido)
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-13, -14); ctx.lineTo(-8, -39); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-3, -14);  ctx.lineTo(-6, -39); ctx.stroke();
  ctx.lineWidth = 7;   ctx.beginPath(); ctx.moveTo(-7, -39); ctx.lineTo(2, -64); ctx.stroke();
  ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(2, -62); ctx.lineTo(18, -60); ctx.stroke();
  ctx.beginPath(); ctx.arc(5, -74, 6.5, 0, 6.3); ctx.fill();
  ctx.fillStyle = capacete; ctx.beginPath(); ctx.arc(5, -74, 6.8, Math.PI, 0); ctx.fill();
  ctx.restore();
}

/* Faíscas: partículas que nascem, caem e somem */
function criarParticulas() {
  const lista = [];
  return {
    emitir(x, y, qtd, cor, forca = 1) {
      for (let i = 0; i < qtd; i++) {
        const ang = Math.random() * 6.28, vel = (30 + Math.random() * 90) * forca;
        lista.push({ x, y, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel - 20, vida: 1, cor });
      }
      if (lista.length > 240) lista.splice(0, lista.length - 240); // limite de segurança
    },
    atualizarEDesenhar(ctx, dt) {
      for (let i = lista.length - 1; i >= 0; i--) {
        const p = lista[i];
        p.vida -= dt * 1.4; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 80 * dt;
        if (p.vida <= 0) { lista.splice(i, 1); continue; }
        ctx.globalAlpha = p.vida; ctx.fillStyle = p.cor;
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.2 + p.vida * 1.8, 0, 6.3); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  };
}


/* ---------- 2. O MOTOR: criarCena() ----------
   Recebe um <canvas> e uma "cena" e cuida do que é repetitivo:
   - ajusta a resolução (nítido em retina, limitado a 1.75x para poupar bateria)
   - roda o loop com requestAnimationFrame
   - PAUSA quando o canvas sai da tela ou a aba fica em segundo plano
   - acompanha mouse/toque e entrega a posição suavizada à cena
   - escuta o evento "bsb:periodo" (dia/noite)
   - com "reduzir movimento" ativo, desenha só UM quadro parado */
function criarCena(canvas, cena) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const ponteiro = { x: .5, y: .5, alvoX: .5, alvoY: .5, px: -999, py: -999 }; // x,y: 0–1 suavizados; px,py: pixels
  let w = 0, h = 0, tempo = 0, ultimo = 0, rodando = false, visivel = false;

  function medir() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    w = r.width; h = r.height;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cena.medir?.(w, h);
    cena.desenhar(ctx, w, h, tempo, 0, ponteiro); // quadro imediato (também serve ao modo "parado")
  }

  function quadro(agora) {
    if (!rodando) return;
    const dt = Math.min((agora - ultimo) / 1000, .05); // limita saltos (ex.: voltar de outra aba)
    ultimo = agora; tempo += dt;
    const suave = Math.min(1, dt * 5);
    ponteiro.x += (ponteiro.alvoX - ponteiro.x) * suave;
    ponteiro.y += (ponteiro.alvoY - ponteiro.y) * suave;
    cena.desenhar(ctx, w, h, tempo, dt, ponteiro);
    requestAnimationFrame(quadro);
  }

  const iniciar = () => { if (rodando || reduzirMovimento || document.hidden || !visivel) return; rodando = true; ultimo = performance.now(); requestAnimationFrame(quadro); };
  const parar = () => { rodando = false; };

  new ResizeObserver(medir).observe(canvas);
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; visivel ? iniciar() : parar(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? parar() : iniciar()));

  // Seletor dia/noite: o script.js dispara este evento no canvas
  canvas.addEventListener('bsb:periodo', (e) => {
    cena.periodo?.(e.detail, reduzirMovimento);
    if (!rodando) cena.desenhar(ctx, w, h, tempo, 0, ponteiro); // sem animação: redesenha já com o novo período
  });

  // Ponteiro: escutamos no elemento pai, porque o texto fica por cima do canvas
  const area = canvas.parentElement;
  const posicao = (e) => {
    const r = canvas.getBoundingClientRect();
    ponteiro.px = e.clientX - r.left; ponteiro.py = e.clientY - r.top;
    ponteiro.alvoX = limitar(ponteiro.px / r.width, 0, 1); ponteiro.alvoY = limitar(ponteiro.py / r.height, 0, 1);
  };
  area.addEventListener('pointermove', (e) => { posicao(e); cena.aoMover?.(ponteiro, w, h); });
  area.addEventListener('pointerleave', () => { ponteiro.alvoX = .5; ponteiro.alvoY = .5; ponteiro.px = ponteiro.py = -999; });
  area.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button, input, label, summary')) return; // não atrapalha links e botões
    posicao(e); cena.aoClicar?.(ponteiro, w, h);
  });

  medir();
}

/* Transição dia/noite: faz "n" deslizar até "alvo". Usada pelas duas cenas. */
function criarPeriodo(inicial) {
  const est = { n: inicial, alvo: inicial };
  return {
    est,
    definir(p, instantaneo) { est.alvo = p === 'noite' ? 1 : 0; if (instantaneo) est.n = est.alvo; },
    avancar(dt) {
      est.n += (est.alvo - est.n) * Math.min(1, dt * 3.2);
      if (Math.abs(est.alvo - est.n) < .004) est.n = est.alvo;
      return est.n;
    }
  };
}


/* ---------- 3. CENA DO HERO: Brasília de dia ou ao entardecer ----------
   Camadas (de trás para a frente): céu → estrelas → sol → nuvens → Esplanada →
   Congresso/Catedral/Torre → gramado → postes → rua → patinetes → ponteiro.
   Cada camada se move um pouco diferente com o mouse = efeito de profundidade (parallax). */
function cenaHero() {
  const hexAcento = corCss('--accent') || '#ffb81c';
  const acento = hexRgb(hexAcento);
  const particulas = criarParticulas();
  const periodo = criarPeriodo(1);                 // começa no ENTARDECER (n = 1)
  const estrelas = Array.from({ length: 120 }, (_, i) => ({ x: pseudo(i), y: pseudo(i + 200) * .5, v: 1 + pseudo(i + 400) * 2.5, f: pseudo(i + 600) * 6 }));
  const cirros = Array.from({ length: 9 }, (_, i) => ({ x: pseudo(i + 9), y: .06 + pseudo(i + 19) * .55, s: 3 + pseudo(i + 29) * 6, larg: 220 + pseudo(i + 39) * 300, esp: 6 + pseudo(i + 49) * 9 }));
  const ipes = Array.from({ length: 10 }, (_, i) => ({ x: .03 + i * .105 + pseudo(i + 5) * .05, k: .55 + pseudo(i + 15) * .6 }));

  const faixas = [{ y: .895, k: .62 }, { y: .93, k: .8 }, { y: .975, k: 1 }];
  const pilotos = Array.from({ length: 6 }, (_, i) => ({ faixa: i % 3, x: pseudo(i + 50) * 1.2, vel: 90 + pseudo(i + 60) * 110, espera: 0 }));

  let u = 1, rolagem = 0, impulso = 0;

  // gradiente horizontal (luz de um lado, sombra do outro) para dar volume às formas de concreto
  const volume = (ctx, x0, x1, luz, sombra) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, luz); g.addColorStop(.55, luz); g.addColorStop(1, sombra); return g; };

  function monumentos(ctx, w, hor, par, t, n) {
    const luz = mix('#f7f2e6', '#0d1230', n);
    const sombra = mix('#bdb6a6', '#05071c', n);
    const contorno = mix('#ffffff', '#ff9a5a', n, .0);

    // — Hills do Planalto ao fundo (névoa azulada)
    ctx.save(); ctx.translate(par * -6 * u, 0);
    ctx.fillStyle = mix('#8fb1da', '#43306f', n, .85);
    ctx.beginPath(); ctx.moveTo(-20, hor);
    for (let x = -20; x <= w + 20; x += 24) ctx.lineTo(x, hor - (22 + Math.sin(x * .004 + 1) * 14 + Math.sin(x * .011) * 6) * u);
    ctx.lineTo(w + 20, hor); ctx.fill();
    ctx.restore();

    // — Esplanada dos Ministérios (fileira de blocos em perspectiva)
    ctx.save(); ctx.translate(par * -12 * u, 0);
    const bloco = 30 * u;
    for (let x = w * .26, i = 0; x < w * 1.06; x += bloco + 5 * u, i++) {
      const alt = (16 + pseudo(i * 3.1) * 14) * u;
      ctx.fillStyle = mix('#cddaeb', '#2d2663', n); ctx.fillRect(x, hor - alt, bloco, alt + 2);
      ctx.fillStyle = mix('#9fb3cf', '#1b1650', n); ctx.fillRect(x, hor - alt * .35, bloco, alt * .35 + 2);
      if (n > .05) { ctx.fillStyle = `rgba(255,214,130,${.45 * n})`; for (let j = 0; j < 4; j++) ctx.fillRect(x + 4 * u + j * 6.5 * u, hor - alt * .75, 2.2 * u, 2.2 * u); }
    }
    ctx.restore();

    ctx.save(); ctx.translate(par * -24 * u, 0);

    // — Museu Nacional (cúpula)
    const mx = w * .385;
    let g = ctx.createRadialGradient(mx - 14 * u, hor - 22 * u, 4 * u, mx, hor, 44 * u);
    g.addColorStop(0, luz); g.addColorStop(1, sombra);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(mx, hor, 44 * u, 30 * u, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = sombra; ctx.fillRect(mx - 44 * u, hor - 2 * u, 88 * u, 3 * u);
    ctx.fillStyle = luz; ctx.beginPath(); ctx.moveTo(mx + 30 * u, hor); ctx.lineTo(mx + 78 * u, hor - 3 * u); ctx.lineTo(mx + 78 * u, hor); ctx.fill();   // rampa

    // — Catedral Metropolitana: coroa de 16 nervuras com vidro iluminado
    const cc = w * .52, ch = 86 * u;
    if (n > .02) {
      g = ctx.createLinearGradient(0, hor - ch, 0, hor);
      g.addColorStop(0, `rgba(255,236,190,${.6 * n})`); g.addColorStop(1, `rgba(255,170,90,${.25 * n})`);
      ctx.fillStyle = g; ctx.beginPath();
      ctx.moveTo(cc - 34 * u, hor); ctx.quadraticCurveTo(cc - 14 * u, hor - ch * .5, cc - 50 * u, hor - ch);
      ctx.lineTo(cc + 50 * u, hor - ch); ctx.quadraticCurveTo(cc + 14 * u, hor - ch * .5, cc + 34 * u, hor); ctx.fill();
    }
    ctx.strokeStyle = luz; ctx.lineWidth = 2.4 * u; ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const f = i / 15 * 2 - 1;
      ctx.beginPath(); ctx.moveTo(cc + f * 34 * u, hor); ctx.quadraticCurveTo(cc + f * 13 * u, hor - ch * .5, cc + f * 50 * u, hor - ch); ctx.stroke();
    }
    ctx.fillStyle = luz; ctx.beginPath(); ctx.ellipse(cc, hor - ch, 50 * u, 6 * u, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = sombra; ctx.beginPath(); ctx.ellipse(cc, hor, 38 * u, 5 * u, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = luz; ctx.fillRect(cc - 70 * u, hor - 60 * u, 2.5 * u, 60 * u); ctx.fillRect(cc - 63 * u, hor - 60 * u, 2.5 * u, 60 * u); // campanário

    // — Congresso Nacional
    const cx = w * .72;
    ctx.fillStyle = luz; ctx.fillRect(cx - 170 * u, hor - 13 * u, 340 * u, 14 * u);
    ctx.fillStyle = sombra; ctx.fillRect(cx - 185 * u, hor, 370 * u, 3 * u);
    // duas torres com face iluminada e face em sombra
    for (const dx of [-27, 5]) {
      ctx.fillStyle = luz; ctx.fillRect(cx + dx * u, hor - 138 * u, 16 * u, 126 * u);
      ctx.fillStyle = sombra; ctx.fillRect(cx + (dx + 16) * u, hor - 138 * u, 6 * u, 126 * u);
    }
    ctx.fillStyle = luz; ctx.fillRect(cx - 27 * u, hor - 98 * u, 54 * u, 5 * u); ctx.fillRect(cx - 27 * u, hor - 60 * u, 54 * u, 4 * u);
    // cúpula (Senado) e tigela (Câmara)
    ctx.fillStyle = volume(ctx, cx - 150 * u, cx - 60 * u, luz, sombra);
    ctx.beginPath(); ctx.arc(cx - 105 * u, hor - 13 * u, 45 * u, Math.PI, 0); ctx.fill();
    ctx.fillStyle = volume(ctx, cx + 60 * u, cx + 150 * u, luz, sombra);
    ctx.beginPath(); ctx.arc(cx + 105 * u, hor - 50 * u, 45 * u, 0, Math.PI); ctx.fill();
    ctx.fillStyle = luz; ctx.fillRect(cx + 56 * u, hor - 53 * u, 98 * u, 4 * u);

    // janelas acesas (entardecer)
    if (n > .02) {
      ctx.fillStyle = '#ffd98a';
      for (let i = 0; i < 22; i++) {
        ctx.globalAlpha = n * (.3 + .6 * Math.abs(Math.sin(t * .6 + i * 1.9)));
        ctx.fillRect(cx + (i % 2 ? 7 : -25) * u + (i % 3) * 4 * u, hor - (126 - Math.floor(i / 2) * 10.5) * u, 2.6 * u, 3.4 * u);
      }
      ctx.globalAlpha = 1;
    }

    // — Torre de TV
    const tx = w * .93, th = 200 * u;
    ctx.fillStyle = luz; ctx.strokeStyle = luz;
    ctx.beginPath(); ctx.moveTo(tx - 4 * u, hor); ctx.lineTo(tx - 1.2 * u, hor - th * .6); ctx.lineTo(tx + 1.2 * u, hor - th * .6); ctx.lineTo(tx + 4 * u, hor); ctx.fill();
    ctx.lineWidth = 2.2 * u;
    ctx.beginPath(); ctx.moveTo(tx - 22 * u, hor); ctx.lineTo(tx - 3 * u, hor - th * .36); ctx.moveTo(tx + 22 * u, hor); ctx.lineTo(tx + 3 * u, hor - th * .36); ctx.stroke();
    ctx.fillRect(tx - 1.2 * u, hor - th, 2.4 * u, th * .42);
    ctx.fillRect(tx - 26 * u, hor - th * .38, 52 * u, 6 * u);
    ctx.beginPath(); ctx.moveTo(tx - 32 * u, hor - th * .38); ctx.lineTo(tx + 32 * u, hor - th * .38); ctx.lineTo(tx + 22 * u, hor - th * .32); ctx.lineTo(tx - 22 * u, hor - th * .32); ctx.fill();
    ctx.fillStyle = Math.sin(t * 3) > 0 ? '#ff4d4d' : mix('#d09a9a', '#6a1b2a', n);
    ctx.beginPath(); ctx.arc(tx, hor - th - 2 * u, 3 * u, 0, 6.3); ctx.fill();
    ctx.restore();
  }

  function ipeArvore(ctx, x, y, k, n, t) {
    ctx.strokeStyle = mix('#3a2a24', '#120d1f', n); ctx.lineWidth = 3 * k * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 1 * u, y - 24 * k * u); ctx.moveTo(x - 1 * u, y - 18 * k * u); ctx.lineTo(x - 9 * k * u, y - 30 * k * u); ctx.moveTo(x - 1 * u, y - 18 * k * u); ctx.lineTo(x + 8 * k * u, y - 29 * k * u); ctx.stroke();
    const claro = mix('#ffd24a', '#e0a23a', n), medio = mix('#ffb81c', '#c98414', n);
    const bolas = [[0, -34, 11], [-10, -29, 9], [9, -28, 9.5], [-4, -40, 8], [6, -38, 7.5], [-15, -22, 6], [14, -22, 6.5]];
    bolas.forEach(([bx, by, r], i) => { ctx.fillStyle = i % 2 ? claro : medio; ctx.globalAlpha = .94; ctx.beginPath(); ctx.arc(x + bx * k * u, y + by * k * u, r * k * u, 0, 6.3); ctx.fill(); });
    ctx.globalAlpha = 1;
  }

  return {
    medir(w, h) { u = limitar(Math.min(w / 1100, h / 680), .5, 1.25); },
    periodo: periodo.definir,
    aoMover(p) { if (Math.random() < .35) particulas.emitir(p.px, p.py, 1, rgba(acento), .5); },
    aoClicar(p) { impulso = 1; particulas.emitir(p.px, p.py, 26, rgba(acento), 1.6); },

    desenhar(ctx, w, h, t, dt, p) {
      const n = periodo.avancar(dt);
      const hor = h * .70, par = p.x - .5;
      impulso = Math.max(0, impulso - dt * .55);
      rolagem += (70 + impulso * 420) * u * dt;
      const vel = 1 + impulso * 2.4;

      // Céu: azul profundo do Planalto (dia) ↔ entardecer do Cerrado
      const diaCeu = ['#0d3b9e', '#2f6fd0', '#6aa5e4', '#b4d3ee', '#f1e4c6'];
      const noiteCeu = ['#0b1233', '#27286b', '#7a3f7e', '#e0704f', '#ffbf5e'];
      let g = ctx.createLinearGradient(0, 0, 0, hor);
      [0, .4, .7, .9, 1].forEach((pos, i) => g.addColorStop(pos, mix(diaCeu[i], noiteCeu[i], n)));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, hor + 1);

      // Estrelas (primeiras do entardecer)
      if (n > .3) {
        ctx.fillStyle = '#fff';
        for (const s of estrelas) { ctx.globalAlpha = (n - .3) * (.2 + .7 * Math.abs(Math.sin(t * s.v * .5 + s.f))) * (1 - s.y / .55) * .9; ctx.fillRect(s.x * w + par * -6, s.y * hor, 1.3, 1.3); }
        ctx.globalAlpha = 1;
      }

      // Sol: alto e branco de dia; baixo e dourado ao entardecer (atrás da Esplanada)
      const sx = lerp(w * .82, w * .745, n) + par * -30 * u;
      const sy = lerp(hor * .26, hor - 34 * u, n);
      const raio = lerp(30, 62, n) * u;
      g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 420 * u);
      g.addColorStop(0, mix('#ffffff', '#ffd98a', n, lerp(.75, .8, n))); g.addColorStop(.25, mix('#fff3c4', '#ff9d58', n, lerp(.3, .45, n))); g.addColorStop(1, mix('#fff3c4', '#ff7a4a', n, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, hor);
      g = ctx.createLinearGradient(0, sy - raio, 0, sy + raio);
      g.addColorStop(0, mix('#ffffff', '#fff1bd', n)); g.addColorStop(1, mix('#fff3c4', '#ffb15a', n));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, raio, 0, 6.3); ctx.fill();

      // Cirros: faixas finas e macias, brancas de dia e rosa-alaranjadas ao entardecer
      for (const c of cirros) {
        const larg = c.larg * u, volta = w + larg * 2;
        const x = ((c.x * volta + t * c.s * u) % volta) - larg + par * -14 * u;
        const y = c.y * hor;
        ctx.save(); ctx.translate(x + larg * .5, y); ctx.scale(1, c.esp * u / larg * 1.0);
        g = ctx.createRadialGradient(0, 0, 0, 0, 0, larg * .55);
        g.addColorStop(0, mix('#ffffff', '#ffb98f', n, lerp(.55, .5, n))); g.addColorStop(1, mix('#ffffff', '#ffb98f', n, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, larg * .55, 0, 6.3); ctx.fill();
        ctx.restore();
      }

      monumentos(ctx, w, hor, par, t, n);

      // Gramado do Cerrado: verde-oliva dourado de dia; azul-noite ao entardecer
      const dg = ['#bcc78a', '#9bab6b', '#7d8f50'], ng = ['#2a2850', '#171a3d', '#0a0d26'];
      g = ctx.createLinearGradient(0, hor, 0, h);
      [0, .35, 1].forEach((pos, i) => g.addColorStop(pos, mix(dg[i], ng[i], n)));
      ctx.fillStyle = g; ctx.fillRect(0, hor, w, h - hor);
      g = ctx.createLinearGradient(0, hor - 4, 0, hor + 50 * u);
      g.addColorStop(0, `rgba(255,${Math.round(lerp(240, 150, n))},${Math.round(lerp(190, 80, n))},${lerp(.28, .55, n)})`); g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = g; ctx.fillRect(0, hor - 4, w, 54 * u);

      // Ipês floridos ao longo do gramado
      ctx.save(); ctx.translate(par * -34 * u, 0);
      for (const ip of ipes) ipeArvore(ctx, ip.x * w, hor + 12 * u + ip.k * 10 * u, ip.k * 1.2, n, t);
      ctx.restore();

      // Postes de luz
      const passo = 300 * u, total = Math.ceil(w / passo + 2) * passo;
      const baseRua = h * .86;
      for (let i = 0; i < Math.ceil(w / passo) + 2; i++) {
        const x = ((i * passo - rolagem * .55 * vel) % total + total) % total - passo * .5;
        ctx.strokeStyle = mix('#7d8da1', '#2a3260', n); ctx.lineWidth = 2.6 * u;
        ctx.beginPath(); ctx.moveTo(x, baseRua); ctx.lineTo(x, baseRua - 98 * u); ctx.lineTo(x + 16 * u, baseRua - 104 * u); ctx.stroke();
        if (n > .02) {
          g = ctx.createRadialGradient(x + 18 * u, baseRua - 102 * u, 0, x + 18 * u, baseRua - 102 * u, 74 * u);
          g.addColorStop(0, `rgba(255,205,110,${.5 * n})`); g.addColorStop(1, 'rgba(255,205,110,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + 18 * u, baseRua - 102 * u, 74 * u, 0, 6.3); ctx.fill();
        }
        ctx.fillStyle = mix('#dfe5ee', '#ffe9a8', n); ctx.beginPath(); ctx.arc(x + 18 * u, baseRua - 102 * u, 2.8 * u, 0, 6.3); ctx.fill();
      }

      // Ciclovia
      ctx.fillStyle = mix('#363f58', '#0d1430', n); ctx.fillRect(0, baseRua, w, h - baseRua);
      ctx.fillStyle = rgba(acento, .85); ctx.fillRect(0, baseRua, w, 2.5 * u);
      const tracoL = 46 * u, tracoP = 96 * u, yTraco = h * .915;
      ctx.fillStyle = mix('#ffffff', hexAcento, n, .8);
      for (let x = -((rolagem * vel) % tracoP); x < w; x += tracoP) ctx.fillRect(x, yTraco, tracoL, 3 * u);

      // Patinetes (silhuetas contra a luz)
      const corPiloto = mix('#0a1633', '#04061a', n);
      for (const pi of [...pilotos].sort((a, b) => a.faixa - b.faixa)) {
        const f = faixas[pi.faixa], k = f.k * u * .95;
        if (pi.espera > 0) { pi.espera -= dt; continue; }
        pi.x += (pi.vel * u * (1 + impulso * 1.8) * dt) / w;
        if (pi.x > 1.15) { pi.x = -.15; pi.espera = Math.random() * 2; pi.vel = 90 + Math.random() * 110; }
        const px = pi.x * w, py = h * f.y;
        const comp = (110 + impulso * 220) * k;
        const rastro = ctx.createLinearGradient(px - comp, 0, px, 0);
        rastro.addColorStop(0, rgba(acento, 0)); rastro.addColorStop(1, rgba(acento, lerp(.3, .6, n)));
        ctx.fillStyle = rastro; ctx.fillRect(px - comp, py - 11 * k, comp, 3 * k);
        if (impulso > .2 && Math.random() < .35) particulas.emitir(px - 20 * k, py - 8 * k, 1, rgba(acento), .6);
        desenharPatinete(ctx, px, py, k, corPiloto, '#ffe9a8', 1, hexAcento, n);
      }

      if (p.px > -900) {
        g = ctx.createRadialGradient(p.px, p.py, 0, p.px, p.py, 140);
        g.addColorStop(0, rgba(acento, lerp(.12, .2, n))); g.addColorStop(1, rgba(acento, 0));
        ctx.fillStyle = g; ctx.fillRect(p.px - 140, p.py - 140, 280, 280);
      }
      particulas.atualizarEDesenhar(ctx, dt);
    }
  };
}


/* ---------- 4. CENA DA PONTE JK ----------
   Três arcos de aço, reflexo na água, patinetes cruzando e ondas ao tocar.
   De noite: arcos iluminados com luz que "corre". De dia: céu azul e água turquesa. */
function cenaPonte() {
  const hexAcento = corCss('--accent') || '#ffb81c';
  const acento = hexRgb(hexAcento);
  const periodo = criarPeriodo(1);                 // começa de NOITE
  const estrelas = Array.from({ length: 70 }, (_, i) => ({ x: pseudo(i + 3), y: pseudo(i + 83) * .5, v: 1 + pseudo(i + 123) * 2, f: pseudo(i + 163) * 6 }));
  const luzesMargem = Array.from({ length: 46 }, (_, i) => ({ x: pseudo(i + 7), dy: pseudo(i + 77) * 10, f: pseudo(i + 99) * 6 }));
  const reflexos = Array.from({ length: 34 }, (_, i) => ({ x: pseudo(i + 11), y: pseudo(i + 55), l: 18 + pseudo(i + 91) * 60, v: .4 + pseudo(i + 131) }));
  const ondas = [];
  const pilotos = Array.from({ length: 5 }, (_, i) => ({ x: i / 5 + pseudo(i + 71) * .08, dir: i % 2 ? -1 : 1, vel: 50 + pseudo(i + 81) * 40 }));
  const nuvens = Array.from({ length: 4 }, (_, i) => ({ x: pseudo(i + 21), y: .08 + pseudo(i + 31) * .25, l: 90 + pseudo(i + 41) * 90, s: 4 + pseudo(i + 51) * 5 }));
  let u = 1;

  const tracarArco = (ctx, x0, x1, deck, altura) => { ctx.beginPath(); ctx.moveTo(x0, deck); ctx.quadraticCurveTo((x0 + x1) / 2, deck - altura * 2, x1, deck); };

  function ponte(ctx, w, deck, altura, t, alpha, refletido, n) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = mix('#eef4fa', '#9aa7e0', n); ctx.fillRect(-4, deck - 3 * u, w + 8, 6 * u);   // tabuleiro
    for (let i = 0; i < 3; i++) {
      const x0 = w * (-.04 + .33 * i), x1 = w * (.37 + .33 * i), meio = (x0 + x1) / 2;
      // pendurais (cabos verticais)
      ctx.strokeStyle = mix('#ffffff', '#c9d2ff', n, lerp(.85, .55, n)); ctx.lineWidth = 1.2;
      for (let k = 1; k < 16; k++) {
        const s = k / 16, x = (1 - s) * (1 - s) * x0 + 2 * (1 - s) * s * meio + s * s * x1;
        const y = (1 - s) * (1 - s) * deck + 2 * (1 - s) * s * (deck - altura * 2) + s * s * deck;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, deck); ctx.stroke();
      }
      // arco de aço: de dia leva um contorno azul para destacar do céu claro
      ctx.lineCap = 'round';
      if (n < .98) { ctx.strokeStyle = rgba([60, 110, 160], .55 * (1 - n)); ctx.lineWidth = 7.5 * u; tracarArco(ctx, x0, x1, deck, altura); ctx.stroke(); }
      ctx.strokeStyle = mix('#ffffff', '#c9d2ff', n); ctx.lineWidth = 4.5 * u;
      tracarArco(ctx, x0, x1, deck, altura); ctx.stroke();
      // luz que corre pelo arco (visível à noite)
      if (n > .02) {
        ctx.globalAlpha = alpha * n;
        ctx.strokeStyle = hexAcento; ctx.lineWidth = 3 * u; ctx.setLineDash([26 * u, 46 * u]);
        ctx.lineDashOffset = -t * 60 * u * (i % 2 ? -1 : 1);
        if (!refletido) { ctx.shadowColor = hexAcento; ctx.shadowBlur = 14; }
        tracarArco(ctx, x0, x1, deck, altura); ctx.stroke();
        ctx.shadowBlur = 0; ctx.setLineDash([]); ctx.globalAlpha = alpha;
      }
    }
    ctx.restore();
  }

  return {
    medir(w, h) { u = limitar(Math.min(w / 700, h / 500), .55, 1.3); },
    periodo: periodo.definir,
    aoMover(p, w, h) { if (p.py > h * .62 && Math.random() < .12) ondas.push({ x: p.px, y: p.py, r: 2, v: 1 }); },
    aoClicar(p, w, h) { if (p.py > h * .6) ondas.push({ x: p.px, y: p.py, r: 2, v: 1.4 }, { x: p.px, y: p.py, r: -14, v: 1.4 }); },

    desenhar(ctx, w, h, t, dt, p) {
      const n = periodo.avancar(dt);
      const par = p.x - .5, agua = h * .6, deck = h * .56, altura = h * .34;

      // Céu: azul de dia, "hora azul" à noite
      let g = ctx.createLinearGradient(0, 0, 0, agua);
      const dCeu = ['#2a62d6', '#78a9ee', '#cfe2f8'], nCeu = ['#050914', '#1c2150', '#b4547c'];
      [0, .55, 1].forEach((pos, i) => g.addColorStop(pos, mix(dCeu[i], nCeu[i], n)));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, agua + 1);

      if (n > .02) {
        ctx.fillStyle = '#fff';
        for (const s of estrelas) { ctx.globalAlpha = n * (.2 + .8 * Math.abs(Math.sin(t * s.v * .5 + s.f))) * .85; ctx.fillRect(s.x * w + par * -8, s.y * agua, 1.4, 1.4); }
        ctx.globalAlpha = 1;
      }
      // Nuvens (de dia)
      if (n < .98) {
        ctx.fillStyle = '#fff'; ctx.globalAlpha = .85 * (1 - n);
        for (const c of nuvens) {
          const l = c.l * u, volta = w + l * 2, x = ((c.x * volta + t * c.s * u) % volta) - l;
          for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(x + i * l * .28, c.y * agua + (i % 2) * 5 * u, l * (.34 - i * .05), 10 * u, 0, 0, 6.3); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
      }

      // Sol (dia) / Lua (noite)
      const lx = w * .82 + par * -18, ly = h * .17;
      g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 90 * u);
      g.addColorStop(0, mix('#fff7c2', '#fff5d2', n, lerp(.7, .5, n))); g.addColorStop(1, mix('#fff7c2', '#fff5d2', n, 0));
      ctx.fillStyle = g; ctx.fillRect(lx - 100 * u, ly - 100 * u, 200 * u, 200 * u);
      ctx.fillStyle = mix('#ffe36b', '#fff6d6', n); ctx.beginPath(); ctx.arc(lx, ly, lerp(22, 18, n) * u, 0, 6.3); ctx.fill();

      // Margem distante (Lago Sul): verde de dia, silhueta com luzinhas à noite
      ctx.fillStyle = mix('#a2b476', '#0a0e24', n);
      ctx.beginPath(); ctx.moveTo(0, agua);
      for (let x = 0; x <= w; x += 20) ctx.lineTo(x, agua - (8 + Math.sin(x * .02) * 4 + pseudo(x) * 3) * u);
      ctx.lineTo(w, agua); ctx.fill();
      if (n > .02) for (const l of luzesMargem) { ctx.fillStyle = `rgba(255,214,130,${n * (.4 + .5 * Math.abs(Math.sin(t * .6 + l.f)))})`; ctx.fillRect(l.x * w, agua - 3 * u - l.dy * .4 * u, 1.8, 1.8); }

      // Água
      g = ctx.createLinearGradient(0, agua, 0, h);
      const dAg = ['#5aa8e8', '#2f7fcf', '#1b53a3'], nAg = ['#34457f', '#14204a', '#070b1d'];
      [0, .4, 1].forEach((pos, i) => g.addColorStop(pos, mix(dAg[i], nAg[i], n)));
      ctx.fillStyle = g; ctx.fillRect(0, agua, w, h - agua);

      // Reflexo da ponte (espelhado, mais fraco)
      ctx.save();
      ctx.beginPath(); ctx.rect(0, agua, w, h - agua); ctx.clip();
      ctx.translate(0, agua * 2 + 2); ctx.scale(1, -1);
      ponte(ctx, w, deck, altura, t, .28, true, n);
      ctx.restore();

      // Brilhos horizontais da água
      for (const r of reflexos) {
        const y = agua + 6 + r.y * (h - agua - 8), x = ((r.x * w + t * 8 * r.v) % (w + 80)) - 40;
        ctx.fillStyle = mix('#ffffff', '#ffbe8c', n, (.14 + .18 * Math.abs(Math.sin(t * r.v + r.x * 9))) * (1 - r.y * .7));
        ctx.fillRect(x, y, r.l * u, 1.4);
      }

      // Ondas do toque/mouse
      for (let i = ondas.length - 1; i >= 0; i--) {
        const o = ondas[i];
        o.r += 70 * o.v * dt; o.v -= dt * .45;
        if (o.v <= 0) { ondas.splice(i, 1); continue; }
        ctx.strokeStyle = mix('#ffffff', '#ffdc96', n, Math.min(1, o.v) * .6); ctx.lineWidth = 1.6;
        if (o.r > 0) { ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r * 1.6, o.r * .5, 0, 0, 6.3); ctx.stroke(); }
      }

      // Ponte de verdade (por cima da água) + patinetes no tabuleiro
      ponte(ctx, w, deck, altura, t, 1, false, n);
      const corPiloto = mix('#0a1633', '#e8ecff', n);
      for (const pi of pilotos) {
        pi.x += (pi.dir * pi.vel * u * dt) / w;
        if (pi.x > 1.1) pi.x = -.1;
        if (pi.x < -.1) pi.x = 1.1;
        desenharPatinete(ctx, pi.x * w, deck - 3 * u, .62 * u, corPiloto, '#ffe9a8', pi.dir, hexAcento, n);
      }
    }
  };
}


/* ---------- 5. CENA DA REDE: rotas com pulsos de luz (fundo do download) ----------
   Malha de estações ligadas por linhas; pontos de luz viajam pelas rotas.
   Perto do ponteiro, as estações acendem. */
function cenaRede() {
  const acento = hexRgb(corCss('--accent') || '#ffb81c');
  let nos = [], arestas = [], pulsos = [], passo = 90;

  function montar(w, h) {
    passo = w < 600 ? 64 : 92;
    const cols = Math.ceil(w / passo) + 1, lin = Math.ceil(h / passo) + 1;
    nos = []; arestas = [];
    for (let j = 0; j < lin; j++) for (let i = 0; i < cols; i++) {
      nos.push({ x: i * passo + (pseudo(i * 7 + j * 13) - .5) * passo * .35, y: j * passo + (pseudo(i * 11 + j * 5) - .5) * passo * .35, i, j, f: pseudo(i + j * 31) * 6 });
    }
    const at = (i, j) => (i < cols && j < lin ? j * cols + i : -1);
    nos.forEach((n, idx) => {
      const d = at(n.i + 1, n.j), b = at(n.i, n.j + 1);
      if (d >= 0 && pseudo(idx * 3.3) > .35) arestas.push([idx, d]);
      if (b >= 0 && pseudo(idx * 5.7) > .45) arestas.push([idx, b]);
    });
    pulsos = Array.from({ length: Math.min(26, Math.ceil(arestas.length / 7)) }, (_, i) => novoPulso(i));
  }
  function novoPulso(sem) {
    const a = arestas[Math.floor(pseudo(sem * 9.1 + Math.random()) * arestas.length)] || arestas[0];
    return { a, s: Math.random(), v: .15 + Math.random() * .3, rev: Math.random() < .5 };
  }

  return {
    medir(w, h) { montar(w, h); },
    desenhar(ctx, w, h, t, dt, p) {
      ctx.clearRect(0, 0, w, h);
      if (!arestas.length) return;

      ctx.strokeStyle = 'rgba(160,200,255,.13)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (const [a, b] of arestas) { ctx.moveTo(nos[a].x, nos[a].y); ctx.lineTo(nos[b].x, nos[b].y); }
      ctx.stroke();

      for (const n of nos) {   // estações acendem perto do ponteiro
        const perto = limitar(1 - Math.hypot(n.x - p.px, n.y - p.py) / 170, 0, 1);
        ctx.fillStyle = rgba(acento, .16 + .12 * Math.sin(t + n.f) + perto * .8);
        ctx.beginPath(); ctx.arc(n.x, n.y, 1.8 + perto * 3.2, 0, 6.3); ctx.fill();
      }

      for (let i = 0; i < pulsos.length; i++) {   // pulsos viajando pelas rotas
        const q = pulsos[i];
        q.s += q.v * dt;
        if (q.s >= 1) { pulsos[i] = novoPulso(i + t); continue; }
        const A = nos[q.a[q.rev ? 1 : 0]], B = nos[q.a[q.rev ? 0 : 1]];
        const x = A.x + (B.x - A.x) * q.s, y = A.y + (B.y - A.y) * q.s;
        const x2 = A.x + (B.x - A.x) * Math.max(0, q.s - .25), y2 = A.y + (B.y - A.y) * Math.max(0, q.s - .25);
        const g = ctx.createLinearGradient(x2, y2, x, y);
        g.addColorStop(0, rgba(acento, 0)); g.addColorStop(1, rgba(acento, .9));
        ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = '#fff4d1'; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.3); ctx.fill();
      }
    }
  };
}


/* ---------- Liga cada cena ao seu <canvas> (se ele existir na página) ---------- */
[['cenaHero', cenaHero], ['cenaPonte', cenaPonte], ['cenaRede', cenaRede]].forEach(([id, fabrica]) => {
  const canvas = document.getElementById(id);
  if (canvas) criarCena(canvas, fabrica());
});

})();
