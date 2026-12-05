function digito(numeros: number[], pesos: number[]) {
  const resto = numeros.reduce((soma, numero, indice) => soma + numero * pesos[indice], 0) % 11;
  return resto < 2 ? 0 : 11 - resto;
}

function aleatorios(quantidade: number) {
  return Array.from({ length: quantidade }, () => Math.floor(Math.random() * 10));
}

export function gerarCpf() {
  const base = aleatorios(9);
  if (new Set(base).size === 1) base[0] = (base[0] + 1) % 10;
  const primeiro = digito(base, [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  const segundo = digito([...base, primeiro], [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  return [...base, primeiro, segundo].join("");
}

export function gerarCnpj() {
  const base = [...aleatorios(8), 0, 0, 0, 1];
  const primeiro = digito(base, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const segundo = digito([...base, primeiro], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return [...base, primeiro, segundo].join("");
}

export function sufixoUnico() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export const senhaPadrao = "SenhaTeste@123";

export const enderecoItajai = {
  cep: "88301-001",
  cidade: "Itajaí",
  bairro: "Centro",
  rua: "Rua Hercílio Luz",
  numero: "100",
  complemento: null,
};
