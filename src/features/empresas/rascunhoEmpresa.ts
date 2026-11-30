import type { ComprovanteEmpresa, Empresa, ImagemEmpresa } from "@/types/usuario";

export const camposEmpresa = ["razaoSocial", "ramoAtuacao", "descricaoCurta", "sobre", "site", "linkedin"] as const;
export type CamposEmpresa = Record<typeof camposEmpresa[number], string>;
export type RascunhoEmpresa = {
  versao: 1;
  idEmpresa: number;
  empresa: Empresa;
  imagens: ImagemEmpresa[];
  campos: CamposEmpresa;
  logo?: File | null;
  banner?: File | null;
  comprovante?: File | null;
  comprovanteSalvo?: ComprovanteEmpresa | null;
  galeria: { id: string; arquivo: File }[];
  removidas: number[];
  ordens: Record<number, string>;
  criando?: { id: string; anteriores: number[] };
};

type ArquivoCache = { conteudo: Blob; nome: string; ultimaModificacao: number };
type Persistido = Omit<RascunhoEmpresa, "logo" | "banner" | "galeria" | "comprovante"> & {
  logo?: ArquivoCache | null;
  banner?: ArquivoCache | null;
  comprovante?: ArquivoCache | null;
  galeria: { id: string; arquivo: ArquivoCache }[];
};

export function novoRascunhoEmpresa(empresa: Empresa, imagens: ImagemEmpresa[]): RascunhoEmpresa {
  return { versao: 1, idEmpresa: empresa.id, empresa, imagens, campos: Object.fromEntries(camposEmpresa.map((campo) => [campo, empresa[campo] ?? ""])) as CamposEmpresa, galeria: [], removidas: [], ordens: {} };
}

export function empresaTemAlteracoes(dados: RascunhoEmpresa) {
  return camposEmpresa.some((campo) => dados.campos[campo].trim() !== (dados.empresa[campo] ?? "")) || dados.logo !== undefined || dados.banner !== undefined || dados.comprovante !== undefined || dados.galeria.length > 0 || dados.removidas.length > 0 || dados.imagens.some((imagem) => dados.ordens[imagem.id] !== undefined && dados.ordens[imagem.id] !== String(imagem.ordem));
}

let conexao: Promise<IDBDatabase> | undefined;
function abrirBanco() {
  if (!conexao) {
    conexao = new Promise<IDBDatabase>((resolve, reject) => {
      const pedido = indexedDB.open("itajobs:rascunhos-empresa", 1);
      pedido.onupgradeneeded = () => { pedido.result.createObjectStore("perfis", { keyPath: "idEmpresa" }); };
      pedido.onsuccess = () => {
        pedido.result.onversionchange = () => { pedido.result.close(); conexao = undefined; };
        resolve(pedido.result);
      };
      pedido.onerror = () => reject(pedido.error);
      pedido.onblocked = () => reject(new Error("Feche outras abas do ItaJobs para liberar o rascunho."));
    }).catch((error) => { conexao = undefined; throw error; });
  }
  return conexao;
}

const guardarArquivo = (arquivo: File): ArquivoCache => ({ conteudo: arquivo, nome: arquivo.name, ultimaModificacao: arquivo.lastModified });
function recuperarArquivo(arquivo: ArquivoCache) {
  if (!(arquivo.conteudo instanceof Blob) || typeof arquivo.nome !== "string" || !Number.isFinite(arquivo.ultimaModificacao)) throw new Error("O arquivo do rascunho não pôde ser recuperado.");
  return new File([arquivo.conteudo], arquivo.nome, { type: arquivo.conteudo.type, lastModified: arquivo.ultimaModificacao });
}

const filas = new Map<number, Promise<void>>();
export function gravarRascunhoEmpresa(idEmpresa: number, dados: RascunhoEmpresa | null): Promise<void> {
  const valor: Persistido | null = dados && {
    ...dados,
    logo: dados.logo ? guardarArquivo(dados.logo) : dados.logo,
    banner: dados.banner ? guardarArquivo(dados.banner) : dados.banner,
    comprovante: dados.comprovante ? guardarArquivo(dados.comprovante) : dados.comprovante,
    galeria: dados.galeria.map((foto) => ({ ...foto, arquivo: guardarArquivo(foto.arquivo) })),
  };
  const tarefa = (filas.get(idEmpresa) ?? Promise.resolve()).catch(() => {}).then(async () => {
    const banco = await abrirBanco();
    await new Promise<void>((resolve, reject) => {
      const transacao = banco.transaction("perfis", "readwrite");
      if (valor) transacao.objectStore("perfis").put(valor);
      else transacao.objectStore("perfis").delete(idEmpresa);
      transacao.oncomplete = () => resolve();
      transacao.onabort = () => reject(transacao.error ?? new Error("Não foi possível guardar o rascunho."));
      transacao.onerror = () => reject(transacao.error);
    });
  });
  filas.set(idEmpresa, tarefa);
  void tarefa.finally(() => { if (filas.get(idEmpresa) === tarefa) filas.delete(idEmpresa); }).catch(() => {});
  return tarefa;
}

export async function lerRascunhoEmpresa(idEmpresa: number): Promise<RascunhoEmpresa | null> {
  await filas.get(idEmpresa)?.catch(() => {});
  const banco = await abrirBanco();
  const salvo = await new Promise<Persistido | undefined>((resolve, reject) => {
    const transacao = banco.transaction("perfis", "readonly");
    const pedido = transacao.objectStore("perfis").get(idEmpresa);
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
    transacao.onabort = () => reject(transacao.error);
  });
  if (!salvo) return null;
  if (salvo.versao !== 1 || salvo.idEmpresa !== idEmpresa || salvo.empresa?.id !== idEmpresa || !camposEmpresa.every((campo) => typeof salvo.campos?.[campo] === "string") || !Array.isArray(salvo.imagens) || !Array.isArray(salvo.galeria) || !Array.isArray(salvo.removidas) || !salvo.ordens) throw new Error("Não foi possível recuperar o rascunho da empresa.");
  return { ...salvo, logo: salvo.logo ? recuperarArquivo(salvo.logo) : salvo.logo, banner: salvo.banner ? recuperarArquivo(salvo.banner) : salvo.banner, comprovante: salvo.comprovante ? recuperarArquivo(salvo.comprovante) : salvo.comprovante, galeria: salvo.galeria.map((foto) => ({ ...foto, arquivo: recuperarArquivo(foto.arquivo) })) };
}
