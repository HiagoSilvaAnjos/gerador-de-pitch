# Vídeo de Sistema

Gere um vídeo de apresentação do seu sistema conversando com o [Claude Code](https://claude.com/claude-code). Você mostra o sistema, o Claude escreve o roteiro, monta as cenas, grava a narração e entrega o `.mp4`.

![Quadros do vídeo de exemplo](docs/exemplo.jpg)

*Quadros do vídeo de exemplo, de um sistema fictício.*

## O que o vídeo tem

- Narração em português (ou outro idioma), com trilha e efeitos sonoros.
- Suas telas reais, com a câmera aproximando, o cursor clicando e destaques no que importa.
- Cenas prontas: pergunta de abertura, "como era antes", apresentação do sistema, funcionalidades, automação passo a passo e encerramento.
- 1920×1080, com a duração que você pedir.

## Como usar

Você precisa de [Claude Code](https://claude.com/claude-code), [Node.js](https://nodejs.org) 20 ou mais novo, [Python](https://python.org) 3.10 ou mais novo e [ffmpeg](https://ffmpeg.org).

```bash
git clone <endereço-deste-repositório>
cd video-de-sistema
claude
```

Depois é só pedir. Por exemplo:

> Faça um vídeo do meu sistema. Ele está rodando em http://localhost:3000

> Coloquei os prints do meu app na pasta entrada. Faça um vídeo de 1 minuto.

> Faça um vídeo do meu sistema parecido com o que está em entrada/exemplo.mp4

Na primeira vez, o Claude instala o que faltar. Você pode mostrar o sistema de três jeitos:

| O que você manda | O que o Claude faz |
|---|---|
| O endereço do sistema | Abre e fotografa as telas. Se tiver login, abre uma janela para **você** entrar |
| Prints na pasta `entrada/` | Usa as imagens e marca o que destacar |
| Uma gravação de tela | Extrai os quadros e entende o fluxo |

Antes de montar, ele mostra o roteiro para você aprovar. Depois, é só pedir ajustes em português mesmo: "troque a voz", "tire essa cena", "esse aviso está cobrindo o botão".

## Rodar o exemplo sem o Claude

```bash
npm install
npx playwright install chromium
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # Mac e Linux: .venv/bin/python
npm run exemplo
```

O vídeo sai em `exemplo/agenda-facil.mp4`.

## Privacidade

- O vídeo é montado no seu computador.
- A narração usa as vozes online da Microsoft (pacote `edge-tts`): **o texto das falas é enviado a esse serviço**.
- As telas que o Claude abre para montar o vídeo fazem parte da conversa com ele. Prefira dados de teste.
- As pastas `entrada/` e `projetos/` não vão para o git.

## Estrutura

| Pasta | |
|---|---|
| `.claude/skills/video-de-sistema/` | as instruções que o Claude segue e o [formato do roteiro](.claude/skills/video-de-sistema/formato.md) |
| `motor/` | captura de telas, narração, animação, trilha e montagem |
| `exemplo/` | um projeto completo, com um sistema fictício |
| `projetos/` | os seus vídeos |
