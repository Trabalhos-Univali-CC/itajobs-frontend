export const contratos = [
  { value: "clt", label: "CLT" },
  { value: "pj", label: "PJ" },
  { value: "estagio", label: "Estágio" },
  { value: "temporario", label: "Temporário" },
  { value: "aprendiz", label: "Aprendiz" },
  { value: "diaria", label: "Diária" },
] as const;

export const jornadas = [
  { value: "integral", label: "Integral" },
  { value: "meioPeriodo", label: "Meio período" },
  { value: "noturno", label: "Noturno" },
  { value: "escala", label: "Escala" },
] as const;

export const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const prazoVaga = { minimo: 1, maximo: 90, padrao: 30 };

const dataVencimento = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export function formatarVencimento(expiraEm?: string | null) {
  const data = Date.parse(expiraEm ?? "");
  return Number.isFinite(data) ? dataVencimento.format(data) : null;
}

export const modalidades = [
  { value: "presencial", label: "Presencial" },
  { value: "hibrido", label: "Híbrido" },
  { value: "remoto", label: "Remoto" },
] as const;

export function remuneracao(vaga: { salario?: number | null; salarioMinimo?: number | null; salarioMaximo?: number | null }) {
  if (vaga.salarioMinimo != null && vaga.salarioMaximo != null) return `${moeda.format(vaga.salarioMinimo)} a ${moeda.format(vaga.salarioMaximo)}`;
  if (vaga.salarioMinimo != null) return `A partir de ${moeda.format(vaga.salarioMinimo)}`;
  if (vaga.salarioMaximo != null) return `Até ${moeda.format(vaga.salarioMaximo)}`;
  return vaga.salario != null ? moeda.format(vaga.salario) : "Salário a combinar";
}
