/**
 * Entidade Produto serializada/deserializada exclusivamente via ByteStream.js.
 *
 * Layout do corpo do registro (big-endian, padrão Java DataOutputStream):
 *  - id           : int     (4 bytes)
 *  - nome         : String  (2 bytes tamanho UTF-8 + N bytes UTF-8)
 *  - preco        : double  (8 bytes IEEE 754)
 *  - estoque      : short   (2 bytes, 0..32767)
 *  - dataCadastro : Date    (4 bytes, dias desde 01/01/1970 UTC)
 *  - ativo        : boolean (1 byte, 1 = true, 0 = false)
 */
class Produto {
  constructor({
    id = 0,
    nome = "",
    preco = 0,
    estoque = 0,
    dataCadastro = "01/01/2026",
    ativo = true,
  } = {}) {
    this.id = Number(id);
    this.nome = String(nome).trim();
    this.preco = Number(preco);
    this.estoque = Number(estoque);
    this.dataCadastro = String(dataCadastro);
    this.ativo = Boolean(ativo);
  }

  validar() {
    if (!this.nome) throw new Error("Informe o nome do produto.");
    const bytesNome = new TextEncoder().encode(this.nome);
    if (bytesNome.length > 500) {
      throw new Error("O nome do produto excede o limite de 500 bytes UTF-8.");
    }
    if (!Number.isFinite(this.preco) || this.preco < 0) {
      throw new Error("Informe um preço válido (maior ou igual a zero).");
    }
    if (
      !Number.isInteger(this.estoque) ||
      this.estoque < 0 ||
      this.estoque > 32767
    ) {
      throw new Error("O estoque deve ser um inteiro entre 0 e 32.767 (short).");
    }
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(this.dataCadastro)) {
      throw new Error("A data de cadastro deve estar no formato dd/mm/aaaa.");
    }
  }

  toByteArray() {
    this.validar();
    const partes = [
      ByteStream.writeInt(this.id),
      ByteStream.writeString(this.nome),
      ByteStream.writeDouble(this.preco),
      ByteStream.writeShort(this.estoque),
      ByteStream.writeDate(this.dataCadastro),
      ByteStream.writeBoolean(this.ativo),
    ];

    const total = partes.reduce((acc, arr) => acc + arr.length, 0);
    const buffer = new Int8Array(total);
    let offset = 0;
    for (const parte of partes) {
      buffer.set(parte, offset);
      offset += parte.length;
    }
    return buffer;
  }

  static formatarDataUTC(dateObj) {
    const dia = String(dateObj.getUTCDate()).padStart(2, "0");
    const mes = String(dateObj.getUTCMonth() + 1).padStart(2, "0");
    const ano = String(dateObj.getUTCFullYear()).padStart(4, "0");
    return `${dia}/${mes}/${ano}`;
  }

  static fromByteArray(bytes, offset = 0) {
    let cursor = offset;

    const id = ByteStream.readInt(bytes, cursor);
    cursor += 4;

    const tamNome = new DataView(
      bytes.buffer,
      bytes.byteOffset + cursor,
      2,
    ).getUint16(0, false);
    const nome = ByteStream.readString(bytes, cursor);
    cursor += 2 + tamNome;

    const preco = ByteStream.readDouble(bytes, cursor);
    cursor += 8;

    const estoque = ByteStream.readShort(bytes, cursor);
    cursor += 2;

    const dataObj = ByteStream.readDate(bytes, cursor);
    const dataCadastro = Produto.formatarDataUTC(dataObj);
    cursor += 4;

    const ativo = ByteStream.readBoolean(bytes, cursor);
    cursor += 1;

    return {
      produto: new Produto({ id, nome, preco, estoque, dataCadastro, ativo }),
      bytesLidos: cursor - offset,
      tamNome,
    };
  }

  static descreverCampos(bytes, offsetDados, tamanhoSlot) {
    const { produto, bytesLidos, tamNome } = Produto.fromByteArray(
      bytes,
      offsetDados,
    );
    const c0 = offsetDados;
    const cNomeTam = c0 + 4;
    const cNomeTxt = cNomeTam + 2;
    const cPreco = cNomeTxt + tamNome;
    const cEstoque = cPreco + 8;
    const cData = cEstoque + 2;
    const cAtivo = cData + 4;
    const cFimDados = offsetDados + bytesLidos;
    const cFimSlot = offsetDados + tamanhoSlot;

    const campos = [
      {
        chave: "id",
        rotulo: "id (int)",
        inicio: c0,
        fim: c0 + 4,
        valor: String(produto.id),
      },
      {
        chave: "nome_tam",
        rotulo: "nome.tam (short UTF-8)",
        inicio: cNomeTam,
        fim: cNomeTxt,
        valor: `${tamNome} B`,
      },
      {
        chave: "nome",
        rotulo: "nome (UTF-8)",
        inicio: cNomeTxt,
        fim: cPreco,
        valor: `"${produto.nome}"`,
      },
      {
        chave: "preco",
        rotulo: "preco (double)",
        inicio: cPreco,
        fim: cEstoque,
        valor: produto.preco.toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL",
        }),
      },
      {
        chave: "estoque",
        rotulo: "estoque (short)",
        inicio: cEstoque,
        fim: cData,
        valor: `${produto.estoque} un.`,
      },
      {
        chave: "dataCadastro",
        rotulo: "dataCadastro (Date)",
        inicio: cData,
        fim: cAtivo,
        valor: produto.dataCadastro,
      },
      {
        chave: "ativo",
        rotulo: "ativo (boolean)",
        inicio: cAtivo,
        fim: cFimDados,
        valor: produto.ativo ? "true (1)" : "false (0)",
      },
    ];

    if (cFimSlot > cFimDados) {
      campos.push({
        chave: "sobra",
        rotulo: "sobra / fragmentação",
        inicio: cFimDados,
        fim: cFimSlot,
        valor: `${cFimSlot - cFimDados} B livres no slot`,
      });
    }

    return { produto, campos, bytesUsados: bytesLidos };
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = Produto;
}
