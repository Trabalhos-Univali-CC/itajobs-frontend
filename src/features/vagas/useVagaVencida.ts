import { useEffect, useState } from "react";

export function useVagaVencida(expiraEm?: string | null) {
  const vencimento = Date.parse(expiraEm ?? "");
  const [agora, setAgora] = useState(Date.now);

  useEffect(() => {
    if (!Number.isFinite(vencimento)) return;
    let timer: ReturnType<typeof setTimeout>;
    function agendar() {
      const restante = vencimento - Date.now();
      if (restante <= 0) setAgora(Date.now());
      else timer = setTimeout(agendar, Math.min(restante, 2_147_483_647));
    }
    timer = setTimeout(agendar, 0);
    return () => clearTimeout(timer);
  }, [vencimento]);

  return Number.isFinite(vencimento) && agora >= vencimento;
}
