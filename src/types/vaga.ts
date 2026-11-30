export type Vaga = {
  id: number;
  idEmpresa: number;
  nomeEmpresa: string;
  cargo: string;
  descricao: string;
  salario: number | null;
  salarioMinimo: number | null;
  salarioMaximo: number | null;
  modalidade: "presencial" | "hibrido" | "remoto" | null;
  palavrasChave: string[];
  tipoContrato: "clt" | "pj" | "estagio" | "temporario" | "aprendiz" | "diaria";
  jornada: "integral" | "meioPeriodo" | "noturno" | "escala";
  bairro: string | null;
  requisitos: string | null;
  status: "aberta" | "encerrada";
  dataPublicacao: string;
  expiraEm?: string | null;
};

export type VagaCreate = Omit<Vaga, "id" | "nomeEmpresa" | "status" | "dataPublicacao" | "expiraEm"> & { prazoDias?: number };

export type Pagina<T> = { itens: T[]; pagina: number; tamanhoPagina: number; total: number; totalPaginas: number };

export type Candidatura = {
  idVaga: number;
  cargo: string;
  idEmpresa: number;
  nomeEmpresa: string;
  idCandidato: number;
  nomeCandidato: string;
  dataCandidatura: string;
  status: string;
  dataStatus: string | null;
  statusVaga: Vaga["status"];
};
