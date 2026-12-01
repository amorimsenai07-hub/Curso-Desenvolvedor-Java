/* =========================================================
   BSB JET — script.js  (comportamento da página)
   O arquivo está dividido em 7 blocos independentes.
   Cada bloco = uma funcionalidade:

   1. Menu do celular  (1b: seletor dia/noite)
   2. Estações de Brasília (dados + lista + mapa + busca + localização)
   3. Simulador de preço
   4. Janelas (modais) e checklist
   5. Velocímetro interativo (segurança)
   6. Download do app (detecta iPhone/Android)
   7. Contadores e animação de entrada ao rolar

   As animações de fundo ficam em outro arquivo: fundos.js.

   Dica para explicar: "os dados ficam separados da tela".
   A lista de estações (bloco 2) é a ÚNICA fonte de verdade;
   a lista lateral, os pins e as distâncias saem dela.
   ========================================================= */

'use strict';

/* Atalhos para não repetir document.querySelector toda hora */
const $  = (seletor, raiz = document) => raiz.querySelector(seletor);
const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];

/* Respeita quem desativou animações no sistema operacional */
const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


/* =========================================================
   1. MENU DO CELULAR
   O botão alterna a classe .is-open (o CSS mostra/esconde a lista)
   e atualiza aria-expanded para leitores de tela.
   ========================================================= */
(function iniciarMenu() {
  const botao = $('#menuBtn');
  const lista = $('#menuLista');

  function definir(aberto) {
    lista.classList.toggle('is-open', aberto);
    botao.setAttribute('aria-expanded', String(aberto));
    botao.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    $('use', botao).setAttribute('href', aberto ? '#i-close' : '#i-menu');
  }

  botao.addEventListener('click', () => definir(!lista.classList.contains('is-open')));
  lista.addEventListener('click', (e) => { if (e.target.closest('a')) definir(false); }); // fecha ao escolher um link
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') definir(false); });
})();


/* =========================================================
   1b. SELETOR DIA / NOITE
   Cada seletor (.periodo) controla UMA animação (data-cena = id do canvas).
   O botão avisa o canvas com um evento personalizado ("bsb:periodo"); o fundos.js
   escuta e faz a transição suave de cores. No hero também trocamos o
   data-periodo da seção, e o CSS inverte as cores dos textos.
   ========================================================= */
(function iniciarPeriodo() {
  $$('.periodo').forEach((grupo) => {
    const canvas = document.getElementById(grupo.dataset.cena);
    const secao = grupo.closest('.hero');
    $$('button', grupo).forEach((botao) => {
      botao.addEventListener('click', () => {
        const periodo = botao.dataset.periodo;               // "dia" ou "noite"
        $$('button', grupo).forEach((b) => b.setAttribute('aria-pressed', String(b === botao)));
        if (secao) secao.dataset.periodo = periodo;
        canvas?.dispatchEvent(new CustomEvent('bsb:periodo', { detail: periodo }));
      });
    });
  });
})();


/* =========================================================
   2. ESTAÇÕES DE BRASÍLIA
   ---------------------------------------------------------
   a) DADOS      → o array "estacoes" (com latitude/longitude reais aproximadas)
   b) MAPA       → converte lat/lng em posição (%) dentro do desenho
   c) ESTADO     → qual estação está selecionada, qual é a busca
   d) DESENHO    → renderizar() cria lista e pins
   e) EVENTOS    → clique, busca e geolocalização
   ========================================================= */
