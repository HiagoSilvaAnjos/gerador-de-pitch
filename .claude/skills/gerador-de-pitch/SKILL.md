---
name: gerador-de-pitch
description: Cria um vídeo de pitch narrado, com animações e trilha, de um sistema, aplicativo ou projeto, a partir do código, de um link, de prints, de gravações, de documentos e de vídeos de referência (inclusive do YouTube). Use quando a pessoa pedir um vídeo, pitch, demo, apresentação ou propaganda do sistema, produto ou projeto dela.
---

# Gerador de pitch

Você vai produzir um vídeo 1920x1080 de 45 a 120 segundos: narração, telas reais do sistema com câmera, cursor e destaques, trilha e efeitos. O motor está em `motor/` e lê um único arquivo de roteiro, o `video.json`. O formato completo está em [formato.md](formato.md); leia antes de escrever o roteiro. Há um projeto pronto em `exemplo/`.

Fale com a pessoa no idioma dela, em linguagem simples. Ela pode não ser programadora.

## 1. Preparar o ambiente (só na primeira vez)

Confira o que já existe antes de instalar: `node_modules/`, `.venv/`, `ffmpeg -version`.

```bash
npm install
npx playwright install chromium
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # no Mac e no Linux: .venv/bin/python
```

Se faltar o ffmpeg, explique como instalar (`winget install ffmpeg`, `brew install ffmpeg` ou o gerenciador do Linux) e peça permissão antes de instalar.

## 2. Entender o sistema

Aceite tudo o que a pessoa tiver; quanto mais contexto, mais fiel o vídeo. Ela pode mandar várias coisas juntas:

| Ela manda | O que fazer |
|---|---|
| A pasta do projeto (o código) | Ler para entender o sistema (veja abaixo) |
| O endereço do sistema rodando | Fotografar as telas (passo 4) |
| Link do site ou da documentação do produto | Abrir e ler |
| Prints | Abrir cada um; podem virar telas do vídeo |
| Gravação de tela | `motor/referencia.py`, para ver o fluxo e ouvir a fala |
| Documentos (manual, processo, proposta) | PDF, texto e imagem: ler direto. Word, PowerPoint e Excel: `motor/documentos.py` |
| Vídeos de referência (link do YouTube ou arquivo) | `motor/referencia.py` e fazer no mesmo estilo (veja abaixo) |

Os arquivos ficam em `entrada/`, ou em qualquer caminho que ela indicar.

```bash
.venv/Scripts/python motor/documentos.py entrada/manual.docx entrada/apresentacao.pptx
.venv/Scripts/python motor/referencia.py entrada/gravacao.mp4 projetos/<nome>/gravacao
```

De uma gravação do sistema, os quadros em `quadros/` podem virar telas do vídeo.

Depois de olhar o material, pergunte de uma vez só o que ele não respondeu: nome do sistema e da empresa, quem vai assistir, como o trabalho era feito antes, o que ela mais quer destacar, e se tem vídeo de referência, logo, cores ou duração em mente.

### Quando ela mostra o código do projeto

Ela pode dizer o caminho da pasta, ou abrir o Claude Code com `claude --add-dir <pasta-do-projeto>`.

- Leia o README, a documentação, as páginas ou rotas, os textos das telas e os dados de exemplo. Daí saem os nomes reais das funções, o fluxo de uso, as cores e o logo.
- Confira no código antes de afirmar na narração que o sistema faz algo.
- Para capturar as telas, você pode rodar o sistema, com o ok dela: siga as instruções do projeto, use um banco separado com dados fictícios e portas diferentes das que ela já usa, e pare só o que você iniciou.
- Só leia o projeto. Não altere nem faça commit nele, e não copie código, `.env` ou chaves para cá.

### Vídeos de referência

```bash
.venv/Scripts/python motor/referencia.py "https://www.youtube.com/watch?v=..." projetos/<nome>/referencia-1
.venv/Scripts/python motor/referencia.py entrada/exemplo.mp4 projetos/<nome>/referencia-2
```

O link é baixado só para a análise e apagado em seguida. Se falhar (vídeo privado ou bloqueado), peça o arquivo; não tente contornar.

Abra as imagens `folha-*.jpg` e o `fala.txt` de cada um e anote: a ordem das ideias, quanto dura cada parte, o ritmo dos cortes, como textos e telas entram, as cores e o tom da voz. Para um detalhe, abra a imagem em `quadros/`. Diga à pessoa em poucas linhas o que vai aproveitar e faça o vídeo dela nessa estrutura: ordem e duração das cenas, cores, voz e, se o estilo padrão não der conta, tipos de cena próprios em `cenas.js`.

