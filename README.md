<div align="center">

# Visualizador de Arquivo Binário — CRUD de Produtos

### Trabalho Prático 4 — Projeto Extensionista

**Algoritmos e Estruturas de Dados III** · Ciência da Computação · PUC Minas — Coração Eucarístico  

Prof. Marcos André S. Kutova · 2º semestre de 2026

**Aplicação online:** [nxtbhz.github.io/tp4](https://nxtbhz.github.io/tp4/) · **Vídeo de demonstração:** [youtu.be/cx7ybGoBI1Y](https://youtu.be/cx7ybGoBI1Y) · **Formulário de avaliação:** [forms.gle/Ex7aS9XeBdRHeMmr8](https://forms.gle/Ex7aS9XeBdRHeMmr8)

</div>

## Participantes

| Nome |
|------|
| Arthur Mendes Lima |
| Gabriel Teodoro Gomes |
| Jean Carlos Lopes Lellis |
| Nicolas Alexandre Torres Dias |

## Sumário

1. [Descrição do sistema](#1-descrição-do-sistema)
2. [Como executar](#2-como-executar)
3. [Estrutura binária do arquivo](#3-estrutura-binária-do-arquivo)
4. [Telas do sistema](#4-telas-do-sistema)
5. [Classes criadas e utilizadas](#5-classes-criadas-e-utilizadas)
6. [Operações especiais implementadas](#6-operações-especiais-implementadas)
7. [Avaliação extensionista com usuários](#7-avaliação-extensionista-com-usuários)
8. [Checklist oficial](#8-checklist-oficial)

---

## 1. Descrição do sistema

Este projeto extensionista consiste em uma aplicação web interativa criada apenas com **HTML, CSS e JavaScript puro** para auxiliar estudantes de **Algoritmos e Estruturas de Dados III** a compreenderem, na prática e byte a byte, como registros de tamanho variável são organizados e manipulados em um arquivo binário sequencial.

A aplicação implementa o **CRUD completo (inclusão, consulta/busca, alteração e exclusão)** da entidade `Produto`, além da operação de **compactação (reorganização física)** do arquivo. Seguindo estritamente a regra do trabalho:

* **Nenhum vetor de objetos** é mantido em memória ou salvo no navegador.
* O único dado persistido na API `localStorage` (chave `aeds3_tp4_arquivo_produtos_bytes`) é um **vetor de números inteiros de 8 bits com sinal (`Int8Array`, valores de `-128` a `127`)** que representa fielmente o conteúdo binário do arquivo.
* Todas as conversões entre tipos primitivos/strings/datas e vetores de bytes são realizadas com a biblioteca `ByteStream.js` disponibilizada pelo professor.

---

## 2. Como executar

A forma mais simples é acessar a versão publicada no GitHub Pages: **https://nxtbhz.github.io/tp4/**. Cada navegador mantém o seu próprio vetor de bytes no `localStorage`, então os testes de um usuário não interferem nos de outro.

Por utilizar apenas HTML, CSS e JavaScript nativos sem empacotadores ou dependências externas, também é possível abrir o arquivo `index.html` diretamente em qualquer navegador moderno (duplo clique) ou servi-lo localmente:

```bash
# Opção 1: abrir diretamente no navegador
xdg-open index.html   # Linux (ou clique duas vezes em index.html no Windows/macOS)

# Opção 2: servidor estático simples
python3 -m http.server 8000
# Acesse http://localhost:8000
```

> **Dica:** O botão **Carregar exemplos** no topo da página insere 3 produtos diretamente no vetor de bytes usando `ArquivoProdutos.create()`, facilitando a exploração imediata. O botão **Limpar arquivo** reinicia o `localStorage` com apenas os 4 bytes do cabeçalho (`[0, 0, 0, 0]`).

---

## 3. Estrutura binária do arquivo

O vetor de bytes armazenado no `localStorage` reproduz o formato binário big-endian (`DataOutputStream` do Java) estudado em sala:

### Cabeçalho do arquivo (4 bytes — offsets `0..3`)

| Offset | Tamanho | Tipo (`ByteStream`) | Descrição |
|---|---|---|---|
| `0..3` | 4 bytes | `int` (`writeInt` / `readInt`) | `ultimoId`: último ID sequencial gerado pelo arquivo (inicia em `0`). |

### Estrutura de cada registro (a partir do offset `4`)

| Campo | Tamanho | Tipo (`ByteStream`) | Descrição |
|---|---|---|---|
| **Lápide** | 1 byte | `byte` (`writeByte` / `readByte`) | `' '` (`32` / `0x20`) para registro ativo; `'*'` (`42` / `0x2A`) para registro excluído. |
| **Tamanho do slot** | 2 bytes | `short` (`writeShort` / `readShort`) | Comprimento em bytes reservado ao corpo do registro. |
| `id` | 4 bytes | `int` (`writeInt` / `readInt`) | Identificador sequencial exclusivo do produto. |
| `nome` | `2 + N` bytes | `String` (`writeString` / `readString`) | 2 bytes (`short` sem sinal) com o tamanho UTF-8 seguidos dos `N` bytes do texto em UTF-8. |
| `preco` | 8 bytes | `double` (`writeDouble` / `readDouble`) | Preço unitário em ponto flutuante de precisão dupla (IEEE 754). |
| `estoque` | 2 bytes | `short` (`writeShort` / `readShort`) | Quantidade em estoque (`0` a `32.767`). |
| `dataCadastro` | 4 bytes | `Date` (`writeDate` / `readDate`) | Dias desde `01/01/1970` UTC (*epoch day*). |
| `ativo` | 1 byte | `boolean` (`writeBoolean` / `readBoolean`) | `1` (`true`) para produto ativo ou `0` (`false`) para inativo. |
| *Sobra opcional* | `0+` bytes | preenchimento `0x00` | Espaço livre residual dentro do slot quando uma alteração diminui o nome do produto. |

---

## 4. Telas do sistema

### Painel CRUD e Mapa Visual do Vetor de Bytes (modo Hexadecimal)

A tela abaixo mostra o arquivo após carregar 3 produtos de exemplo, alterar o Produto `#2` para um nome menor (*in-place*, gerando 4 bytes de sobra `00` nos offsets `78..81`) e excluir logicamente o Produto `#3` (marcando a lápide `2A` / `'*'` em vermelho no offset `82`):

![Painel CRUD e Mapa Visual do Vetor de Bytes](imagens/tp4-01-crud-mapa-bytes.png)

### Estrutura Física por Segmentos e Vetor Bruto no `localStorage`

Logo abaixo da grade contígua, o sistema detalha os intervalos de bytes de cada campo por registro e permite inspecionar o vetor de números inteiros (`-128..127`) gravado diretamente no `localStorage`:

![Estrutura Física por Segmentos e conteúdo bruto no localStorage](imagens/tp4-02-segmentos-localstorage.png)

---

## 5. Classes criadas e utilizadas

```
TP4/
├── index.html            Estrutura semântica da página e controles do CRUD
├── style.css             Estilização responsiva e paleta de cores por campo binário
├── ByteStream.js         Biblioteca de conversão primitivos ↔ Int8Array fornecida pelo professor
├── Produto.js            Classe Produto (validação, serialização, deserialização e mapa de offsets)
├── ArquivoProdutos.js    Classe ArquivoProdutos (CRUD, busca, compactação e inspeção sobre Int8Array)
└── app.js                Classe ControladorVisualizacao (eventos de tela e renderização dos bytes)
```

| Classe / Módulo | Arquivo | Responsabilidade |
|---|---|---|
| `ByteStream` | `ByteStream.js` | Biblioteca fornecida pelo Prof. Marcos Kutova para converter tipos primitivos, `String` UTF-8 e `Date` em `Int8Array` big-endian e vice-versa. |
| `Produto` | `Produto.js` | **Criada.** Modela a entidade, valida limites dos tipos (`short`, UTF-8, `Date`), serializa em `toByteArray()`, reconstrói em `fromByteArray()` e calcula os intervalos exatos de bytes de cada atributo em `descreverCampos()`. |
| `ArquivoProdutos` | `ArquivoProdutos.js` | **Criada.** Gerencia o vetor de bytes no `localStorage` (`lerBytes`, `salvarBytes`, `limpar`) e executa `create`, `read`, `search`, `update`, `delete`, `compactar` e `inspecionarEstrutura` exclusivamente sobre o `Int8Array`. |
| `ControladorVisualizacao` | `app.js` | **Criada.** Conecta os formulários às operações de `ArquivoProdutos`, alterna a visualização entre Hexadecimal (`00..FF`) e `Int8` (`-128..127`), atualiza o inspetor de bytes e renderiza a grade colorida e os segmentos físicos. |

---

## 6. Operações especiais implementadas

1. **Persistência exclusiva em vetor de bytes (`localStorage`)**  
   `ArquivoProdutos.salvarBytes()` grava apenas `JSON.stringify(Array.from(int8Array))` no `localStorage`, e `lerBytes()` reconstrói o `Int8Array` a cada operação. Nenhuma lista de objetos fica armazenada: até a tabela de consulta é montada em tempo real varrendo o vetor de bytes do offset `4` até o final.

2. **Inclusão sequencial com atualização de cabeçalho (`create`)**  
   Lê `ultimoId` nos bytes `0..3` com `ByteStream.readInt`, calcula `novoId = ultimoId + 1`, reescreve o cabeçalho nos bytes `0..3` e anexa `[lápide ' ', tamanho short, bytes do Produto]` ao final do `Int8Array`.

3. **Alteração com tratamento de tamanho variável (`update`)**  
   * **Atualização *in-place* (`novoCorpo.length <= tamanhoSlot`)**: quando o registro alterado cabe no espaço original, os novos bytes sobrescrevem o corpo no mesmo endereço, o indicador `tamanhoSlot` é mantido e os bytes excedentes do slot são zerados (`0x00`) e destacados em cinza como **sobra / fragmentação interna**.
   * **Realocação no fim do arquivo (`novoCorpo.length > tamanhoSlot`)**: quando o nome do produto cresce e o registro não cabe no slot atual, o byte da lápide do registro antigo recebe `'*'` (`42` / `0x2A`) e o novo registro completo é gravado ao final do vetor de bytes.

4. **Exclusão lógica por lápide (`delete`)**  
   Percorre os registros saltando de slot em slot (`offset += 3 + tamanhoSlot`) até localizar o `id` ativo e substitui apenas o byte da lápide por `'*'` (`0x2A`). Os bytes antigos permanecem visíveis de forma esmaecida no mapa para demonstrar aos alunos que a exclusão lógica não apaga imediatamente o conteúdo físico do disco.

5. **Compactação / Reorganização física (`compactar`)**  
   Reconstrói um novo `Int8Array` mantendo o `ultimoId` do cabeçalho e copiando apenas os registros com lápide ativa (`' '`), re-serializados sem sobras internas, eliminando a fragmentação deixada por exclusões e alterações.

6. **Inspeção visual interativa byte a byte (`inspecionarEstrutura`)**  
   Cada byte recebe uma cor correspondente ao seu papel (cabeçalho, lápide ativa/excluída, indicador de tamanho, `id`, prefixo UTF-8, texto UTF-8, `preco`, `estoque`, `dataCadastro`, `ativo`, sobra ou corpo excluído). Ao passar o mouse ou clicar sobre qualquer célula, o inspetor exibe seu offset decimal, valor em hexadecimal, valor `Int8` com sinal e o valor decodificado do campo.

---

## 7. Avaliação extensionista com usuários

### Perspectiva extensionista e público-alvo

O projeto foi concebido como recurso didático aberto para estudantes do curso de **Ciência da Computação da PUC Minas (Coração Eucarístico)** e de outras instituições que cursam ou já cursaram **Algoritmos e Estruturas de Dados III**, apoiando a visualização prática de conceitos abstratos de manipulação de arquivos binários (cabeçalho, lápides, indicadores de tamanho, codificação UTF-8/big-endian e fragmentação).

Seguindo o plano de trabalho cadastrado no APC:

* **Necessidade:** os alunos precisam de soluções de visualização para compreender melhor como as estruturas de dados da disciplina são armazenadas em arquivo.
* **Público-alvo:** alunos de cursos de computação que cursam ou já cursaram AEDs III e precisam de mais clareza para entender o funcionamento dessas estruturas.
* **Beneficiários diretos:** cerca de 35 alunos do curso de Ciência da Computação do Coração Eucarístico.
* **Intervenção:** desenvolvimento e publicação da aplicação web de visualização ([nxtbhz.github.io/tp4](https://nxtbhz.github.io/tp4/)) e teste com pelo menos 10 alunos que cursam ou já cursaram AEDs III, com avaliação da percepção de utilidade e usabilidade.

### Cronograma

| Atividade | Período | Situação |
|---|---|---|
| 1 — Construção da visualização | 16/10/2026 a 17/11/2026 | Concluída (aplicação publicada no GitHub Pages) |
| 2 — Avaliação de usabilidade | 18/11/2026 a 01/12/2026 | Concluída (10 participantes; resultados abaixo) |
| 3 — Elaboração do relatório da atividade no APC | 02/12/2026 a 15/12/2026 | Em preparação |

### Procedimento de avaliação

1. O participante acessa a aplicação online em **https://nxtbhz.github.io/tp4/** (computador ou celular; nada precisa ser instalado).
2. Executa, sem treinamento prévio, as tarefas do roteiro de teste abaixo.
3. Responde ao formulário **https://forms.gle/Ex7aS9XeBdRHeMmr8**, com as afirmativas em escala Likert e um campo aberto para comentários e sugestões.

### Roteiro de teste aplicado aos usuários

Os estudantes convidados executam individualmente as seguintes tarefas na aplicação:

1. Clique em **Limpar arquivo** e observe no mapa que restam apenas os **4 bytes amarelos do cabeçalho** (`00 00 00 00`, `ultimoId = 0`).
2. **Cadastre** o produto `Caderno Universitário`, preço `34.90`, estoque `50`, data `10/02/2026` e marque como ativo. Observe os bytes criados, identificando a lápide `' '` (`0x20`), o tamanho do registro e os bytes UTF-8 do nome (incluindo o caractere acentuado `á` ocupando 2 bytes em UTF-8).
3. Cadastre um segundo produto chamado `Caneta Azul`, preço `4.50`, estoque `120`, data `12/02/2026`.
4. Use o campo de **Busca** para localizar `Caderno`, clique no botão **Bytes** da linha encontrada e passe o mouse sobre os bytes laranjas para conferir o campo `preco (double)`.
5. Clique em **Alterar** no produto `Caderno Universitário`, reduza o nome para `Caderno` e salve. Observe no mapa os bytes cinzas de **sobra / fragmentação** criados ao final do mesmo slot (*atualização in-place*).
6. Clique novamente em **Alterar** nesse mesmo produto, mude o nome para `Caderno Universitário Capa Dura 10 Matérias` e salve. Observe que o slot antigo recebeu a **lápide vermelha `'*'` (`0x2A`)** e o registro atualizado foi realocado no fim do vetor de bytes.
7. **Exclua** o produto `Caneta Azul`, observe sua lápide mudar para `'*'` e, por fim, clique em **Compactar arquivo** para remover fisicamente os espaços inativos.

> O roteiro foi conferido pelo grupo antes da divulgação: no passo 5 o registro permanece no endereço `4` com 15 bytes de sobra; no passo 6 ele é realocado para o endereço `85`; após o passo 7, a compactação reduz o arquivo de 154 para 73 bytes, mantendo apenas o produto alterado.

### Questionário de Utilidade e Usabilidade (Escala Likert)

Após concluir o roteiro, cada participante avalia as afirmativas abaixo, exatamente como aparecem no formulário, na escala **1 — Discordo totalmente · 2 — Discordo · 3 — Neutro · 4 — Concordo · 5 — Concordo totalmente**:

| Item | Afirmativa | Dimensão |
|---|---|---|
| 1 | A aplicação me ajuda a compreender como estruturas de dados são armazenadas em arquivos binários. | Utilidade |
| 2 | A visualização dos dados em vetor de bytes facilita o entendimento das operações de baixo nível. | Utilidade |
| 3 | As funções principais de incluir, consultar, alterar e excluir produtos são fáceis de encontrar e usar. | Usabilidade |
| 4 | As mensagens exibidas pelo sistema (de sucesso ou erro) são claras e úteis durante a manipulação dos registros. | Usabilidade |
| 5 | A aplicação é intuitiva, mesmo para quem a usa pela primeira vez sem treinamento prévio. | Usabilidade |
| 6 | A representação visual por cores para identificar os registros e campos no vetor de bytes é eficiente. | Utilidade / Visualização |
| 7 | De modo geral, estou satisfeito(a) com a experiência de uso da aplicação desenvolvida. | Satisfação geral |

O formulário também traz dois campos opcionais: nome completo e comentários ou sugestões de melhoria.

### Resultados da avaliação com alunos

Participaram **10 alunos**, que executaram o roteiro de teste e responderam ao formulário.

#### Respostas individuais

| Participante | Item 1 | Item 2 | Item 3 | Item 4 | Item 5 | Item 6 | Item 7 |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Leonardo Fonseca Brito | 5 | 5 | 5 | 5 | 5 | 5 | 5 |
| Enzo | 5 | 5 | 5 | 5 | 5 | 5 | 5 |
| Heitor Lima Moreira | 5 | 5 | 5 | 5 | 5 | 5 | 5 |
| Gabriel Lima Emerique Caldeira | 5 | 5 | 5 | 5 | 5 | 5 | 5 |
| João Pedro Dias | 5 | 5 | 5 | 5 | 5 | 5 | 5 |
| Eduardo de Paiva Dias | 5 | 5 | 5 | 5 | 5 | 5 | 5 |
| Hector Carvalho | 5 | 5 | 5 | 5 | 5 | 5 | 5 |
| Maria Clara Galvão | 5 | 4 | 4 | 5 | 5 | 5 | 4 |
| Gabriel Soares | 4 | 5 | 4 | 4 | 4 | 5 | 5 |
| Lucas Oliveira | 5 | 5 | 4 | 5 | 4 | 5 | 5 |

#### Médias por item

| Item | Afirmação resumida | Dimensão | Média das respostas (1 a 5) |
|:---:|---|---|:---:|
| 1 | Compreensão do armazenamento em arquivos binários | Utilidade | **4,90** |
| 2 | Entendimento das operações em vetor de bytes | Utilidade | **4,90** |
| 3 | Facilidade para localizar e usar as funções do CRUD | Usabilidade | **4,70** |
| 4 | Clareza e utilidade das mensagens do sistema | Usabilidade | **4,90** |
| 5 | Intuitividade no primeiro uso sem treinamento | Usabilidade | **4,80** |
| 6 | Eficiência da representação por cores dos campos | Utilidade / Visual | **5,00** |
| 7 | Satisfação geral com a experiência de uso | Geral | **4,90** |

**Análise dos resultados:**  
Os 10 estudantes avaliados classificaram a ferramenta de maneira amplamente positiva em todas as dimensões (médias entre `4,70` e `5,00`), com nota máxima unânime (`5,00`) para a **representação visual por cores dos registros e campos no vetor de bytes** e média `4,90` tanto na **utilidade didática sobre arquivos binários e vetor de bytes** quanto na **clareza das mensagens e satisfação geral**, além de elogios no campo aberto de comentários. As menores médias relativas concentraram-se na facilidade de localizar e usar todas as funções do CRUD (`4,70`) e na intuitividade inicial sem treinamento (`4,80`), indicando que, embora todos tenham concordado ou concordado totalmente, incluir dicas curtas na própria tela sobre o comportamento de alteração *in-place* versus realocação pode facilitar ainda mais o primeiro uso em versões futuras.

---

## 8. Checklist oficial

* **A página web com a visualização interativa do CRUD de produtos foi criada?**  
  **Sim.** A aplicação permite incluir, consultar/buscar, alterar, excluir e compactar produtos operando exclusivamente sobre um vetor de bytes (`Int8Array`) salvo no `localStorage`, exibindo um mapa colorido interativo de todos os bytes e campos. Está publicada em https://nxtbhz.github.io/tp4/.

* **Há um vídeo de até 5 minutos demonstrando o uso da visualização?**  
  **Sim.** O vídeo de demonstração, com captura de tela e narração, está publicado em https://youtu.be/cx7ybGoBI1Y.

* **O trabalho foi criado apenas com HTML, CSS e JS?**  
  **Sim.** Todo o sistema foi construído exclusivamente com HTML5 (`index.html`), CSS3 (`style.css`) e JavaScript puro (`ByteStream.js`, `Produto.js`, `ArquivoProdutos.js` e `app.js`), sem frameworks ou bibliotecas externas.

* **O relatório do trabalho foi entregue no APC?**  
  **Não, ainda não.** Pelo cronograma do plano de trabalho no APC, a avaliação com usuários vai até 01/12/2026 e o relatório é elaborado entre 02/12 e 15/12/2026. Os resultados da avaliação (seção 7) já estão consolidados e serão enviados no APC dentro desse prazo; este item será atualizado quando a entrega for feita.

* **O trabalho está completo e funcionando sem erros de execução?**  
  **Sim.** Todas as operações de inclusão, busca por ID/nome, alteração *in-place*, alteração com realocação por estouro de slot, exclusão lógica por lápide (`'*'`), compactação física e persistência no `localStorage` foram validadas sem erros, inclusive executando o roteiro de teste da seção 7. A avaliação com usuários também foi concluída, com 10 participantes (ver seção 7).

* **O trabalho é original e não a cópia de um trabalho de outro grupo?**  
  **Sim.** O código e a interface foram desenvolvidos originalmente pelo grupo, utilizando apenas a biblioteca `ByteStream.js` fornecida pelo professor na disciplina.