(function iniciarEstacoes() {

  /* ---- a) DADOS ----
     Coordenadas aproximadas, só para demonstração.
     "patinetes" = quantos estão livres agora (valor de exemplo). */
  const estacoes = [
    { id: 'rodoviaria', nome: 'Rodoviária do Plano Piloto',   area: 'Plano Piloto',        patinetes: 14, lat: -15.7945, lng: -47.8828 },
    { id: 'congresso',  nome: 'Esplanada — Congresso Nacional', area: 'Esplanada dos Ministérios', patinetes: 19, lat: -15.7997, lng: -47.8645 },
    { id: 'torre',      nome: 'Torre de TV — Feira da Torre', area: 'Eixo Monumental',     patinetes: 9,  lat: -15.7900, lng: -47.8928 },
    { id: 'parque',     nome: 'Parque da Cidade',             area: 'Parque da Cidade',    patinetes: 11, lat: -15.8008, lng: -47.9038 },
    { id: 'igrejinha',  nome: 'Asa Sul — Igrejinha (307/308)', area: 'Asa Sul',            patinetes: 7,  lat: -15.8135, lng: -47.9068 },
    { id: 'pontao',     nome: 'Pontão do Lago Sul',           area: 'Lago Sul',            patinetes: 6,  lat: -15.8262, lng: -47.8738 },
    { id: 'ponte',      nome: 'Ponte JK — Lago Paranoá',      area: 'Lago Paranoá',        patinetes: 4,  lat: -15.8285, lng: -47.8365 }
  ];

  /* ---- b) MAPA ----
     O desenho do mapa cobre este retângulo geográfico.
     Regra de três: posição% = (valor - início) / (fim - início) × 100 */
  const AREA = { latNorte: -15.775, latSul: -15.845, lngOeste: -47.94, lngLeste: -47.82 };
  const paraMapa = (lat, lng) => ({
    x: limitarPct(((lng - AREA.lngOeste) / (AREA.lngLeste - AREA.lngOeste)) * 100),
    y: limitarPct(((AREA.latNorte - lat) / (AREA.latNorte - AREA.latSul)) * 100)
  });
  function limitarPct(v) { return Math.min(96, Math.max(4, v)); }

  // Posição de partida do usuário (Setor Comercial Sul). Muda se ele permitir a localização.
  const usuario = { lat: -15.7975, lng: -47.8915 };

  /* ---- c) ESTADO ---- */
  const estado = {
    busca: '',          // texto digitado
    selecionada: null   // id da estação clicada
  };

  const elLista  = $('#listaEstacoes');
  const elPins   = $('#pins');
  const elBusca  = $('#busca');
  const elStatus = $('#status');
  const elUser   = $('#posicaoUsuario');
  const btnGps   = $('#btnLocalizacao');

  /* ---- funções auxiliares ---- */

  // Remove acentos e maiúsculas para a busca achar "esplanada" ou "Asa Sul" sem se preocupar com isso
  const normalizar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

  // 0,4 km → "400 m";  2,34 km → "2,3 km"
  const formatarDistancia = (km) => (km < 1 ? `${Math.round(km * 10) * 100} m` : `${km.toFixed(1).replace('.', ',')} km`);

  // Escapa caracteres especiais antes de usar texto dentro de innerHTML (evita injeção de HTML)
  const escapar = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Fórmula de Haversine: distância em km entre dois pontos (lat/lng) da Terra
  function distanciaKm(lat1, lng1, lat2, lng2) {
    const rad = (g) => (g * Math.PI) / 180;
    const R = 6371; // raio da Terra em km
    const dLat = rad(lat2 - lat1), dLng = rad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  // Calcula a distância de cada estação até o usuário (sempre a partir de "usuario")
  const atualizarDistancias = () => estacoes.forEach((e) => { e.distancia = distanciaKm(usuario.lat, usuario.lng, e.lat, e.lng); });

  // Filtra pelo texto da busca e ordena da mais perto para a mais longe
  function estacoesVisiveis() {
    const termo = normalizar(estado.busca);
    return estacoes
      .filter((e) => normalizar(e.nome).includes(termo) || normalizar(e.area).includes(termo))
      .sort((a, b) => a.distancia - b.distancia);
  }

  // Coloca o ponto azul "Sua posição" no mapa
  function posicionarUsuario() {
    const { x, y } = paraMapa(usuario.lat, usuario.lng);
    elUser.style.left = x + '%';
    elUser.style.top = y + '%';
  }

  /* ---- d) DESENHO ---- */
  function renderizar() {
    const visiveis = estacoesVisiveis();
    const idsVisiveis = new Set(visiveis.map((e) => e.id));

    if (visiveis.length === 0) {
      elLista.innerHTML = '<li class="station-empty">Nenhuma estação encontrada. Tente “Asa Sul” ou “Lago Sul”.</li>';
    } else {
      elLista.innerHTML = visiveis.map((e) => `
        <li>
          <button type="button" class="station${e.id === estado.selecionada ? ' is-active' : ''}" data-id="${e.id}" aria-pressed="${e.id === estado.selecionada}">
            <span class="station__dot" aria-hidden="true"><svg class="icon icon--sm"><use href="#i-bolt"/></svg></span>
            <span class="station__info"><strong>${escapar(e.nome)}</strong><small>${formatarDistancia(e.distancia)} de você</small></span>
            <span class="station__count">${e.patinetes} livres</span>
          </button>
        </li>`).join('');
    }

    // Pins do mapa (o mesmo array gera lista e pins)
    elPins.innerHTML = estacoes.map((e) => {
      const { x, y } = paraMapa(e.lat, e.lng);
      return `
      <button type="button" class="pin${e.id === estado.selecionada ? ' is-active' : ''}${idsVisiveis.has(e.id) ? '' : ' is-dim'}"
              data-id="${e.id}" style="left:${x}%;top:${y}%"
              aria-label="${escapar(e.nome)}: ${e.patinetes} patinetes livres">
        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-bolt"/></svg><span>${String(e.patinetes).padStart(2, '0')}</span>
      </button>`;
    }).join('');
  }

  /* Seleciona uma estação. Tanto a lista quanto os pins chamam esta mesma função. */
  function selecionar(id) {
    estado.selecionada = id;
    const e = estacoes.find((x) => x.id === id);
    elStatus.textContent = `${e.nome}: ${e.patinetes} patinetes livres, a ${formatarDistancia(e.distancia)}.`;
    renderizar();
  }

  /* ---- e) EVENTOS ----
     "Delegação de eventos": um único ouvinte no container,
     em vez de um para cada botão (continua valendo quando a lista é redesenhada). */
  const aoClicar = (ev) => { const item = ev.target.closest('[data-id]'); if (item) selecionar(item.dataset.id); };
  elLista.addEventListener('click', aoClicar);
  elPins.addEventListener('click', aoClicar);

  elBusca.addEventListener('input', () => { estado.busca = elBusca.value; renderizar(); });

  /* Localização real do navegador (opcional; o site funciona sem isso) */
  btnGps.addEventListener('click', () => {
    if (!('geolocation' in navigator)) {
      elStatus.textContent = 'Seu navegador não oferece localização automática. Busque pelo nome do local.';
      return;
    }
    elStatus.textContent = 'Buscando estações próximas…';

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const pertoDeBrasilia = distanciaKm(coords.latitude, coords.longitude, -15.7975, -47.8915) < 40;
        if (!pertoDeBrasilia) {
          // Estações são só de Brasília: avisamos em vez de mostrar distâncias sem sentido.
          elStatus.textContent = 'Você está fora de Brasília. Mostrando as estações a partir do Setor Comercial Sul.';
          return;
        }
        usuario.lat = coords.latitude; usuario.lng = coords.longitude;
        atualizarDistancias(); posicionarUsuario();
        selecionar(estacoesVisiveis()[0].id);
        elStatus.textContent = 'Localização encontrada. ' + elStatus.textContent;
      },
      () => { elStatus.textContent = 'Não foi possível acessar sua localização. Você pode buscar pelo nome do local.'; },
      { timeout: 8000 }
    );
  });

  atualizarDistancias();
  posicionarUsuario();
  renderizar(); // primeiro desenho

  // Quem prefere menos movimento não vê os patinetes andando no mapa
  if (reduzirMovimento) $('.map__live')?.remove();
})();


