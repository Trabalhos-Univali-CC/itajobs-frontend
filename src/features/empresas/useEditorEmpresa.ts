"use client";

import { useRef, useState } from "react";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { empresaTemAlteracoes, gravarRascunhoEmpresa, type RascunhoEmpresa } from "./rascunhoEmpresa";
import { salvarEmpresa } from "./salvarEmpresa";

export function useEditorEmpresa(inicial: RascunhoEmpresa, avisoInicial: string | null) {
  const [dados, setDados] = useState(inicial);
  const atual = useRef(inicial);
  const [erroCache, setErroCache] = useState(avisoInicial);
  const [guardando, setGuardando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const revisao = useRef(0);
  const salvando = useRef(false);
  const persistir = async (novo: RascunhoEmpresa) => {
    const versao = ++revisao.current;
    setGuardando(true);
    try { await gravarRascunhoEmpresa(novo.idEmpresa, empresaTemAlteracoes(novo) ? novo : null); if (versao === revisao.current) setErroCache(null); }
    catch { if (versao === revisao.current) setErroCache("Não foi possível guardar o rascunho neste navegador. Mantenha esta página aberta até salvar."); }
    finally { if (versao === revisao.current) setGuardando(false); }
  };
  const confirmar = async (novo: RascunhoEmpresa) => { atual.current = novo; setDados(novo); await persistir(novo); };
  const alterar = (acao: (anterior: RascunhoEmpresa) => RascunhoEmpresa) => {
    if (salvando.current) return;
    const novo = acao(atual.current);
    atual.current = novo; setDados(novo); setSalvo(false);
    void persistir(novo);
  };
  const formulario = useFormSubmit(async () => {
    if (salvando.current) return;
    salvando.current = true;
    try {
      await salvarEmpresa(atual.current, confirmar);
      try { await gravarRascunhoEmpresa(inicial.idEmpresa, null); setErroCache(null); }
      catch { setErroCache("Os dados foram salvos, mas não foi possível apagar o rascunho deste navegador."); }
      setSalvo(true);
    } finally { salvando.current = false; }
  });
  return { dados, alterar, guardando, salvo, pendente: empresaTemAlteracoes(dados), erro: formulario.erro, erroCache, enviando: formulario.enviando, onSubmit: formulario.onSubmit };
}
