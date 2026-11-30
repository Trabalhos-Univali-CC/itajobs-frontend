import { ApiError, del, get, patch, post, put } from "@/lib/api";
import type { ComprovanteEmpresa, Empresa, ImagemEmpresa } from "@/types/usuario";
import { buscarImagensEmpresa } from "./empresaApi";
import { camposEmpresa, type CamposEmpresa, type RascunhoEmpresa } from "./rascunhoEmpresa";

export async function salvarEmpresa(inicial: RascunhoEmpresa, confirmar: (dados: RascunhoEmpresa) => Promise<void>) {
  let dados = inicial;
  const id = dados.idEmpresa;
  const registrar = async (novo: RascunhoEmpresa) => { dados = novo; await confirmar(dados); };
  const imagens = await buscarImagensEmpresa(id);
  if (dados.criando) {
    const tentativa = dados.galeria.find((foto) => foto.id === dados.criando?.id);
    const encontrada = tentativa && imagens.find((imagem) => imagem.tipo === "galeria" && !dados.criando!.anteriores.includes(imagem.id) && imagem.nome === tentativa.arquivo.name.trim() && imagem.tamanho === tentativa.arquivo.size && imagem.contentType === tentativa.arquivo.type);
    if (encontrada) await registrar({ ...dados, galeria: dados.galeria.filter((foto) => foto.id !== tentativa.id), criando: undefined });
  }
  await registrar({ ...dados, imagens, criando: undefined });

  if (dados.imagens.filter((imagem) => imagem.tipo === "galeria" && !dados.removidas.includes(imagem.id)).length + dados.galeria.length > 10) throw new Error("A galeria aceita até 10 fotos. Remova uma foto antes de salvar.");
  for (const [idImagem, valor] of Object.entries(dados.ordens)) {
    if (dados.removidas.includes(Number(idImagem)) || !dados.imagens.some((imagem) => imagem.id === Number(idImagem))) continue;
    if (!valor.trim() || !Number.isInteger(Number(valor)) || Number(valor) < 0 || Number(valor) > 1000) throw new Error("Informe uma ordem de 0 a 1000 para as fotos.");
  }

  if (camposEmpresa.some((campo) => dados.campos[campo].trim() !== (dados.empresa[campo] ?? ""))) {
    const atual = await get<Empresa>(`/api/empresa/${id}`);
    const resposta = await put<Empresa>(`/api/empresa/${id}`, {
      nome: atual.nome, cnpj: atual.cnpj, endereco: atual.endereco, contato: atual.contato,
      ...Object.fromEntries(camposEmpresa.map((campo) => [campo, dados.campos[campo].trim() !== (dados.empresa[campo] ?? "") ? dados.campos[campo].trim() || null : atual[campo] ?? null])),
    });
    await registrar({ ...dados, empresa: resposta, campos: Object.fromEntries(camposEmpresa.map((campo) => [campo, resposta[campo] ?? ""])) as CamposEmpresa });
  }
  for (const tipo of ["logo", "banner"] as const) {
    const arquivo = dados[tipo];
    if (arquivo === undefined) continue;
    if (arquivo === null) {
      try { await del(`/api/empresa/${id}/imagens/${tipo}`); }
      catch (error) { if (!(error instanceof ApiError) || error.status !== 404) throw error; }
      await registrar({ ...dados, [tipo]: undefined, imagens: dados.imagens.filter((imagem) => imagem.tipo !== tipo) });
    } else {
      const form = new FormData(); form.set("arquivo", arquivo);
      const imagem = await put<ImagemEmpresa>(`/api/empresa/${id}/imagens/${tipo}`, form);
      await registrar({ ...dados, [tipo]: undefined, imagens: [...dados.imagens.filter((item) => item.tipo !== tipo), imagem] });
    }
  }
  for (const idImagem of [...dados.removidas]) {
    try { await del(`/api/empresa/${id}/imagens/galeria/${idImagem}`); }
    catch (error) { if (!(error instanceof ApiError) || error.status !== 404) throw error; }
    const ordens = { ...dados.ordens }; delete ordens[idImagem];
    await registrar({ ...dados, removidas: dados.removidas.filter((item) => item !== idImagem), imagens: dados.imagens.filter((imagem) => imagem.id !== idImagem), ordens });
  }
  if (dados.imagens.filter((imagem) => imagem.tipo === "galeria").length + dados.galeria.length > 10) throw new Error("A galeria aceita até 10 fotos. Remova uma foto antes de salvar.");
  for (const imagem of [...dados.imagens]) {
    const valor = dados.ordens[imagem.id];
    if (valor === undefined) continue;
    const ordem = Number(valor);
    if (!valor.trim() || !Number.isInteger(ordem) || ordem < 0 || ordem > 1000) throw new Error("Informe uma ordem de 0 a 1000 para as fotos.");
    if (ordem !== imagem.ordem) await patch(`/api/empresa/${id}/imagens/galeria/${imagem.id}`, { ordem });
    const ordens = { ...dados.ordens }; delete ordens[imagem.id];
    await registrar({ ...dados, imagens: dados.imagens.map((item) => item.id === imagem.id ? { ...item, ordem } : item), ordens });
  }
  for (const foto of [...dados.galeria]) {
    await registrar({ ...dados, criando: { id: foto.id, anteriores: dados.imagens.map((imagem) => imagem.id) } });
    const form = new FormData(); form.set("arquivo", foto.arquivo);
    form.set("ordem", String(Math.min(1000, Math.max(-1, ...dados.imagens.filter((imagem) => imagem.tipo === "galeria").map((imagem) => imagem.ordem)) + 1)));
    const imagem = await post<ImagemEmpresa>(`/api/empresa/${id}/imagens/galeria`, form);
    await registrar({ ...dados, imagens: [...dados.imagens, imagem], galeria: dados.galeria.filter((item) => item.id !== foto.id), criando: undefined });
  }
  if (dados.comprovante !== undefined) {
    const caminho = `/api/empresa/${id}/comprovante`;
    let comprovanteSalvo: ComprovanteEmpresa | null = null;
    if (dados.comprovante) {
      const form = new FormData();
      form.set("arquivo", dados.comprovante);
      comprovanteSalvo = await put<ComprovanteEmpresa>(caminho, form);
    } else {
      try { await del(caminho); }
      catch (error) { if (!(error instanceof ApiError) || error.status !== 404) throw error; }
    }
    await registrar({ ...dados, comprovante: undefined, comprovanteSalvo });
  }
  return dados;
}
