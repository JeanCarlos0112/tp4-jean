/**
 * Controlador de interface e visualização interativa do arquivo de bytes.
 */
class ControladorVisualizacao {
  constructor() {
    this.arquivo = new ArquivoProdutos();
    this.formatoByte = "hex"; // "hex" | "dec"
    this.termoBusca = "";
    this.offsetDestacado = null;

    this._mapearElementos();
    this._registrarEventos();
    this._definirDataPadrao();
    this.atualizarTela();
  }

  _mapearElementos() {
    this.elMensagem = document.getElementById("mensagem-sistema");
    this.elStatBytes = document.getElementById("stat-bytes");
    this.elStatUltimoId = document.getElementById("stat-ultimo-id");
    this.elStatAtivos = document.getElementById("stat-ativos");
    this.elStatExcluidos = document.getElementById("stat-excluidos");

    this.elFormTitulo = document.getElementById("form-titulo");
    this.elFormBadge = document.getElementById("form-modo-badge");
    this.elForm = document.getElementById("form-produto");
    this.elId = document.getElementById("campo-id");
    this.elNome = document.getElementById("campo-nome");
    this.elPreco = document.getElementById("campo-preco");
    this.elEstoque = document.getElementById("campo-estoque");
    this.elData = document.getElementById("campo-data");
    this.elAtivo = document.getElementById("campo-ativo");
    this.elBtnSalvar = document.getElementById("btn-salvar");
    this.elBtnCancelar = document.getElementById("btn-cancelar-edicao");

    this.elFormBusca = document.getElementById("form-busca");
    this.elCampoBusca = document.getElementById("campo-busca");
    this.elResumoBusca = document.getElementById("resumo-busca");
    this.elTabela = document.getElementById("tabela-produtos");

    this.elBtnHex = document.getElementById("btn-fmt-hex");
    this.elBtnDec = document.getElementById("btn-fmt-dec");
    this.elInspetor = document.getElementById("inspetor-byte");
    this.elGradeBytes = document.getElementById("grade-bytes");
    this.elSegmentos = document.getElementById("lista-segmentos");
    this.elRawStorage = document.getElementById("raw-localstorage");
  }

  _registrarEventos() {
    this.elForm.addEventListener("submit", (e) => {
      e.preventDefault();
      this.salvarFormulario();
    });

    this.elBtnCancelar.addEventListener("click", () => this.sairModoEdicao());

    this.elFormBusca.addEventListener("submit", (e) => {
      e.preventDefault();
      this.termoBusca = this.elCampoBusca.value.trim();
      const resultados = this.arquivo.search(this.termoBusca);
      this.offsetDestacado = resultados.length > 0 ? resultados[0].endereco : null;
      this.atualizarTela();
      if (this.termoBusca) {
        this.mostrarMensagem(
          resultados.length > 0
            ? `Consulta concluída no vetor de bytes: ${resultados.length} registro(s) encontrado(s).`
            : `Nenhum registro ativo encontrado para "${this.termoBusca}".`,
          resultados.length > 0 ? "info" : "error",
        );
      }
    });

    document.getElementById("btn-limpar-busca").addEventListener("click", () => {
      this.termoBusca = "";
      this.elCampoBusca.value = "";
      this.offsetDestacado = null;
      this.atualizarTela();
    });

    this.elBtnHex.addEventListener("click", () => {
      this.formatoByte = "hex";
      this.elBtnHex.classList.add("active");
      this.elBtnDec.classList.remove("active");
      this.atualizarTela();
    });

    this.elBtnDec.addEventListener("click", () => {
      this.formatoByte = "dec";
      this.elBtnDec.classList.add("active");
      this.elBtnHex.classList.remove("active");
      this.atualizarTela();
    });

    document.getElementById("btn-exemplos").addEventListener("click", () => {
      this.carregarExemplos();
    });

    document.getElementById("btn-compactar").addEventListener("click", () => {
      const res = this.arquivo.compactar();
      this.offsetDestacado = null;
      this.atualizarTela();
      this.mostrarMensagem(
        `Arquivo reorganizado: ${res.bytesAntes} B → ${res.bytesDepois} B (${res.removidos} registro(s) excluído(s) removido(s)).`,
        "success",
      );
    });

    document.getElementById("btn-limpar").addEventListener("click", () => {
      this.arquivo.limpar();
      this.sairModoEdicao();
      this.termoBusca = "";
      this.elCampoBusca.value = "";
      this.offsetDestacado = null;
      this.atualizarTela();
      this.mostrarMensagem(
        "Arquivo reiniciado no localStorage com apenas os 4 bytes do cabeçalho (ultimoId = 0).",
        "info",
      );
    });
  }

