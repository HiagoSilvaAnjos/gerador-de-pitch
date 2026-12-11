---
name: video-de-sistema
description: Cria um vídeo de apresentação narrado, com animações e trilha, de um sistema ou aplicativo, a partir de prints, de um vídeo ou do acesso a ele. Use quando a pessoa pedir um vídeo, demo, apresentação ou propaganda do sistema, produto ou projeto dela.
---

# Vídeo de sistema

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

Peça o que faltar, de uma vez só e sem formulário longo:

1. **O sistema:** pelo menos uma destas opções.
   - **Acesso:** o endereço dele rodando (local ou na internet).
   - **Prints:** imagens das telas, que a pessoa coloca em `entrada/`.
   - **Vídeo:** uma gravação de tela, em `entrada/`.
   - O código do sistema, se ela quiser mostrar, ajuda a entender as funções.
2. **O básico:** nome do sistema, nome da empresa, quem vai assistir, como o trabalho era feito antes e o que ela mais quer destacar.
3. **Estilo:** o padrão deste projeto, ou vídeos de exemplo que ela goste.
4. **Opcional:** logo, cores, duração desejada.

Se ela deu uma gravação ou vídeos de exemplo, olhe-os:

```bash
.venv/Scripts/python motor/referencia.py entrada/exemplo.mp4 projetos/<nome>/referencia
```

Abra `folha.jpg` e `fala.txt`. De um exemplo, aproveite o ritmo, a ordem das ideias e o tom, e não copie textos nem imagens. De uma gravação do sistema, descubra as telas e o fluxo; os quadros em `quadros/` podem virar telas do vídeo. Se ela mandar um link de vídeo que você não consegue assistir, peça o arquivo.

## 3. Escrever o roteiro e mostrar antes de montar

Estrutura padrão (adapte ao sistema):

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
