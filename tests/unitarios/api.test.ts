import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, del, get, patch, post, put } from "@/lib/api";

const fetchFalso = vi.fn<typeof fetch>();

function resposta(status: number, corpo?: unknown) {
  return new Response(corpo === undefined ? null : JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  fetchFalso.mockReset();
  vi.stubGlobal("fetch", fetchFalso);
});

describe("requisições da API", () => {
  it("faz GET sem corpo e devolve o JSON", async () => {
    fetchFalso.mockResolvedValue(resposta(200, { id: 1 }));
    await expect(get("/api/vaga/1")).resolves.toEqual({ id: 1 });
    expect(fetchFalso).toHaveBeenCalledWith("/api/vaga/1", expect.objectContaining({ method: "GET", body: undefined, headers: undefined, credentials: "same-origin" }));
  });

  it("envia JSON no POST, PUT e PATCH", async () => {
    fetchFalso.mockImplementation(async () => resposta(200, {}));
    await post("/api/vaga", { cargo: "Analista" });
    await put("/api/vaga/1", { cargo: "Analista" });
    await patch("/api/vaga/1", { cargo: "Analista" });
    for (const [indice, metodo] of ["POST", "PUT", "PATCH"].entries()) {
      expect(fetchFalso.mock.calls[indice][1]).toMatchObject({ method: metodo, body: '{"cargo":"Analista"}', headers: { "Content-Type": "application/json" } });
    }
  });

  it("envia FormData sem forçar o Content-Type", async () => {
    fetchFalso.mockResolvedValue(resposta(200, {}));
    const form = new FormData();
    form.set("arquivo", "conteudo");
    await put("/api/curriculo/1/arquivos/foto", form);
    expect(fetchFalso.mock.calls[0][1]).toMatchObject({ body: form, headers: undefined });
  });

  it("aceita resposta vazia no DELETE", async () => {
    fetchFalso.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(del("/api/vaga/1")).resolves.toBeNull();
  });

  it("transforma falha de rede em ApiError com status 0", async () => {
    fetchFalso.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(get("/api/vaga")).rejects.toMatchObject({ status: 0, message: "Não foi possível conectar ao servidor. Tente novamente." });
  });

  it("avisa que a API está fora do ar quando recebe 500 sem corpo", async () => {
    fetchFalso.mockResolvedValue(new Response(null, { status: 503 }));
    await expect(get("/api/vaga")).rejects.toMatchObject({ status: 503, message: "A API está indisponível. Verifique se o backend está em execução." });
  });

  it("usa a mensagem enviada pela API", async () => {
    fetchFalso.mockResolvedValue(resposta(409, { mensagem: "Você já se candidatou." }));
    const erro = await post("/api/vaga/1/candidaturas", {}).catch((e) => e);
    expect(erro).toBeInstanceOf(ApiError);
    expect(erro).toMatchObject({ status: 409, message: "Você já se candidatou." });
  });

  it("junta os erros de validação enviados pela API", async () => {
    fetchFalso.mockResolvedValue(resposta(400, { errors: { Cargo: ["Informe o cargo."], Descricao: ["Informe a descrição."] } }));
    await expect(post("/api/vaga", {})).rejects.toMatchObject({ status: 400, message: "Informe o cargo. Informe a descrição." });
  });

  it("usa mensagem genérica quando a API não explica o erro", async () => {
    fetchFalso.mockResolvedValue(resposta(400, { outro: true }));
    await expect(post("/api/vaga", {})).rejects.toMatchObject({ message: "Não foi possível concluir a operação. Tente novamente." });
  });

  it("manda para o login quando a sessão expira", async () => {
    const replace = vi.fn();
    vi.stubGlobal("window", { location: { pathname: "/curriculo", search: "?aba=1", hash: "", replace } });
    fetchFalso.mockResolvedValue(resposta(401, { mensagem: "Sessão expirada." }));
    await expect(get("/api/auth/me")).rejects.toMatchObject({ status: 401 });
    expect(replace).toHaveBeenCalledWith("/login?next=%2Fcurriculo%3Faba%3D1");
  });

  it("não redireciona quando a senha do login está errada", async () => {
    const replace = vi.fn();
    vi.stubGlobal("window", { location: { pathname: "/login", search: "", hash: "", replace } });
    fetchFalso.mockResolvedValue(resposta(401, { mensagem: "E-mail ou senha inválidos." }));
    await expect(post("/api/auth/login", {})).rejects.toMatchObject({ status: 401, message: "E-mail ou senha inválidos." });
    expect(replace).not.toHaveBeenCalled();
  });
});
