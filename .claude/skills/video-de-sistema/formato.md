# Formato dos arquivos

Um projeto é uma pasta:

```
projetos/meu-sistema/
  video.json        roteiro do vídeo
  captura.json      (opcional) como fotografar as telas
  telas/            imagens do sistema
  telas/alvos.json  posição dos botões e áreas, em pixels da imagem
  imagens/          (opcional) logo e ícone
  cenas.js          (opcional) tipos de cena próprios
  build/            arquivos gerados
```

## video.json

```json
{
  "arquivo": "agenda-facil",
  "marca": {
    "nome": "Agenda Fácil",
    "empresa": "Clínica Exemplo",
    "logo": "imagens/logo.png",
    "icone": "imagens/icone.png",
    "cores": { "principal": "#1d3fd1", "destaque": "#46feda", "texto": "#0b1348" }
  },
  "voz": { "nome": "pt-BR-ThalitaMultilingualNeural", "velocidade": "+5%" },
  "cenas": []
}
```

`logo`, `icone`, `cores` e `voz` são opcionais. Outras vozes: `pt-BR-FranciscaNeural`, `pt-BR-AntonioNeural`, `en-US-AvaMultilingualNeural` (lista completa com `python -m edge_tts --list-voices`).

### Em toda cena

| Campo | |
|---|---|
| `id` | nome único |
| `tipo` | `gancho`, `problema`, `revelacao`, `tela`, `passos` ou `final` |
| `narracao` | o que é falado; os tempos da animação saem daqui |
| `fala` | opcional: grafia como se pronuncia, quando a voz erra uma sigla ou nome |
| `respiro` | opcional: `[segundos antes, segundos depois]` da fala |

**`quando`**: um trecho que aparece na `narracao` (a animação acontece quando ele é falado) ou um número de segundos desde o começo da cena.