Copie o jeito, não o conteúdo: nada de textos, imagens, música ou marca do vídeo de referência. Sem referência, use o estilo padrão.

## 3. Escrever o roteiro e mostrar antes de montar

Estrutura padrão (adapte ao sistema, ou siga a do vídeo de referência):

| Ordem | Tipo | O que faz | Duração |
|---|---|---|---|
| 1 | `gancho` | Uma pergunta sobre a dor de quem assiste, citando a empresa | 5–7 s |
| 2 | `problema` | Como era antes: janelas, planilhas, retrabalho | 7–9 s |
| 3 | `revelacao` | O nome do sistema e o que ele resolve | 5–7 s |
| 4 | `tela` (várias) | Uma função por cena, na ordem em que a pessoa usa | 5–10 s cada |
| 5 | `passos` | A automação mais impressionante, passo a passo | 8–12 s |
| 6 | `final` | Nome, slogan e empresa | 6–8 s |

Regras da narração:

- Frases curtas, de conversa. Cerca de 2,5 palavras por segundo.
- Fale do que muda para a pessoa, não da tecnologia.
- Só afirme o que o sistema faz de verdade. Não invente números, clientes nem resultados; se não há métricas, não cite.
- Siglas e nomes em outro idioma podem sair errados: use o campo `fala` com a grafia como se pronuncia.

Mostre à pessoa o roteiro (só as falas, uma por cena) e a duração estimada, e espere o ok.

## 4. Conseguir as telas

Guarde tudo em `projetos/<nome>/`, que fica fora do git.

**Com acesso ao sistema:** escreva `captura.json` e rode:

```bash
node motor/capturar.mjs projetos/<nome>
```

Se houver login, rode antes com `--login`: abre uma janela e **a própria pessoa** entra. Nunca peça nem digite senha. A sessão fica em `sessao.local.json`; apague quando terminar.

**Com prints:** copie para `projetos/<nome>/telas/` e anote em `telas/alvos.json` a posição, em pixels da imagem, do que vai ser destacado ou clicado. Leia cada imagem para medir.

Cuidados:

- Prefira um ambiente de teste com dados fictícios. Ao capturar, não crie, apague nem envie nada em um sistema real sem a pessoa autorizar.
- Se as telas mostrarem dados pessoais ou sigilosos (nomes, documentos, valores de clientes), avise a pessoa e troque ou cubra antes de usar.

## 5. Montar o `video.json` e conferir

Antes da primeira narração, avise: **o texto das falas é enviado ao serviço de voz online da Microsoft**. Só siga com o ok dela.

```bash
node motor/gerar.mjs projetos/<nome> --previa
```

Abra `build/previa.jpg` (uma cena por linha: meio e fim) e corrija até ficar limpo:

- texto ou título cortado, ou passando da largura;
- aviso cobrindo o que está sendo mostrado;
- câmera apontando para o lugar errado ou perto demais;
- quadro vazio ou tela de login no lugar do sistema.

Para conferir um instante específico (um clique, um texto sendo digitado), use os tempos de `build/timeline.json`:

```bash
node motor/render.mjs projetos/<nome> --quadros 18.5,21
```

A narração só é regravada quando o texto muda.

## 6. Gerar e entregar

```bash
node motor/gerar.mjs projetos/<nome>
```

Leva alguns minutos; rode em segundo plano. Depois confira a duração e, se quiser checar a pronúncia, `motor/conferir.py`. Envie o arquivo `.mp4` à pessoa, diga a duração e que você não consegue ouvir o áudio, então vale ela assistir com som.

Nos ajustes que ela pedir, mude só o necessário, rode a prévia e gere de novo.

## Quando o estilo padrão não basta

Crie `projetos/<nome>/cenas.js` com um tipo próprio. Ele recebe `(root, scene, context)`, monta o HTML em `root` e devolve uma função `(t) => {}` que desenha o instante `t` em segundos. Use as peças de `context.ui` (veja `motor/player/base.js`) e nunca animações por relógio (CSS animation, `setTimeout`), porque o vídeo é desenhado quadro a quadro.

```js
export default {
  numero(root, scene, { ui, sfx }) {
    root.classList.add("white");
    const text = ui.add(root, `<div class="center tagline" style="top:480px">${scene.texto}</div>`);
    sfx(0.4, "pop");
    return (t) => ui.rise(text, t, 0.4);
  },
};
```