/* =========================================================
   3. SIMULADOR DE PREÇO
   Fórmula do plano avulso:  R$ 1,00 de desbloqueio + R$ 0,60 por minuto
   ========================================================= */
(function iniciarSimulador() {
  const DESBLOQUEIO = 1.00;
  const POR_MINUTO  = 0.60;

  const slider = $('#minutos');
  const texto  = $('#minutosTexto');
  const total  = $('#totalViagem');
  const moeda  = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }); // formata "R$ 10,00"

  function atualizar() {
    const minutos = Number(slider.value);
    texto.textContent = `${minutos} min`;
    total.textContent = moeda.format(DESBLOQUEIO + POR_MINUTO * minutos);
    // Pinta a parte "preenchida" da barra
    const pct = ((minutos - slider.min) / (slider.max - slider.min)) * 100;
    slider.style.background = `linear-gradient(90deg, var(--accent) ${pct}%, rgba(255,255,255,.2) ${pct}%)`;
  }

  slider.addEventListener('input', atualizar);
  atualizar();
})();


/* =========================================================
   4. JANELAS (MODAIS) E CHECKLIST
   Usamos o <dialog> nativo: showModal() já cuida de foco, tecla ESC e fundo escuro.
   ========================================================= */
(function iniciarModais() {
  // Qualquer botão com data-abrir="idDoModal" abre aquele modal
  $$('[data-abrir]').forEach((btn) => {
    btn.addEventListener('click', () => $('#' + btn.dataset.abrir).showModal());
  });

  $$('dialog').forEach((modal) => {
    // Botões/links com data-fechar fecham a janela
    $$('[data-fechar]', modal).forEach((el) => el.addEventListener('click', () => modal.close()));
    // Clicar no fundo escuro (fora da caixa) também fecha
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });
  });

  /* Checklist: o botão "Entendi" só libera quando as 5 caixas estão marcadas */
  const caixas   = $$('#checklist input');
  const progresso = $('#progresso');
  const btnOk     = $('#btnEntendi');

  function atualizarChecklist() {
    const marcadas = caixas.filter((c) => c.checked).length;
    progresso.textContent = `${marcadas} de ${caixas.length} confirmados`;
    btnOk.disabled = marcadas < caixas.length;
  }
  caixas.forEach((c) => c.addEventListener('change', atualizarChecklist));
})();


