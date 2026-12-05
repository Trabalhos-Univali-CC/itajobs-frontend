import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useVagaVencida } from "@/features/vagas/useVagaVencida";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-01T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useVagaVencida", () => {
  it.each([null, undefined, "", "sem data"])("considera aberta a vaga sem prazo válido: %s", (expiraEm) => {
    const { result } = renderHook(() => useVagaVencida(expiraEm));
    expect(result.current).toBe(false);
  });

  it("considera vencida a vaga com prazo no passado", () => {
    const { result } = renderHook(() => useVagaVencida("2026-11-30T12:00:00Z"));
    expect(result.current).toBe(true);
  });

  it("considera vencida no exato instante do prazo", () => {
    const { result } = renderHook(() => useVagaVencida("2026-12-01T12:00:00Z"));
    expect(result.current).toBe(true);
  });

  it("muda para vencida quando o prazo chega com a página aberta", () => {
    const { result } = renderHook(() => useVagaVencida("2026-12-01T12:00:05Z"));
    expect(result.current).toBe(false);
    act(() => {
      vi.advanceTimersByTime(4_000);
    });
    expect(result.current).toBe(false);
    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(result.current).toBe(true);
  });
});
