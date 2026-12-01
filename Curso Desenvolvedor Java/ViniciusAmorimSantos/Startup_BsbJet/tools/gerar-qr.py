"""
Gera o QR Code do botão "Baixe o app" como SVG (assets/qr-app.svg).

Uso:  python3 tools/gerar-qr.py https://seusite.com.br/app
Requer: pip install reportlab   (já traz um codificador de QR Code)

O QR é gerado UMA vez e salvo como arquivo; o site só mostra a imagem.
"""
import sys
from reportlab.graphics.barcode.qr import QrCodeWidget

url = sys.argv[1] if len(sys.argv) > 1 else "https://bsbjet.com.br/app"
widget = QrCodeWidget(url, barLevel="Q")   # nível Q = tolera ~25% de dano
qr = widget.qr
qr.make()                                  # calcula a matriz de quadradinhos

n = qr.getModuleCount()
borda = 0  # a "zona de silêncio" é feita pelo padding do CSS
partes = []
for r in range(n):
    for c in range(n):
        if qr.modules[r][c]:
            partes.append(f"M{c},{r}h1v1h-1z")   # cada módulo escuro = um quadradinho

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" shape-rendering="crispEdges">'
       f'<title>QR Code para baixar o app BSB JET</title>'
       f'<rect width="{n}" height="{n}" fill="#fff"/><path d="{"".join(partes)}" fill="#0a1f33"/></svg>')
open("assets/qr-app.svg", "w").write(svg)
print(f"QR gerado: {n}x{n} módulos para {url}")
