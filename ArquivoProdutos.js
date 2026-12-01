class ArquivoProdutos {
  static TAM_CABECALHO = 4;
  static LAPIDE_ATIVA = 32;
  static LAPIDE_EXCLUIDA = 42;

  constructor(
    storageKey = "aeds3_tp4_arquivo_produtos_bytes",
    storage = typeof localStorage !== "undefined" ? localStorage : null,
  ) {
    this.storageKey = storageKey;
    this.storage = storage;
    this._garantirInicializado();
  }

  _garantirInicializado() {
    const bruto = this.storage ? this.storage.getItem(this.storageKey) : null;
    if (!bruto) {
      this.limpar();
      return;
    }
    try {
      const lista = JSON.parse(bruto);
      if (!Array.isArray(lista) || lista.length < ArquivoProdutos.TAM_CABECALHO) {
        this.limpar();
      }
    } catch {
      this.limpar();
    }
  }

  lerBytes() {
    const bruto = this.storage.getItem(this.storageKey);
    const numeros = JSON.parse(bruto);
    return Int8Array.from(numeros);
  }

  salvarBytes(bytes) {
    const int8 = bytes instanceof Int8Array ? bytes : new Int8Array(bytes);
    this.storage.setItem(this.storageKey, JSON.stringify(Array.from(int8)));
  }

  limpar() {
    const cabecalho = ByteStream.writeInt(0);
    this.salvarBytes(cabecalho);
  }

  create(produto) {
    const atual = this.lerBytes();
    const ultimoId = ByteStream.readInt(atual, 0);
    const novoId = ultimoId + 1;

    produto.id = novoId;
    const corpo = produto.toByteArray();
    if (corpo.length > 32767) {
      throw new Error("Registro excede o tamanho máximo de 32.767 bytes.");
    }

    const endereco = atual.length;
    const novoArquivo = new Int8Array(atual.length + 3 + corpo.length);
    novoArquivo.set(atual, 0);
    novoArquivo.set(ByteStream.writeInt(novoId), 0);
    novoArquivo.set(ByteStream.writeByte(ArquivoProdutos.LAPIDE_ATIVA), endereco);
    novoArquivo.set(ByteStream.writeShort(corpo.length), endereco + 1);
    novoArquivo.set(corpo, endereco + 3);

    this.salvarBytes(novoArquivo);
    return { id: novoId, endereco, tamanho: corpo.length };
  }

  read(idAlvo) {
    const id = Number(idAlvo);
    const dados = this.lerBytes();
    let offset = ArquivoProdutos.TAM_CABECALHO;

    while (offset + 3 <= dados.length) {
      const lapide = ByteStream.readByte(dados, offset);
      const tamanhoSlot = ByteStream.readShort(dados, offset + 1);
      if (tamanhoSlot < 0 || offset + 3 + tamanhoSlot > dados.length) break;

      if (lapide === ArquivoProdutos.LAPIDE_ATIVA) {
        const idReg = ByteStream.readInt(dados, offset + 3);
        if (idReg === id) {
          const { produto, bytesLidos } = Produto.fromByteArray(dados, offset + 3);
          return {
            produto,
            endereco: offset,
            tamanhoSlot,
            bytesUsados: bytesLidos,
          };
        }
      }
      offset += 3 + tamanhoSlot;
    }
    return null;
  }

  search(termo = "") {
    const filtro = String(termo).trim().toLowerCase();
    const idExato = /^\d+$/.test(filtro) ? Number(filtro) : null;
    const dados = this.lerBytes();
    const encontrados = [];
    let offset = ArquivoProdutos.TAM_CABECALHO;

    while (offset + 3 <= dados.length) {
      const lapide = ByteStream.readByte(dados, offset);
      const tamanhoSlot = ByteStream.readShort(dados, offset + 1);
      if (tamanhoSlot < 0 || offset + 3 + tamanhoSlot > dados.length) break;

      if (lapide === ArquivoProdutos.LAPIDE_ATIVA) {
        const { produto, bytesLidos } = Produto.fromByteArray(dados, offset + 3);
        const bateId = idExato !== null && produto.id === idExato;
        const bateNome = produto.nome.toLowerCase().includes(filtro);

        if (!filtro || bateId || bateNome) {
          encontrados.push({
            produto,
            endereco: offset,
            tamanhoSlot,
            bytesUsados: bytesLidos,
          });
        }
      }
      offset += 3 + tamanhoSlot;
    }
    return encontrados;
  }

  update(produtoAtualizado) {
    const id = Number(produtoAtualizado.id);
    const dados = this.lerBytes();
    let offset = ArquivoProdutos.TAM_CABECALHO;

    while (offset + 3 <= dados.length) {
      const lapide = ByteStream.readByte(dados, offset);
      const tamanhoSlot = ByteStream.readShort(dados, offset + 1);
      if (tamanhoSlot < 0 || offset + 3 + tamanhoSlot > dados.length) break;

      if (lapide === ArquivoProdutos.LAPIDE_ATIVA) {
        const idReg = ByteStream.readInt(dados, offset + 3);
        if (idReg === id) {
          const novoCorpo = produtoAtualizado.toByteArray();
          if (novoCorpo.length > 32767) {
            throw new Error("Registro excede o tamanho máximo de 32.767 bytes.");
          }

          if (novoCorpo.length <= tamanhoSlot) {
            dados.set(novoCorpo, offset + 3);
            for (let i = novoCorpo.length; i < tamanhoSlot; i++) {
              dados[offset + 3 + i] = 0;
            }
            this.salvarBytes(dados);
            return {
              modo: "in-place",
              endereco: offset,
              tamanhoSlot,
              sobra: tamanhoSlot - novoCorpo.length,
            };
          }

          const enderecoNovo = dados.length;
          const novoArquivo = new Int8Array(dados.length + 3 + novoCorpo.length);
          novoArquivo.set(dados, 0);
          novoArquivo.set(
            ByteStream.writeByte(ArquivoProdutos.LAPIDE_EXCLUIDA),
            offset,
          );
          novoArquivo.set(
            ByteStream.writeByte(ArquivoProdutos.LAPIDE_ATIVA),
            enderecoNovo,
          );
          novoArquivo.set(
            ByteStream.writeShort(novoCorpo.length),
            enderecoNovo + 1,
          );
          novoArquivo.set(novoCorpo, enderecoNovo + 3);

          this.salvarBytes(novoArquivo);
          return {
            modo: "realocado",
            enderecoAntigo: offset,
            enderecoNovo,
            tamanhoSlot: novoCorpo.length,
          };
        }
      }
      offset += 3 + tamanhoSlot;
    }
    return null;
  }

  delete(idAlvo) {
    const id = Number(idAlvo);
    const dados = this.lerBytes();
    let offset = ArquivoProdutos.TAM_CABECALHO;

    while (offset + 3 <= dados.length) {
      const lapide = ByteStream.readByte(dados, offset);
      const tamanhoSlot = ByteStream.readShort(dados, offset + 1);
      if (tamanhoSlot < 0 || offset + 3 + tamanhoSlot > dados.length) break;

      if (lapide === ArquivoProdutos.LAPIDE_ATIVA) {
        const idReg = ByteStream.readInt(dados, offset + 3);
        if (idReg === id) {
          dados.set(ByteStream.writeByte(ArquivoProdutos.LAPIDE_EXCLUIDA), offset);
          this.salvarBytes(dados);
          return { endereco: offset, tamanhoSlot };
        }
      }
      offset += 3 + tamanhoSlot;
    }
    return null;
  }

  compactar() {
    const dados = this.lerBytes();
    const bytesAntes = dados.length;
    const ultimoId = ByteStream.readInt(dados, 0);

    const blocos = [ByteStream.writeInt(ultimoId)];
    let offset = ArquivoProdutos.TAM_CABECALHO;
    let removidos = 0;

    while (offset + 3 <= dados.length) {
      const lapide = ByteStream.readByte(dados, offset);
      const tamanhoSlot = ByteStream.readShort(dados, offset + 1);
      if (tamanhoSlot < 0 || offset + 3 + tamanhoSlot > dados.length) break;

      if (lapide === ArquivoProdutos.LAPIDE_ATIVA) {
        const { produto } = Produto.fromByteArray(dados, offset + 3);
        const corpoLimpo = produto.toByteArray();
        blocos.push(ByteStream.writeByte(ArquivoProdutos.LAPIDE_ATIVA));
        blocos.push(ByteStream.writeShort(corpoLimpo.length));
        blocos.push(corpoLimpo);
      } else {
        removidos++;
      }
      offset += 3 + tamanhoSlot;
    }

    const total = blocos.reduce((acc, b) => acc + b.length, 0);
    const compactado = new Int8Array(total);
    let cursor = 0;
    for (const bloco of blocos) {
      compactado.set(bloco, cursor);
      cursor += bloco.length;
    }

    this.salvarBytes(compactado);
    return { bytesAntes, bytesDepois: compactado.length, removidos };
  }

  inspecionarEstrutura() {
    const dados = this.lerBytes();
    const ultimoId = ByteStream.readInt(dados, 0);
    const segmentos = [
      {
        tipo: "cabecalho",
        inicio: 0,
        fim: ArquivoProdutos.TAM_CABECALHO,
        ultimoId,
        campos: [
          {
            chave: "cabecalho",
            rotulo: "Cabeçalho · ultimoId (int)",
            inicio: 0,
            fim: 4,
            valor: String(ultimoId),
          },
        ],
      },
    ];

    let offset = ArquivoProdutos.TAM_CABECALHO;
    let indiceFisico = 1;

    while (offset + 3 <= dados.length) {
      const lapide = ByteStream.readByte(dados, offset);
      const tamanhoSlot = ByteStream.readShort(dados, offset + 1);
      if (tamanhoSlot < 0 || offset + 3 + tamanhoSlot > dados.length) break;

      const ativa = lapide === ArquivoProdutos.LAPIDE_ATIVA;
      const fimRegistro = offset + 3 + tamanhoSlot;
      const campos = [
        {
          chave: ativa ? "lapide_ativa" : "lapide_excluida",
          rotulo: ativa ? "Lápide (' ' = ativo)" : "Lápide ('*' = excluído)",
          inicio: offset,
          fim: offset + 1,
          valor: ativa ? "' ' (32 / 0x20)" : "'*' (42 / 0x2A)",
        },
        {
          chave: "tamanho",
          rotulo: "Tamanho do slot (short)",
          inicio: offset + 1,
          fim: offset + 3,
          valor: `${tamanhoSlot} bytes`,
        },
      ];

      let produto = null;
      let idFantasma = null;
      try {
        const desc = Produto.descreverCampos(dados, offset + 3, tamanhoSlot);
        produto = desc.produto;
        if (ativa) {
          campos.push(...desc.campos);
        } else {
          idFantasma = desc.produto.id;
          campos.push({
            chave: "dados_excluidos",
            rotulo: `Corpo inativo (ex-ID #${desc.produto.id})`,
            inicio: offset + 3,
            fim: fimRegistro,
            valor: `${tamanhoSlot} B disponíveis / ignorados na leitura`,
          });
        }
      } catch {
        campos.push({
          chave: ativa ? "sobra" : "dados_excluidos",
          rotulo: "Bytes brutos",
          inicio: offset + 3,
          fim: fimRegistro,
          valor: `${tamanhoSlot} bytes`,
        });
      }

      segmentos.push({
        tipo: "registro",
        indiceFisico: indiceFisico++,
        ativa,
        inicio: offset,
        fim: fimRegistro,
        tamanhoSlot,
        idRegistro: ativa && produto ? produto.id : idFantasma,
        produto: ativa ? produto : null,
        campos,
      });

      offset = fimRegistro;
    }

    return { dados, ultimoId, segmentos };
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = ArquivoProdutos;
}