  _definirDataPadrao() {
    const hoje = new Date();
    const yyyy = hoje.getFullYear();
    const mm = String(hoje.getMonth() + 1).padStart(2, "0");
    const dd = String(hoje.getDate()).padStart(2, "0");
    this.elData.value = `${yyyy}-${mm}-${dd}`;
  }

  static isoParaBr(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  }

  static brParaIso(br) {
    const [d, m, y] = br.split("/");
    return `${y}-${m}-${d}`;
  }

  static formatarHex(int8Val) {
    return (int8Val & 0xff).toString(16).toUpperCase().padStart(2, "0");
  }

  mostrarMensagem(texto, tipo = "info") {
    this.elMensagem.textContent = texto;
    this.elMensagem.className = `alert alert-${tipo}`;
  }

  salvarFormulario() {
    try {
      const idEdicao = this.elId.value ? Number(this.elId.value) : 0;
      const produto = new Produto({
        id: idEdicao,
        nome: this.elNome.value,
        preco: Number(this.elPreco.value),
        estoque: Number(this.elEstoque.value),
        dataCadastro: ControladorVisualizacao.isoParaBr(this.elData.value),
        ativo: this.elAtivo.checked,
      });
      produto.validar();

      if (!idEdicao) {
        const criado = this.arquivo.create(produto);
        this.offsetDestacado = criado.endereco;
        this.sairModoEdicao();
        this.atualizarTela();
        this.mostrarMensagem(
          `Produto #${criado.id} incluído no offset ${criado.endereco} (${3 + criado.tamanho} bytes gravados).`,
          "success",
        );
      } else {
        const atualizado = this.arquivo.update(produto);
        if (!atualizado) {
          this.mostrarMensagem(`Produto #${idEdicao} não encontrado no arquivo.`, "error");
          return;
        }
        this.offsetDestacado =
          atualizado.modo === "in-place"
            ? atualizado.endereco
            : atualizado.enderecoNovo;
        this.sairModoEdicao();
        this.atualizarTela();

        if (atualizado.modo === "in-place") {
          this.mostrarMensagem(
            `Produto #${idEdicao} alterado no próprio registro (offset ${atualizado.endereco}, sobra de ${atualizado.sobra} B no slot).`,
            "success",
          );
        } else {
          this.mostrarMensagem(
            `Produto #${idEdicao} cresceu além do slot: lápide '*' gravada no offset ${atualizado.enderecoAntigo} e novo registro salvo no offset ${atualizado.enderecoNovo}.`,
            "success",
          );
        }
      }
    } catch (erro) {
      this.mostrarMensagem(erro.message, "error");
    }
  }

  entrarModoEdicao(id) {
    const registro = this.arquivo.read(id);
    if (!registro) {
      this.mostrarMensagem(`Registro #${id} não encontrado.`, "error");
      return;
    }
    const { produto, endereco } = registro;
    this.elId.value = String(produto.id);
    this.elNome.value = produto.nome;
    this.elPreco.value = produto.preco.toFixed(2);
    this.elEstoque.value = String(produto.estoque);
    this.elData.value = ControladorVisualizacao.brParaIso(produto.dataCadastro);
    this.elAtivo.checked = produto.ativo;

    this.elFormTitulo.textContent = `Alterar Produto #${produto.id}`;
    this.elFormBadge.textContent = `UPDATE #${produto.id}`;
    this.elFormBadge.className = "badge badge-update";
    this.elBtnSalvar.textContent = "Salvar alteração";
    this.elBtnCancelar.classList.remove("hidden");

    this.offsetDestacado = endereco;
    this.atualizarTela();
    this.elNome.focus();
  }

  sairModoEdicao() {
    this.elId.value = "";
    this.elForm.reset();
    this._definirDataPadrao();
    this.elAtivo.checked = true;
    this.elFormTitulo.textContent = "Incluir Produto";
    this.elFormBadge.textContent = "CREATE";
    this.elFormBadge.className = "badge badge-create";
    this.elBtnSalvar.textContent = "Incluir no arquivo";
    this.elBtnCancelar.classList.add("hidden");
  }

