# Gerador de Pitch

Transforme o seu projeto em um vídeo de apresentação conversando com o [Claude Code](https://claude.com/claude-code). Você mostra o sistema do jeito que quiser, o Claude escreve o roteiro, monta as cenas, grava a narração e entrega o `.mp4`.

![Quadros do vídeo de exemplo](docs/exemplo.jpg)

*Quadros do vídeo de exemplo, de um sistema fictício.*

## O que o vídeo tem

- Narração em português (ou outro idioma), com trilha e efeitos sonoros.
- Suas telas reais, com a câmera aproximando, o cursor clicando e destaques no que importa.
- Cenas prontas: pergunta de abertura, "como era antes", apresentação do sistema, funcionalidades, automação passo a passo e encerramento.
- 1920×1080, com a duração que você pedir.

## Começar

Você precisa de [Claude Code](https://claude.com/claude-code), [Node.js](https://nodejs.org) 22 ou mais novo, [Python](https://python.org) 3.10 ou mais novo e [ffmpeg](https://ffmpeg.org).

```bash
git clone https://github.com/HiagoSilvaAnjos/gerador-de-pitch.git
cd gerador-de-pitch
claude
```

Depois é só pedir. Na primeira vez, o Claude instala o que faltar.

## O que você pode mandar

Quanto mais contexto, mais fiel fica o vídeo. Pode misturar à vontade.

| Você manda | Como | O que o Claude faz |
|---|---|---|
| **O código do seu projeto** | `claude --add-dir "caminho/do/projeto"`, ou diga o caminho | Lê para entender as funções, os textos e as cores. Se você deixar, roda com dados de teste e fotografa as telas |
| **O link do sistema** | cole o endereço | Abre e fotografa as telas. Se tiver login, abre uma janela para **você** entrar |
| **Prints** | pasta `entrada/` | Usa as imagens e marca o que destacar |
| **Gravação de tela** | pasta `entrada/` | Extrai os quadros e entende o fluxo |
| **Documentos** | pasta `entrada/`: PDF, Word, PowerPoint, Excel ou texto | Lê para entender o processo e escrever o roteiro |
| **Vídeos de referência** | link do YouTube ou arquivo | Assiste, analisa ritmo, estrutura e estilo, e faz o seu parecido. Sem referência, usa o estilo padrão |

## Exemplos de pedidos

> O código do meu sistema está em C:\Projetos\minha-loja. Faça um vídeo de 1 minuto sobre ele.

> Faça um pitch do meu sistema (http://localhost:3000) no estilo deste vídeo: https://www.youtube.com/watch?v=...

> Coloquei os prints e o manual na pasta entrada. Quero apresentar para a diretoria.

Antes de montar, o Claude mostra o roteiro para você aprovar. Depois, é só pedir ajustes em português mesmo: "troque a voz", "tire essa cena", "esse aviso está cobrindo o botão".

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
- O que o Claude lê para montar o vídeo (código, telas, documentos) faz parte da conversa com ele. Prefira dados de teste.
- As pastas `entrada/` e `projetos/` não vão para o git.
- Um vídeo de referência é baixado só para a análise e apagado em seguida. Use como inspiração de estilo: o conteúdo continua sendo de quem fez.

## Estrutura

| Pasta | |
|---|---|
| `.claude/skills/gerador-de-pitch/` | as instruções que o Claude segue e o [formato do roteiro](.claude/skills/gerador-de-pitch/formato.md) |
| `motor/` | captura de telas, leitura de documentos e referências, narração, animação, trilha e montagem |
| `exemplo/` | um projeto completo, com um sistema fictício |
| `projetos/` | os seus vídeos |

## Licença

[MIT](LICENSE): use, adapte e distribua à vontade, mantendo o aviso de autoria.
