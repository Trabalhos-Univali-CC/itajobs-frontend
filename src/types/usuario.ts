export type TipoUsuario = "candidato" | "empresa";

export type Endereco = {
  cep: string;
  cidade: string;
  bairro: string | null;
  rua: string;
  numero: string;
  complemento: string | null;
};

export type EnderecoCep = Pick<Endereco, "cep" | "cidade" | "bairro" | "rua"> & { uf: string };

export type Contato = {
  email: string;
  telefone: string;
};

export type Candidato = {
  id: number;
  nome: string;
  sobrenome: string;
  cpf: string;
  endereco: Endereco;
  contato: Contato;
  idCurriculo: number | null;
};

export type Empresa = {
  id: number;
  nome: string;
  cnpj: string;
  nota: number | null;
  totalAvaliacoes: number;
  endereco: Endereco;
  contato: Contato;
  razaoSocial: string | null;
  ramoAtuacao: string | null;
  descricaoCurta: string | null;
  sobre: string | null;
  site: string | null;
  linkedin: string | null;
  localizacaoComprovada?: boolean;
};

export type ComprovanteEmpresa = {
  nome: string;
  contentType: string;
  tamanho: number;
  enviadoEm: string;
  status: "emAnalise" | "aprovado" | "recusado";
  analisadoEm: string | null;
};

export type ImagemEmpresa = {
  id: number;
  tipo: "logo" | "banner" | "galeria";
  ordem: number;
  nome: string;
  contentType: string;
  tamanho: number;
  enviadoEm: string;
};

export type CandidatoCreate = Omit<Candidato, "id" | "idCurriculo"> & { senha?: string };

export type EmpresaCreate = Omit<Empresa, "id" | "nota" | "totalAvaliacoes" | "localizacaoComprovada"> & { senha?: string };

export type AvaliacaoEmpresa = {
  idEmpresa: number;
  idCandidato: number;
  nomeCandidato: string;
  nota: number;
  comentario: string | null;
  data: string;
};

export type UsuarioLogado = { tipo: TipoUsuario; id: number; nome: string };

export type TokenResponse = { token: string; expiraEm: string; usuario: UsuarioLogado };
