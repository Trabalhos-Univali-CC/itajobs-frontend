export type AjusteImagem = { zoom: number; x: number; y: number };

export function calcularEnquadramento(largura: number, altura: number, proporcao: number, ajuste: AjusteImagem, conter = false) {
  if (![largura, altura, proporcao].every((valor) => Number.isFinite(valor) && valor > 0)) throw new Error("Não foi possível ler as dimensões da imagem.");
  const quadroLargura = 1000;
  const quadroAltura = quadroLargura / proporcao;
  const escala = (conter ? Math.min : Math.max)(quadroLargura / largura, quadroAltura / altura) * Math.max(conter ? 0.5 : 1, Math.min(4, ajuste.zoom));
  const imagemLargura = largura * escala;
  const imagemAltura = altura * escala;
  const alcanceX = Math.abs(imagemLargura - quadroLargura) > 0.001 ? Math.abs(imagemLargura - quadroLargura) / 2 : 0;
  const alcanceY = Math.abs(imagemAltura - quadroAltura) > 0.001 ? Math.abs(imagemAltura - quadroAltura) / 2 : 0;
  return {
    quadroLargura, quadroAltura, largura: imagemLargura, altura: imagemAltura, alcanceX, alcanceY,
    esquerda: (quadroLargura - imagemLargura) / 2 + Math.max(-1, Math.min(1, ajuste.x)) * alcanceX,
    topo: (quadroAltura - imagemAltura) / 2 + Math.max(-1, Math.min(1, ajuste.y)) * alcanceY,
  };
}

export async function recortarImagem(imagem: HTMLImageElement, arquivo: File, proporcao: number, ajuste: AjusteImagem, conter = false) {
  const enquadramento = calcularEnquadramento(imagem.naturalWidth, imagem.naturalHeight, proporcao, ajuste, conter);
  const canvas = document.createElement("canvas");
  canvas.width = proporcao === 1 ? 512 : 1600;
  canvas.height = Math.round(canvas.width / proporcao);
  const contexto = canvas.getContext("2d");
  if (!contexto) throw new Error("Não foi possível preparar a imagem neste navegador.");
  const escala = canvas.width / enquadramento.quadroLargura;
  contexto.drawImage(imagem, enquadramento.esquerda * escala, enquadramento.topo * escala, enquadramento.largura * escala, enquadramento.altura * escala);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((resultado) => resultado ? resolve(resultado) : reject(new Error("Não foi possível gerar a imagem ajustada.")), "image/png"));
  return new File([blob], `${arquivo.name.replace(/\.[^.]+$/, "") || "imagem"}.png`, { type: "image/png", lastModified: Date.now() });
}