  excluirRegistro(id) {
    const removido = this.arquivo.delete(id);
    if (!removido) {
      this.mostrarMensagem(`Produto #${id} não encontrado.`, "error");
      return;
    }
    if (Number(this.elId.value) === id) {
      this.sairModoEdicao();
    }
    this.offsetDestacado = removido.endereco;
    this.atualizarTela();
    this.mostrarMensagem(
      `Produto #${id} excluído logicamente: byte no offset ${removido.endereco} marcado com lápide '*' (0x2A).`,
      "info",
    );
  }

  carregarExemplos() {
    const amostras = [
      new Produto({
        nome: "Teclado Mecânico",
        preco: 249.9,
        estoque: 18,
        dataCadastro: "10/03/2026",
        ativo: true,
      }),
      new Produto({
        nome: "Mouse Sem Fio",
        preco: 89.5,
        estoque: 42,
        dataCadastro: "15/05/2026",
        ativo: true,
      }),
      new Produto({
        nome: "Monitor 24 Pol",
        preco: 799.0,
        estoque: 7,
        dataCadastro: "20/08/2026",
        ativo: false,
      }),
    ];
    let ultimoOffset = null;
    for (const p of amostras) {
      ultimoOffset = this.arquivo.create(p).endereco;
    }
    this.offsetDestacado = ultimoOffset;
    this.atualizarTela();
    this.mostrarMensagem(
      "3 produtos de exemplo foram serializados e adicionados ao vetor de bytes.",
      "success",
    );
  }

  atualizarTela() {
    const estrutura = this.arquivo.inspecionarEstrutura();
    const { dados, ultimoId, segmentos } = estrutura;

    const registros = segmentos.filter((s) => s.tipo === "registro");
    const qtdAtivos = registros.filter((r) => r.ativa).length;
    const qtdExcluidos = registros.length - qtdAtivos;

    this.elStatBytes.textContent = `${dados.length} bytes`;
    this.elStatUltimoId.textContent = String(ultimoId);
    this.elStatAtivos.textContent = String(qtdAtivos);
    this.elStatExcluidos.textContent = String(qtdExcluidos);

    this._renderizarTabela();
    this._renderizarGradeBytes(dados, segmentos);
    this._renderizarSegmentos(segmentos);
    this.elRawStorage.textContent = localStorage.getItem(this.arquivo.storageKey);
  }

  _renderizarTabela() {
    const encontrados = this.arquivo.search(this.termoBusca);
    this.elResumoBusca.textContent = this.termoBusca
      ? `Filtro "${this.termoBusca}": ${encontrados.length} registro(s) ativo(s).`
      : `Exibindo todos os ${encontrados.length} registro(s) ativo(s) lidos do vetor de bytes.`;

    this.elTabela.innerHTML = "";
    if (encontrados.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 6;
      td.style.color = "#64748b";
      td.textContent = "Nenhum produto ativo encontrado no vetor de bytes.";
      tr.appendChild(td);
      this.elTabela.appendChild(tr);
      return;
    }

    for (const item of encontrados) {
      const { produto, endereco } = item;
      const tr = document.createElement("tr");
      if (this.offsetDestacado === endereco) {
        tr.classList.add("row-highlighted");
      }

      const celId = document.createElement("td");
      celId.innerHTML = `<code>#${produto.id}</code> <span class="offset-sub">@${endereco}</span>`;

      const celNome = document.createElement("td");
      celNome.textContent = produto.nome;
      if (!produto.ativo) {
        const tag = document.createElement("span");
        tag.className = "inactive-pill";
        tag.textContent = "inativo";
        celNome.appendChild(tag);
      }

      const celPreco = document.createElement("td");
      celPreco.textContent = produto.preco.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });

      const celEst = document.createElement("td");
      celEst.textContent = String(produto.estoque);

      const celData = document.createElement("td");
      celData.textContent = produto.dataCadastro;

      const celAcoes = document.createElement("td");
      const box = document.createElement("div");
      box.className = "row-actions";

      const btnVer = document.createElement("button");
      btnVer.type = "button";
      btnVer.className = "btn btn-ghost btn-xs";
      btnVer.textContent = "Bytes";
      btnVer.addEventListener("click", () => {
        this.offsetDestacado = endereco;
        this.atualizarTela();
      });

      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.className = "btn btn-edit btn-xs";
      btnEditar.textContent = "Alterar";
      btnEditar.addEventListener("click", () => this.entrarModoEdicao(produto.id));