/* =========================================================
   5. VELOCÍMETRO INTERATIVO (seção de segurança)
   Segure o botão: a "aceleração" sobe, mas o painel mostra no máximo 25 km/h.
   Isso demonstra o limitador de velocidade do app.
   Matemática do ponteiro: 0 km/h = -90° (esquerda), 30 km/h = +90° (direita).
   ========================================================= */
(function iniciarVelocimetro() {
  const painel = $('#gauge');
  if (!painel) return;

  const LIMITE = 25;   // km/h  (o limitador do patinete)
  const MAXIMO = 30;   // fim da escala
  const CX = 150, CY = 160;

  const fill = $('#gaugeFill'), agulha = $('#gaugeNeedle'), num = $('#gaugeNum'), chip = $('#gaugeChip'), botao = $('#gaugeBtn');

  // Desenha as marcas (a cada 5 km/h) e os números (0, 10, 20, 30) da escala
  const ticks = $('#gaugeTicks');
  const NS = 'http://www.w3.org/2000/svg';
  for (let v = 0; v <= MAXIMO; v += 5) {
    const ang = Math.PI - (v / MAXIMO) * Math.PI;           // radianos: 180° → 0°
    const [c, s] = [Math.cos(ang), Math.sin(ang)];
    const linha = document.createElementNS(NS, 'line');
    const ehLimite = v === LIMITE;
    linha.setAttribute('class', ehLimite ? 'gauge__limit' : 'gauge__tick');
    linha.setAttribute('x1', CX + c * 106); linha.setAttribute('y1', CY - s * 106);
    linha.setAttribute('x2', CX + c * 134); linha.setAttribute('y2', CY - s * 134);
    ticks.appendChild(linha);
    if (v % 10 === 0 || ehLimite) {
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('class', ehLimite ? 'gauge__limit-label' : 'gauge__label');
      t.setAttribute('x', CX + c * 150); t.setAttribute('y', CY - s * 150 + 4);
      t.textContent = v;
      ticks.appendChild(t);
    }
  }

  let aceleracao = 0;   // o que o usuário "pede" (pode passar de 25)
  let segurando = false;
  let ultimo = 0;

  function mostrar() {
    const velocidade = Math.min(aceleracao, LIMITE);          // o limitador corta em 25
    const limitado = aceleracao > LIMITE;
    fill.setAttribute('stroke-dasharray', `${(velocidade / MAXIMO) * 100} 100`);
    agulha.setAttribute('transform', `rotate(${-90 + (velocidade / MAXIMO) * 180} ${CX} ${CY})`);
    num.textContent = Math.round(velocidade);
    painel.classList.toggle('is-limit', limitado);
    chip.textContent = limitado ? 'Limitador ativo: 25 km/h' : (velocidade > 0.5 ? 'Em movimento' : 'Velocidade livre');
  }

  function loop(agora) {
    const dt = Math.min((agora - ultimo) / 1000, .05);
    ultimo = agora;
    aceleracao += (segurando ? 9 : -14) * dt;                  // sobe segurando, desce soltando
    aceleracao = Math.max(0, Math.min(aceleracao, 32));
    mostrar();
    if (segurando || aceleracao > 0) requestAnimationFrame(loop);
  }

  function pressionar() {
    if (segurando) return;
    segurando = true; botao.classList.add('is-pressed'); botao.textContent = 'Acelerando…';
    ultimo = performance.now(); requestAnimationFrame(loop);
  }
  function soltar() {
    if (!segurando) return;
    segurando = false; botao.classList.remove('is-pressed'); botao.textContent = 'Segure para acelerar';
  }

  botao.addEventListener('pointerdown', (e) => { e.preventDefault(); botao.setPointerCapture?.(e.pointerId); pressionar(); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => botao.addEventListener(ev, soltar));
  botao.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); pressionar(); } });
  botao.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') soltar(); });
  botao.addEventListener('blur', soltar);

  mostrar();
})();


