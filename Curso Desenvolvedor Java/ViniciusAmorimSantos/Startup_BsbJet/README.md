# BSB JET — Patinetes elétricos em Brasília

**Identidade:** logo = raio (energia) em amarelo-ipê. Paleta "Planalto Central": azul-noite `#0a1633`, azul-céu `#1e4fd6`, amarelo-ipê `#ffb81c`, concreto `#f5f2eb`, terracota do Cerrado `#c6502d` (alertas) e verde `#1f8a5b` (só estados). Textura de azulejos inspirada em Athos Bulcão. Tipografia: Sora (títulos) + Manrope (texto). Seções de **dia** (claras) e de **noite** (escuras).

Site estático em **HTML + CSS + JavaScript puro** (sem frameworks, sem imagens pesadas).
Abra o `index.html` no navegador, ou rode `python3 -m http.server 8080` na pasta.

## Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `index.html` | Conteúdo e estrutura |
| `styles.css` | Visual: variáveis de cor no topo, componentes, seções, responsivo |
| `script.js` | Comportamento: menu, estações/mapa, simulador, modais, velocímetro, download |
| `fundos.js` | **Animações de fundo interativas** desenhadas em `<canvas>` |
| `assets/paisagens/*.svg` | 6 paisagens ilustradas de Brasília (Congresso, Catedral, Ponte JK, Alvorada, Torre de TV, ipês no Lago) |
| `tools/gerar-paisagens.py` | Gera/edita as paisagens (`python3 tools/gerar-paisagens.py`) |
| `assets/qr-app.svg` | QR Code real do download do app |
| `tools/gerar-qr.py` | Gera um novo QR Code para outra URL |

## Animações de fundo (fundos.js)
Não são arquivos de vídeo: são desenhos feitos por código, a 60 quadros por segundo, que reagem ao mouse/toque.
Pesam poucos KB, ficam nítidos em qualquer tela e pausam sozinhos fora da tela ou com a aba em segundo plano.

0. **Dia / Noite**: o hero e a Ponte JK têm um seletor. A cena inteira (céu, sol/lua, prédios, luzes, cores dos textos) faz uma transição suave. Cada cena guarda um número `n` (0 = dia, 1 = noite) e mistura as cores com `misturar()`.
1. **Hero**: Brasília (Congresso, Catedral, Museu Nacional, Torre de TV, Esplanada, ipês) ao entardecer (padrão) ou de dia, com patinetes passando. Mova o mouse = parallax e brilho; clique/toque = *boost* de velocidade e faíscas.
2. **Ponte JK**: Lago Paranoá de dia ou de noite, arcos iluminados com luz que corre. Toque na água = ondas.
3. **Rede de rotas** (fundo do download): pulsos de luz viajando entre estações; estações acendem perto do cursor.
4. **Mapa**: patinetes animados nas vias (SVG nativo) e **velocímetro** interativo (segure para acelerar: o limitador segura em 25 km/h).

Com "reduzir movimento" ativado no sistema, as cenas ficam paradas (um único quadro).

## Download do app: QR Code e lojas
- O QR Code é **real** e leva à URL `https://bsbjet.com.br/app` (**exemplo**).
  Para trocar: `pip install reportlab` e `python3 tools/gerar-qr.py https://seu-link.com`.
- Os botões **App Store** e **Google Play** apontam para endereços de exemplo. Troque os `href` em `index.html` (seção `#baixar`).
- Eles usam botões neutros. Para usar os **selos oficiais**, baixe-os nos kits de marca da Apple e do Google e substitua o conteúdo de cada `<a class="store">` por `<img src="assets/selo.svg" alt="Baixar na App Store">` (mantenha o `<a>` e o `data-loja`).
- No iPhone/Android o site destaca a loja correta e esconde o QR (não dá para escanear a própria tela).

## Como explicar o código
1. **HTML = o que existe** (seções semânticas, `dialog`, `details`).
2. **CSS = como parece**: troque a identidade mudando o bloco `:root` (cores `--accent`, `--blue`, `--ink`…).
3. **script.js = interação**: o array `estacoes` (com latitude/longitude) é a fonte única; lista, pins e distâncias (fórmula de Haversine) saem dele.
4. **fundos.js = motor + cenas**: `criarCena()` cuida do loop, tamanho, mouse e pausa; cada cena só implementa `desenhar()`.

## Dados de demonstração
Estações (coordenadas aproximadas), quantidades, preços, números, depoimento e links de lojas são **exemplos**; substitua pelos reais.
