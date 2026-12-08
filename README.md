<div align="center">

![System Monitor Alexa Banner](docs/banner.jpg)

# ⚡ System Monitor Alexa

**Transforme qualquer Amazon Echo Show (5, 8, 10, 11, 15, 21), tablet ou celular em um painel de telemetria gamer, controle de mídia e Mini Stream Deck em tempo real via rede local (LAN) — sem nuvem, sem assinatura e com latência mínima.**

[![Versão](https://img.shields.io/badge/Vers%C3%A3o-v2.2.0-fcee0a?style=for-the-badge)](https://github.com/ivandneto/system-monitor-alexa/releases/latest)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-WebSocket-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Platform](https://img.shields.io/badge/Windows%20(Completo)%20%7C%20Linux%20%7C%20macOS-00f0ff?style=for-the-badge)](#-compatibilidade-por-sistema)
[![License](https://img.shields.io/badge/Licen%C3%A7a-MIT-22c55e?style=for-the-badge)](LICENSE)
[![Estrelas](https://img.shields.io/github/stars/ivandneto/system-monitor-alexa?style=for-the-badge&logo=github&label=Estrelas&color=fcee0a)](https://github.com/ivandneto/system-monitor-alexa/stargazers)
[![Downloads](https://img.shields.io/github/downloads/ivandneto/system-monitor-alexa/total?style=for-the-badge&logo=github&label=Downloads&color=00f0ff)](https://github.com/ivandneto/system-monitor-alexa/releases)

[📥 Baixar a v2.2.0](https://github.com/ivandneto/system-monitor-alexa/releases/latest) • [📸 Ver Prints](#-prints-reais-em-ação) • [📺 Configurar na Echo Show](#-como-abrir-na-sua-echo-show) • [☕ Me paga um café](#-apoie-o-projeto)

</div>

---

## 📸 Prints Reais em Ação

### HUD na Echo Show 8 (1280×800) durante um jogo
> Leituras reais de um Ryzen 7 5700X + RTX 4070 SUPER com um jogo aberto: FPS e 1% / 0.1% low pelo PresentMon, temperatura e watts da CPU, **Hot Spot** e memória da GPU, temperatura de cada SSD e ping, tudo lido pelo próprio app.

<div align="center">
  <img src="docs/screenshot-hud.jpg" alt="HUD do System Monitor Alexa com FPS, CPU, GPU, RAM, SSDs e ping" width="92%" />
</div>

### Painel de Controle em abas + Preview ao Vivo
> Tudo o que você muda no painel aparece na hora na Echo Show via WebSocket. A aba **Sensores** mostra o que o app está lendo agora e destaca em vermelho o que estiver faltando.

<div align="center">
  <img src="docs/screenshot-panel-sensors.jpg" alt="Aba Sensores do Painel de Controle com leituras ao vivo" width="92%" />
</div>

<br />

| Modo Estúdio (arrastar &amp; redimensionar) | 40 Temas Prontos |
| :---: | :---: |
| ![Aba Layout com o Modo Estúdio](docs/screenshot-panel-layout.jpg) | ![Aba Aparência com os temas](docs/screenshot-panel-themes.jpg) |

| Tema Demo: todos os mini-blocos | Tema Demo: cada sensor do PC |
| :---: | :---: |
| ![Tema demo com os 16 mini-blocos nos 4 estilos](docs/screenshot-demo-mini.jpg) | ![Tema demo com os sensores da CPU](docs/screenshot-demo-sensors.jpg) |

| Tema Tarkov (Boss: Killa) | Tocando Agora (capa do álbum + controles) |
| :---: | :---: |
| ![HUD com o tema Boss Killa de Escape from Tarkov](docs/screenshot-hud-tarkov.jpg) | ![Tocando Agora com Capa do Álbum](docs/screenshot-nowplaying.jpg) |

<div align="center">
  <sub>Coleção completa de <strong>40 Temas Prontos</strong>, incluindo <strong>Cyberpunk 2077</strong>, <strong>Edgerunners 1 &amp; 2</strong> e <strong>23 temas exclusivos de Escape from Tarkov</strong> (12 Bosses + 10 Mapas + Vídeo Animado).</sub>
</div>

---

## 🚀 Novidades da v2.2.0 & Recursos Completos

### ✨ O que mudou na v2.2.0
- **Um app só:** sensores e FPS são lidos pelo próprio app (LibreHardwareMonitor + PresentMon embutidos). **HWiNFO, RTSS e LibreHardwareMonitor não são mais necessários.**
- **Novos medidores:** watts da CPU, **Hot Spot** e memória da GPU, **temperatura de cada SSD/NVMe**, fans da GPU e **ping**.
- **Alertas mais completos:** limites para CPU, GPU, Hot Spot e SSDs; os números ficam amarelos 10 °C antes do limite e vermelhos ao atingi-lo.
- **Painel em 5 abas** (Sensores, Aparência, Tela, Layout e Stream Deck) com **leituras ao vivo** de tudo o que o app está lendo.
- **Fans com nome:** dê nomes às ventoinhas (`Frontal`, `Radiador`...) direto no painel.
- **Mais seguro:** só o próprio PC pode mudar configurações; a Echo Show controla apenas mídia e os botões do Stream Deck que você cadastrou.
- **Inicia com o Windows sem pedir UAC** (tarefa agendada) e instala sozinho o driver dos sensores.
- **Tema Demo (`/?demo`):** 14 telas de teste com todos os blocos, todos os mini-blocos e os **mais de 200 sensores** do PC, para validar tudo na Echo Show sem mexer no seu layout.
- **6 novos mini-blocos:** CPU Watts, GPU Hot Spot, GPU Memória, Fan da GPU, PC Total (W) e Ping.
- **Ajustes de layout** para telas grandes e fonte ampliada: o ping não sai mais da tela, a temperatura dos discos não é cortada e os sensores avulsos arredondam os valores (`10502 MHz`, `64.8 °C`). Taxas de leitura/escrita dos discos em `MB/s`.
- **Testes automáticos** rodando no GitHub Actions antes de cada release.

### 🎮 Telemetria Gamer & Hardware em Tempo Real
- **100% Local (LAN) via WebSocket:** conecta direto no IP do seu PC (`10–50 ms` de latência), sem depender de servidores externos.
- **Barra Gamer de FPS & Frametime *(Windows)*:**
  - Detecta o jogo em primeiro plano (**`▶ ESCAPEFROMTARKOV`**, **`▶ VALHEIM`**, **`▶ CYBERPUNK2077`**) com o **PresentMon embutido**: sem RTSS, sem overlay e sem injetar nada no jogo (seguro com anti-cheat).
  - Exibe **FPS atual**, **Frametime (`ms`)**, **MIN / AVG / MAX**, **1% LOW**, **0.1% LOW** e **gráfico de Frametime ao vivo** com `↑máx` / `↓mín` ao lado do `ms`.
  - Opção **Só mostrar FPS em jogo** + modo **Simular Jogo (Demo FPS)**.
- **CPU, GPU, RAM, Multi-Disco & Rede:**
  - **CPU:** uso % (com fonte auto-ajustável dentro do anel para 1, 2 ou 3 dígitos), clock real (`GHz`), núcleos/threads, consumo em Watts e temperatura exata lidos pelo próprio app no **Windows** (ou sensores nativos no **Linux**).
  - **GPU:** uso %, temperatura (`°C`) + **Hot Spot** e **memória** (`HS 75° · MEM 68°`), VRAM, clock (`MHz`) e consumo em Watts (NVIDIA, AMD e Intel pelos sensores embutidos; no Linux, NVIDIA via `nvidia-smi`).
  - **RAM:** uso %, GB/MB utilizados e memória livre.
  - **Armazenamento Multi-Disco:** escolha exatamente quais SSDs/HDs (`C:`, `D:`, `E:`, ...) exibir, com a **temperatura de cada SSD/NVMe**, + taxa de leitura/escrita em tempo real (`R/W MB/s`).
  - **Ping (`ms`):** latência até um servidor que você escolhe (padrão `1.1.1.1`; deixe vazio para desligar), no bloco de Rede. Fica amarelo acima de 60 ms e vermelho acima de 120 ms.
  - **Top Processos (`CPU` / `RAM`):** bloco ao vivo com os apps que mais consomem CPU ou RAM (alternável com 1 toque).
  - **Energia & Fans (`Watts` + `RPM`):** mostra consumo de CPU, GPU, Total em Watts e rotação das ventoinhas da placa-mãe e da GPU, com **nomes que você define** no painel (`Frontal`, `Radiador`...).

### 🎛️ Mini Stream Deck Touch & Mídia Modular *(Windows)*
- **Mini Stream Deck na Echo Show:**
  - Botões táteis prontos: **Mutar Microfone** *(com indicador vermelho `MIC OFF` ao vivo via Windows Core Audio)*, **Salvar Clipe (`Alt+F10`)**, **Print (`Win+PrtSc`)**, **Config. de Som**, **Gerenciador de Tarefas (`Ctrl+Shift+Esc`)** e **Bloquear PC**.
  - Crie botões customizados com **qualquer atalho de teclado** ou **abrir App/URL**.
  - **Seletor com 20 ícones SVG** no estilo do HUD + **upload de ícone próprio (PNG/SVG)** que assume automaticamente a cor principal do tema via `CSS mask-image`!
- **3 Blocos Independentes de Áudio & Mídia:**
  - **Tocando Agora:** capa do álbum em alta resolução, música, artista e **barra de progresso da faixa (`1:42 / 3:55`)** via Windows SMTC (YouTube Music, Spotify, navegador, etc.).
  - **Reprodução (`⏮ ⏯ ⏭`):** controle direto no player real (sem conflito com o Keep Awake), empilha na vertical ou deita na horizontal automaticamente ao redimensionar.
  - **Volume (`🔇 🔉 🔊` + Slider Touch + `%`):** exibe o volume real do Windows em tempo real e permite arrastar o dedo na barra para ajustar o volume.

### 🧩 Modo Estúdio Pro, Mini-Blocos Modulares & Automação Inteligente
- **Modo Estúdio Livre (Arrastar & Redimensionar):** posicione cada bloco como quiser; os widgets se adaptam sozinhos (horizontal ↔ vertical) usando **CSS Container Queries**.
- **Mini-Blocos Modulares (CPU / GPU / RAM Separados):** adicione peças individuais de **CPU Uso %, CPU Temp, CPU Clock, CPU Watts, GPU Uso %, GPU Temp, GPU Hot Spot, GPU Memória, GPU VRAM, GPU Clock, GPU Watts, Fan da GPU, PC Total, Ping, RAM % e RAM GB** em 4 estilos visuais (**Anel Circular**, **Número Grande**, **Gráfico ao Vivo** ou **Barra Horizontal/Vertical automática**).
- **Inspector de Propriedades por Bloco (`⚙ Inspector`):** clique em qualquer bloco no Preview para customizar individualmente **cor principal/secundária**, **opacidade do fundo**, **tamanho do texto**, **modo flutuante sem borda** e **ligar/desligar elementos internos** dos cards completos de CPU, GPU e RAM (*Cabeçalho, Anel, Temp/Hero, Clock/Stats, Gráfico e Barra*).
- **Múltiplas Telas com Swipe Touch:** crie quantas páginas quiser (ex.: *Gaming*, *Mídia & Stream Deck*, *Sensores*) e alterne deslizando o dedo na Echo Show!
- **Tema Demo (`/?demo`):** abre na Echo Show 14 telas de teste (Hardware, Mini-blocos, Mídia & Deck e S1…S11 com cada sensor que o PC expõe) para conferir se tudo está lendo certo. Ele existe só naquela aba: o seu layout não é alterado. O link também fica na aba **Sensores** do painel.
- **Perfis de Layout Salvos:** salve presets do Modo Estúdio (ex.: *Layout Tarkov*, *Layout Trabalho*) e troque em 1 clique.
- **Painel de Controle em 5 abas:** **Sensores** (status ao vivo, nomes, discos, fans, ping, alertas e sensores avulsos), **Aparência** (temas, editor e fundo), **Tela** (rotação, brilho, fonte, modo noturno e o que mostrar), **Layout** (Modo Estúdio e Auto-Profile) e **Stream Deck**. O painel lembra a última aba aberta.
- **Auto-Profile por Jogo:** troque automaticamente de tema (e layout) quando abrir um jogo específico e volte ao tema normal quando fechar!
- **Alertas Térmicos (`OVERHEAT`):** defina limites de CPU, GPU, Hot Spot da GPU e SSDs (ex.: `85°C` / `82°C` / `95°C` / `70°C`). Cada número fica amarelo 10 °C antes do limite e vermelho ao atingi-lo, e a borda do monitor pulsa em vermelho com aviso visual.
- **Modo Noturno Automático (Auto-Dim):** reduz o brilho automaticamente na janela de horário escolhida (ex.: `23:00` – `07:00`).

### 🎨 40 Temas Prontos + Gerador Automático de Cores + Vídeo de Fundo
- **Cyberpunk 2077 (4):** V, Johnny // Samurai, Judy Alvarez, Panam Palmer
- **Edgerunners 1 (3):** David Martinez, Lucy, Rebecca
- **Edgerunners 2 (5):** Geral, Roman Carax, Weak Kingsley, D // Snake Nation, Talia Yang
- **Escape from Tarkov (23):**
  - **Principal:** *Escape From Tarkov* (com **vídeo MP4 otimizado e fluido** na Echo Show!)
  - **12 Bosses:** Reshala, Killa, Tagilla, Shturman, Sanitar, Glukhar, Kaban, Kollontay, The Goons, Zryachiy, Partisan e Cultist Priest
  - **10 Mapas:** Customs, Factory, Woods, Shoreline, Interchange, Reserve, The Lab, Lighthouse, Streets of Tarkov e Ground Zero
- **Padrão (5):** ROG Crimson, Minimal OLED, Neon Synth, Terminal Matrix, Arctic Frost
- **✨ Gerador Automático de Cores:** envie qualquer **imagem, GIF ou vídeo MP4/WebM** e clique em **`✨ Gerar Cores Automáticas pela Imagem/Vídeo`** — ele extrai a paleta ideal e já aplica ao HUD!
- **Otimização Automática de Vídeos:** novos `.mp4` enviados pelo painel são otimizados automaticamente com `ffmpeg` (`-an -movflags +faststart`) para rodar liso no Amazon Silk.

---

## 💻 Compatibilidade por Sistema

> A experiência mais completa está no **Windows** (FPS/Frametime, temperatura e watts da CPU, fans, Stream Deck, Volume Real/Mic Mute e SMTC), tudo lido pelo próprio app. No **Linux** e **macOS**, o dashboard, Modo Estúdio, 40 temas, múltiplas telas e métricas base funcionam normalmente!

| Recurso | Windows | Linux | macOS |
| :--- | :---: | :---: | :---: |
| **HUD Echo Show + WebSocket + 40 Temas + Modo Estúdio + Swipe** | ✅ Completo | ✅ Completo | ✅ Completo |
| **CPU %, Clock, RAM, Multi-Disco, Rede, Top Processos, Uptime** | ✅ Completo | ✅ Completo | ✅ Completo |
| **GPU (%, Temp, VRAM, Clock, Watts)** | ✅ Embutido (NVIDIA/AMD/Intel) | ✅ NVIDIA (`nvidia-smi`) | ❌ |
| **Temperatura e Watts da CPU** | ✅ Embutido (admin) | ✅ Nativo (`psutil`) | ⚠️ Indisponível |
| **FPS / Frametime / Nome do Jogo / Auto-Profile** | ✅ Embutido (admin) | ❌ | ❌ |
| **Sensores Avulsos + Energia/Fans (Watts & RPM)** | ✅ Embutido (admin) | ❌ | ❌ |
| **Tocando Agora (Capa + Timeline) + Volume % + Stream Deck Touch** | ✅ Completo | ❌ | ❌ |
| **Iniciar com o Sistema (pelo menu da bandeja)** | ✅ Automático | ⚠️ Manual | ⚠️ Manual |

---

## 📦 Instalação Rápida

### Opção 1 — Executável pronto (Sem precisar instalar Python!)
1. Baixe a **[v2.2.0](https://github.com/ivandneto/system-monitor-alexa/releases/latest)** para **Windows (`SystemMonitorAlexa-Windows.exe`)**, **Linux (`SystemMonitorAlexa-Linux`)** ou **macOS (`SystemMonitorAlexa-macOS`)**.
2. Execute **`SystemMonitorAlexa-Windows.exe`** e aceite o aviso do Windows (UAC) — veja [por que o app pede administrador](#-sensores-no-windows). O ícone aparecerá na bandeja do sistema (perto do relógio) e o **Painel de Controle** abrirá automaticamente no navegador.
3. *(Opcional)* Clique com o botão direito no ícone da bandeja e marque **`✓ Iniciar com o Windows`**.

### Opção 2 — Rodando pelo código-fonte (Python 3.11+)
```bash
git clone https://github.com/ivandneto/system-monitor-alexa.git
cd system-monitor-alexa
```
- **No Windows:** basta dar duplo clique em **`start.bat`** (cria a `.venv`, instala as dependências, baixa os componentes de sensores com `tools/fetch_vendor.py` e inicia na bandeja do sistema).
- **No Linux / macOS:**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python tray_app.py
```

---

## 📺 Como abrir na sua Echo Show

1. Com o app rodando no PC, abra o **Painel de Controle** em `http://127.0.0.1:8080/control`.
2. Copie o endereço local exibido no topo (ex.: `http://192.168.1.50:8080/`).
3. Na **Echo Show**, diga **"Alexa, abrir Silk"** e acesse esse endereço.
4. Salve nos **favoritos do Silk** (ou crie uma Rotina da Alexa para abrir por voz).
5. Toque uma vez na tela da Echo Show (ou em **`⚡ TOQUE AWAKE`**) para ativar o **Keep Awake** e toque em **`⛶ FULL`** para tela cheia.
6. O painel detecta automaticamente o modelo e resolução real da sua Echo Show (**Echo Show 5, 8/10, 11, 15/21**) e oferece 4 rotações (`0°`, `90°`, `180°`, `270°`).
7. *(Opcional)* Para conferir todos os indicadores, abra o mesmo endereço com **`?demo`** no final (ex.: `http://192.168.1.50:8080/?demo`) e troque de tela pela barra de baixo. Para voltar ao seu tema, abra o endereço sem `?demo`.

> **Segurança:** a Echo Show (e qualquer aparelho da rede) pode ver o painel, controlar mídia e usar os botões do Stream Deck que você cadastrou, mas **alterações de configuração, temas e uploads só são aceitas pelo Painel de Controle no próprio PC**.

> **Firewall do Windows:** se a Echo Show não conseguir acessar o IP do PC, libere a porta `8080` na rede privada executando no PowerShell como Administrador:
> ```powershell
> New-NetFirewallRule -DisplayName "System Monitor Alexa" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow -Profile Private
> ```

---

## 🔧 Sensores no Windows

Nenhum programa extra precisa ficar aberto: **HWiNFO, RTSS e LibreHardwareMonitor não são mais necessários**. O app traz dentro dele:

| Componente | O que lê | Licença |
| :--- | :--- | :--- |
| [LibreHardwareMonitorLib](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor) | Temperatura, watts e clock da CPU, fans da placa-mãe, GPU | MPL-2.0 |
| [PresentMon](https://github.com/GameTechDev/PresentMon) (Intel) | FPS, frametime, 1% / 0.1% low e nome do jogo | MIT |
| [PawnIO](https://pawnio.eu/) | Driver que permite ler os sensores da CPU e da placa-mãe | GPL-2.0 |

**Por que o app pede administrador:** o Windows só libera a temperatura da CPU (via driver PawnIO), a temperatura dos SSDs (SMART) e a captura de frames (via ETW) para processos elevados. Na primeira execução o app instala o driver PawnIO sozinho. Se você recusar o aviso do Windows, o app abre normalmente, mas sem temperatura/watts da CPU, fans, SSDs e FPS.

**Como saber se está tudo funcionando:** abra a aba **Sensores** do Painel de Controle. Ela lista, ao vivo, CPU, GPU, FPS, ping, a temperatura de cada SSD e cada fan, e marca em vermelho o que estiver sem leitura (por exemplo, "SEM DRIVER" quando o PawnIO não está instalado).

**Ping:** o app mede a latência até `1.1.1.1` a cada 2 segundos (ICMP, sem abrir processos). Troque o servidor ou deixe o campo vazio na aba **Sensores** para desligar.

**Iniciar com o Windows** (menu da bandeja) cria uma tarefa agendada com privilégio elevado, então o app abre no login **sem** pedir confirmação.

---

## 🛠️ Compilar o Executável Localmente

No Windows, basta executar:
```bat
build_exe.bat
```
O script baixa os componentes de sensores (`tools/fetch_vendor.py`, com verificação SHA-256) e gera o executável único em `dist\SystemMonitorAlexa.exe`.
Para gerar builds multiplataforma (**Windows + Linux + macOS**) automaticamente no GitHub Actions, basta criar e enviar uma tag:
```bash
git tag vX.Y.Z
git push origin vX.Y.Z
```
O build só roda depois que os testes passam.

### Estrutura do código

```text
tray_app.py              ícone na bandeja, elevação (UAC), driver PawnIO e "Iniciar com o Windows"
backend/main.py          API HTTP + WebSocket (só as rotas)
backend/config.py        config.json e valores padrão
backend/host.py          admin, IP local, driver PawnIO
backend/media.py         Tocando Agora (SMTC) e teclas de mídia
backend/audio_deck.py    volume, microfone e ações do Stream Deck
backend/themes.py        40 temas prontos + temas do usuário
backend/backgrounds.py   papéis de parede e uploads
backend/sensors/         system (psutil), embedded (LibreHardwareMonitor), presentmon (FPS),
                         ping, nvidia (nvidia-smi no Linux), fps e collector (junta tudo)
frontend/                HUD (index.html + monitor.js) e Painel de Controle (control.html + control.js)
tools/fetch_vendor.py    baixa LibreHardwareMonitor, PresentMon e PawnIO com SHA-256 conferido
tests/                   testes automáticos (pytest)
```

### Testes

```bash
pip install -r requirements-dev.txt
python -m pytest
```
Os testes não precisam de administrador nem de sensores reais e não mexem no seu `config.json`. O GitHub Actions roda os mesmos testes (Windows e Linux) a cada push e pull request.

---

## ☕ Apoie o Projeto

O **System Monitor Alexa** é 100% gratuito e open-source. Se ele deixou o seu setup ainda mais bonito, considere **pagar um café** via Pix de qualquer valor!

<div align="center">
  <img src="frontend/assets/pix-qr.svg" alt="QR Code Pix — Me paga um café" width="180" />
  <br />
  <sub><strong>Pix Copia e Cola (Ivan de Souza Neto):</strong></sub>
</div>

```text
00020126580014br.gov.bcb.pix01364de25bdc-2ac4-44f3-a4a6-91bcf8785bab5204000053039865802BR5918Ivan de Souza Neto6006BRASIL62070503***6304F948
```

---

## 💜 Aviso de Projeto de Fã (Fan Content) & Licença

Este projeto é **100% gratuito, open-source e sem fins lucrativos**, criado por fãs para a comunidade de hardware e jogos.

- O código-fonte é distribuído sob a licença **[MIT](LICENSE)**.
- O executável para Windows inclui, sem modificações, LibreHardwareMonitorLib ([MPL-2.0](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor/blob/master/LICENSE)), PresentMon ([MIT](https://github.com/GameTechDev/PresentMon/blob/main/LICENSE.txt)) e o instalador do PawnIO ([GPL-2.0](https://github.com/namazso/PawnIO)), cada um sob sua própria licença.
- Personagens, nomes e temas inspirados em *Cyberpunk 2077* e *Cyberpunk: Edgerunners* pertencem à **CD PROJEKT RED**, **Studio Trigger** e **Netflix**, e temas inspirados em *Escape from Tarkov* pertencem à **Battlestate Games**, utilizados exclusivamente como homenagem não-comercial de acordo com diretrizes de conteúdo de fãs (*Fan Content Guidelines*).