/* =========================================================
   6. DOWNLOAD DO APP
   Descobre se a pessoa está num iPhone/iPad ou Android e destaca a loja certa.
   (No computador, nenhuma é destacada e o QR Code é o caminho principal.)
   ========================================================= */
(function iniciarDownload() {
  const ua = navigator.userAgent || '';
  const ehIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const ehAndroid = /Android/i.test(ua);
  const loja = ehIOS ? 'ios' : ehAndroid ? 'android' : null;
  if (loja) $(`.store[data-loja="${loja}"]`)?.classList.add('is-recommended');
})();


/* =========================================================
   7. CONTADORES E ANIMAÇÃO DE ENTRADA
   Os números "08" e "+500" sobem de 0 até o valor quando aparecem na tela.
   O valor final já está no HTML; se o JS falhar, o número continua certo.
   ========================================================= */
(function iniciarContadores() {
  if (reduzirMovimento || !('IntersectionObserver' in window)) return;

  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;
      observador.unobserve(entrada.target);

      const el      = entrada.target;
      const alvo    = Number(el.dataset.contar);
      const prefixo = el.dataset.prefixo || '';
      const duas    = el.dataset.formato === '02'; // mostra "08" em vez de "8"
      const inicio  = performance.now();
      const duracao = 1200;

      function quadro(agora) {
        const t = Math.min((agora - inicio) / duracao, 1);
        const suave = 1 - Math.pow(1 - t, 3);              // começa rápido e desacelera
        const valor = Math.round(alvo * suave);
        el.textContent = prefixo + (duas ? String(valor).padStart(2, '0') : valor);
        if (t < 1) requestAnimationFrame(quadro);
      }
      requestAnimationFrame(quadro);
    });
  }, { threshold: 0.6 });

  $$('[data-contar]').forEach((el) => observador.observe(el));
})();


/* =========================================================
   7b. ANIMAÇÃO DE ENTRADA AO ROLAR
   Elementos com a classe .reveal ganham .is-visible quando entram na tela.
   O CSS faz a transição (fade + subida).
   ========================================================= */
(function iniciarReveal() {
  const itens = $$('.reveal');

  // Sem suporte ou com "reduzir movimento": mostra tudo direto
  if (reduzirMovimento || !('IntersectionObserver' in window)) {
    itens.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) {
        entrada.target.classList.add('is-visible');
        observador.unobserve(entrada.target); // anima só uma vez
      }
    });
  }, { threshold: 0.12 });

  itens.forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 80}ms`; // pequeno atraso em cascata
    observador.observe(el);
  });
})();