**Ícones** (`icone`): nomes do [Lucide](https://lucide.dev/icons), como `calendar`, `zap`, `check`, `file-text`, `bell`, `users`.

### gancho

```json
{ "id": "gancho", "tipo": "gancho",
  "narracao": "Na Clínica Exemplo, quantos pacientes você perde por falta de retorno?",
  "linha": "Na Clínica Exemplo,",
  "pergunta": "quantos pacientes você <em>perde</em> sem retorno?",
  "quandoPergunta": "quantos",
  "flutuantes": ["Paciente novo", "Retorno", "Remarcação", "Encaixe"] }
```

`<em>` destaca. A pergunta cabe em até duas linhas (cerca de 45 letras). Até 5 `flutuantes`.

### problema

```json
{ "id": "problema", "tipo": "problema",
  "narracao": "Antes, era caderno, telefone e uma planilha que ninguém atualizava.",
  "titulo": "Tudo era <em>manual</em>",
  "janelas": [
    { "nome": "Caderno de agenda", "linhas": ["09:00 Maria?", "09:00 João (encaixe)"], "quando": "caderno" },
    { "nome": "Telefone", "linhas": ["3 chamadas perdidas"], "quando": "telefone" }
  ],
  "planilha": { "nome": "pacientes.xlsx", "colunas": ["Paciente", "Retorno", "Situação"],
                "linhas": [["Maria", "?", "ligar"], ["João", "atrasado", "ligar"]], "quando": "planilha" },
  "etiquetas": [{ "texto": "ligar um por um", "quando": "telefone" }] }
```

Até 6 janelas (4 a 6 ficam melhor quando há planilha), cada uma com até 3 linhas curtas. Planilha com até 5 linhas.

### revelacao

```json
{ "id": "revelacao", "tipo": "revelacao",
  "narracao": "Por isso nasceu o Agenda Fácil: a agenda da clínica em um só lugar.",
  "slogan": "A agenda da clínica <b>em um só lugar</b>",
  "quandoSlogan": "a agenda",
  "recursos": [{ "icone": "calendar", "texto": "Agenda" }, { "icone": "bell", "texto": "Lembretes" }] }
```

Até 6 recursos.

### tela

```json
{ "id": "marcar", "tipo": "tela",
  "narracao": "Para marcar uma consulta, é só um clique, e o horário já aparece confirmado.",
  "rotulo": "Agenda",
  "titulo": "Marcou, <b>está confirmado.</b>",
  "imagem": "telas/agenda.png",
  "momentos": [
    { "quando": "marcar", "foco": "lista" },
    { "quando": "um clique", "foco": "botao", "clicar": "botao" },
    { "quando": "já aparece", "trocar": "telas/confirmado.png", "foco": "novo", "destacar": "novo" },
    { "quando": "confirmado", "aviso": { "icone": "check", "titulo": "Consulta confirmada", "texto": "Sem ligar para ninguém", "lado": "direita" } }
  ] }
```

Título em uma linha, com até 45 letras. Cada momento pode ter:

| Campo | |
|---|---|
| `foco` | aproxima a câmera de um alvo; `"tudo"` volta para a tela inteira |
| `zoom` | opcional: força a aproximação (1 a 2) |
| `clicar` | o cursor vai até o alvo e clica |
| `trocar` | muda para outra imagem (depois do clique, se houver). Use imagens com a mesma largura |
| `destacar` | contorna o alvo até a próxima mudança |
| `digitar` | `{ "alvo": "campo", "texto": "Maria Silva" }` escreve no campo |
| `aviso` | cartão no canto de baixo: `icone`, `titulo`, `texto`, `lado` (`esquerda` ou `direita`) |
| `mais` | segundos somados ao `quando` |

Um alvo é um nome de `telas/alvos.json` ou um retângulo `[x, y, largura, altura]` em pixels da imagem. Dois momentos com `foco` precisam de pelo menos 1 segundo entre si.

### passos

```json
{ "id": "lembrete", "tipo": "passos",
  "narracao": "E o sistema ainda avisa sozinho: escolhe quem tem consulta amanhã, envia a mensagem e guarda a resposta.",
  "rotulo": "Lembretes automáticos",
  "titulo": "O paciente é avisado <b>sem ninguém ligar.</b>",
  "janela": "Assistente de lembretes",
  "imagem": "telas/lembretes.png",
  "passos": [
    { "icone": "calendar-search", "texto": "Escolhe quem avisar", "quando": "escolhe" },
    { "icone": "send", "texto": "Envia a mensagem", "quando": "envia" },
    { "icone": "check-check", "texto": "Guarda a resposta", "quando": "guarda" }
  ],
  "aviso": { "icone": "bell", "titulo": "Menos faltas", "texto": "Todo mundo avisado na véspera", "quando": "guarda", "lado": "direita" } }
```

Até 4 passos de até 26 letras. Uma imagem alta rola devagar dentro da janela.

### final

```json
{ "id": "final", "tipo": "final",
  "narracao": "Agenda Fácil, da Clínica Exemplo. Menos telefone, mais pacientes atendidos.",
  "slogan": "Menos telefone. <b>Mais pacientes atendidos.</b>",
  "quandoSlogan": "Menos",
  "rodape": "Unidade Centro · Unidade Norte" }
```

## captura.json

```json
{
  "base": "http://localhost:3000",
  "entrada": "/login",
  "largura": 1440,
  "telas": [
    { "nome": "agenda", "url": "/agenda", "altura": 900,
      "alvos": { "lista": "table", "botao": "role=button[name='Marcar consulta']" } },
    { "nome": "confirmado", "antes": [{ "clicar": "role=button[name='Marcar consulta']" }, { "esperar": 800 }],
      "alvos": { "novo": "tr.novo" } }
  ]
}
```

- `base`: o endereço do sistema (ou uma pasta de páginas HTML dentro do projeto).
- `entrada`: página aberta pelo `--login`.
- `altura`: aumente para a captura incluir o que está abaixo da dobra.
- `antes`: ações antes da foto: `clicar`, `preencher: [seletor, texto]`, `escolher: [seletor, valor]`, `esperar` (ms). Sem `url`, continua da tela anterior.
- `alvos`: seletores do Playwright. As posições vão para `telas/alvos.json`.