      const btnExcluir = document.createElement("button");
      btnExcluir.type = "button";
      btnExcluir.className = "btn btn-delete btn-xs";
      btnExcluir.textContent = "Excluir";
      btnExcluir.addEventListener("click", () => this.excluirRegistro(produto.id));

      box.append(btnVer, btnEditar, btnExcluir);
      celAcoes.appendChild(box);

      tr.append(celId, celNome, celPreco, celEst, celData, celAcoes);
      this.elTabela.appendChild(tr);
    }
  }

  _renderizarGradeBytes(dados, segmentos) {
    const mapaPorOffset = new Array(dados.length);
    for (const seg of segmentos) {
      const tituloSeg =
        seg.tipo === "cabecalho"
          ? "Cabeçalho do Arquivo"
          : `Registro físico #${seg.indiceFisico} (${seg.ativa ? `Ativo · ID #${seg.idRegistro}` : "Excluído · lápide '*'"})`;

      for (const campo of seg.campos) {
        for (let pos = campo.inicio; pos < campo.fim; pos++) {
          mapaPorOffset[pos] = {
            segInicio: seg.inicio,
            inicioSegmento: pos === seg.inicio,
            chave: campo.chave,
            descricao: `${tituloSeg} · ${campo.rotulo} = ${campo.valor}`,
          };
        }
      }
    }

    this.elGradeBytes.innerHTML = "";
    const frag = document.createDocumentFragment();

    for (let i = 0; i < dados.length; i++) {
      const valorInt8 = dados[i];
      const meta = mapaPorOffset[i] || {
        segInicio: 0,
        inicioSegmento: false,
        chave: "sobra",
        descricao: "Byte sem mapeamento",
      };

      const cell = document.createElement("div");
      cell.className = `byte-cell c-${meta.chave}`;
      if (meta.inicioSegmento) cell.classList.add("seg-start");
      if (this.offsetDestacado !== null && meta.segInicio === this.offsetDestacado) {
        cell.classList.add("byte-focus");
      }

      const hex = ControladorVisualizacao.formatarHex(valorInt8);
      const exibicao = this.formatoByte === "hex" ? hex : String(valorInt8);

      cell.innerHTML = `<span class="byte-offset">[${i}]</span><span class="byte-val">${exibicao}</span>`;
      const textoInspetor = `Offset [${i}] · Hex: 0x${hex} · Int8: ${valorInt8} → ${meta.descricao}`;
      cell.title = textoInspetor;

      cell.addEventListener("mouseenter", () => {
        this.elInspetor.textContent = textoInspetor;
      });
      cell.addEventListener("click", () => {
        this.elInspetor.textContent = textoInspetor;
        this.offsetDestacado = meta.segInicio;
        this.atualizarTela();
      });

      frag.appendChild(cell);
    }

    this.elGradeBytes.appendChild(frag);
  }

  _renderizarSegmentos(segmentos) {
    this.elSegmentos.innerHTML = "";
    for (const seg of segmentos) {
      const div = document.createElement("div");
      div.className = "segment-box";
      if (seg.tipo === "registro" && !seg.ativa) div.classList.add("segment-deleted");
      if (this.offsetDestacado === seg.inicio) div.classList.add("segment-selected");

      const head = document.createElement("div");
      head.className = "segment-head";
      if (seg.tipo === "cabecalho") {
        head.innerHTML = `<span>Cabeçalho do Arquivo</span><code>Bytes 0..3 (4 B)</code>`;
      } else {
        const status = seg.ativa
          ? `Registro #${seg.indiceFisico} · Produto ID #${seg.idRegistro} (Ativo)`
          : `Registro #${seg.indiceFisico} · Excluído com lápide '*'${seg.idRegistro ? ` (ex-ID #${seg.idRegistro})` : ""}`;
        head.innerHTML = `<span>${status}</span><code>Bytes ${seg.inicio}..${seg.fim - 1} (${seg.fim - seg.inicio} B)</code>`;
      }

      const chips = document.createElement("div");
      chips.className = "segment-fields";
      for (const c of seg.campos) {
        const span = document.createElement("span");
        span.className = `field-chip c-${c.chave}`;
        span.textContent = `[${c.inicio}..${c.fim - 1}] ${c.rotulo}: ${c.valor}`;
        chips.appendChild(span);
      }

      div.append(head, chips);
      this.elSegmentos.appendChild(div);
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  window.appCRUD = new ControladorVisualizacao();
});
