<div align="center">

![System Monitor Alexa Banner](docs/banner.jpg)

# ⚡ System Monitor Alexa

**Transforme qualquer Amazon Echo Show (5, 8, 10, 11, 15, 21), tablet ou celular em um monitor de hardware em tempo real via rede local (LAN) — sem nuvem e com delay mínimo.**

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-WebSocket-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Platform](https://img.shields.io/badge/Windows%20(Completo)%20%7C%20Linux%20%7C%20macOS-00f0ff?style=for-the-badge)
![License](https://img.shields.io/badge/Licen%C3%A7a-MIT-fcee0a?style=for-the-badge)

</div>

---

## ✨ Recursos Principais

- **🚀 100% Local (LAN) via WebSocket:** conecta direto no IP do seu PC (`10–50 ms` de latência), sem depender de nuvem ou assinatura.
- **🎮 Barra Gamer de FPS & Frametime *(exclusivo Windows)*:**
  - Detecta o jogo aberto (**`▶ VALHEIM`**, **`▶ CYBERPUNK2077`**, **`▶ STONESHARD`**) via **RTSS (RivaTuner Statistics Server)** com fallback automático para **HWiNFO PresentMon**.
  - Exibe **FPS atual**, **Frametime (`ms`)**, **MIN / AVG / MAX**, **1% LOW**, **0.1% LOW** e **gráfico de Frametime ao vivo** com escala `↑máx` / `↓mín`.
  - Opção **Só mostrar FPS em jogo** (oculta automaticamente no desktop) + modo **Simular Jogo (Demo FPS)**.
- **📊 Telemetria Completa de Hardware:**
  - **CPU:** uso %, frequência (GHz), núcleos/threads e temperatura exata (via **HWiNFO Shared Memory**, **LibreHardwareMonitor** ou sensores nativos no **Linux**).
  - **GPU:** uso %, temperatura (°C), VRAM, clock (MHz) e consumo em Watts (nativo para **NVIDIA** via `nvidia-smi` + fallback HWiNFO/LHM).
  - **Memória RAM:** uso %, GB/MB utilizados e memória livre.
  - **Armazenamento Multi-Disco:** detecta todos os seus SSDs/HDs (`C:`, `D:`, `E:`, ...) para escolher quais exibir + leitura/escrita em tempo real (`R/W MB/s`).
  - **Rede & Sistema:** velocidade de Download/Upload (`MB/s` ou `Mbps`), Relógio e Uptime.
- **🎨 17 Temas Prontos + Criador de Temas:**
  - **Cyberpunk 2077:** V, Johnny // Samurai, Judy Alvarez, Panam Palmer
  - **Edgerunners 1:** David Martinez, Lucy, Rebecca
  - **Edgerunners 2:** Geral, Roman Carax, Weak Kingsley, D // Snake Nation, Talia Yang
  - **Padrão:** ROG Crimson, Minimal OLED, Neon Synth, Terminal Matrix, Arctic Frost
  - Crie temas próprios, personalize cores, transparência dos cards, desfoque, tamanho dos textos e envie **wallpapers ou GIFs animados** direto pelo Painel.
- **🧩 Modo Estúdio (Arrastar & Redimensionar):**
  - Arraste e redimensione cada bloco livremente no Preview ao vivo — os blocos se **reorganizam automaticamente** (barra horizontal ↔ coluna vertical) usando CSS Container Queries!
  - Adicione **Avatares / Personagens (PNG/GIF)** e **qualquer um dos sensores do seu HWiNFO** (voltagem, RPM das fans, temperatura do NVMe, VRM, etc.).
- **📱 Espelho 1:1 da sua Echo Show + 4 Rotações:**
  - Detecta automaticamente o modelo e resolução real da Echo Show conectada (`Echo Show 5, 8/10, 11, 15/21`) e suporta rotação **`0°`**, **`90°`**, **`180°`** e **`270°`** (ideal pra Echo Show 15/21 montada na vertical!).
- **⚡ Keep Awake para Amazon Silk:** mantém o navegador Silk da Echo Show aberto sem voltar pra tela inicial da Alexa.
- **🖥️ App na Bandeja do Sistema (`System Tray`):** roda silenciosamente ao lado do relógio com status ao vivo, **Iniciar com o Windows**, **Reiniciar Servidor** e **Fechar**.

---

## 💻 Compatibilidade por Sistema

> **Experiência mais completa no Windows** (inclui FPS/Frametime/Nome do Jogo via RTSS, +390 sensores do HWiNFO e autostart automático). No **Linux** e **macOS**, o dashboard, Modo Estúdio, temas e métricas base funcionam normalmente!

| Recurso | Windows | Linux | macOS |
| :--- | :---: | :---: | :---: |
| **HUD Echo Show + WebSocket + 17 Temas + Modo Estúdio** | ✅ Completo | ✅ Completo | ✅ Completo |
| **CPU %, Clock, RAM, Multi-Disco, Rede, Uptime** | ✅ Completo | ✅ Completo | ✅ Completo |
| **GPU NVIDIA (`nvidia-smi` — %, Temp, VRAM, Clock, Watts)** | ✅ Completo | ✅ Completo | ❌ |
| **Temperatura da CPU** | ✅ HWiNFO / LHM | ✅ Nativo (`psutil`) | ⚠️ Indisponível |
| **FPS / Frametime / Nome do Jogo (RTSS / HWiNFO)** | ✅ Completo | ❌ | ❌ |
| **Sensores Livres do HWiNFO no Modo Estúdio** | ✅ Completo | ❌ | ❌ |
| **Iniciar com o Sistema (pelo menu da bandeja)** | ✅ Automático | ⚠️ Manual | ⚠️ Manual |

---

## 📦 Instalação Rápida

### Opção 1 — Executável pronto (Sem precisar de Python!)
1. Baixe a última versão para **Windows (`.exe`)**, **Linux** ou **macOS** na aba **[Releases](../../releases)**.
2. Execute **`SystemMonitorAlexa.exe`** — o ícone aparecerá na bandeja do sistema (ao lado do relógio) e o **Painel de Controle** abrirá automaticamente no navegador.
3. *(Opcional)* Clique com o botão direito no ícone da bandeja e marque **`✓ Iniciar com o Windows`**.

### Opção 2 — Rodando pelo código-fonte (Python 3.11+)
```bash
git clone https://github.com/ivandneto/system-monitor-alexa.git
cd system-monitor-alexa
```
* **No Windows:** basta dar duplo clique em **`start.bat`** (cria o `.venv`, instala tudo e abre na bandeja automaticamente).
* **No Linux / macOS:**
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

> **Firewall do Windows:** se a Echo Show não conseguir acessar o IP do PC, libere a porta `8080` na rede privada executando no PowerShell como Administrador:
> ```powershell
> New-NetFirewallRule -DisplayName "System Monitor Alexa" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow -Profile Private
> ```

---

## 🔧 Sensores Recomendados no Windows
Para extrair 100% da telemetria no Windows:
* **Temperaturas de CPU + sensores extras:** instale o **[HWiNFO](https://www.hwinfo.com/)**, abra como Administrador e ative **Settings → General → Shared Memory Support** *(ou use o Remote Web Server do **LibreHardwareMonitor**)*.
* **FPS, Frametime & Nome do Jogo:** instale o **[RTSS (RivaTuner Statistics Server)](https://www.guru3d.com/download/rtss-rivatuner-statistics-server-download/)**, deixe **`Show On-Screen Display = OFF`** e **`Start with Windows = ON`**.

---

## 🛠️ Compilar o Executável Localmente
No Windows, basta rodar:
```bat
build_exe.bat
```
O executável único será gerado em `dist\SystemMonitorAlexa.exe`.
Para gerar builds multiplataforma (**Windows + Linux + macOS**) automaticamente no GitHub Actions, basta criar e enviar uma tag de versão:
```bash
git tag v1.0.0
git push origin v1.0.0
```

---

## 💜 Aviso de Projeto de Fã (Fan Content) & Licença

Este projeto é **100% gratuito, open-source e sem fins lucrativos**, criado por fãs para a comunidade de hardware e jogos.

- O código-fonte é distribuído sob a licença **[MIT](LICENSE)**.
- Personagens, nomes e artes temáticas de *Cyberpunk 2077* e *Cyberpunk: Edgerunners* pertencem à **CD PROJEKT RED**, **Studio Trigger** e **Netflix**, utilizados exclusivamente como homenagem não-comercial em conformidade com as diretrizes de conteúdo de fãs (*Fan Content Guidelines*).
