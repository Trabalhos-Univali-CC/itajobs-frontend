"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";

type FiltroMultiploVagasProps<T extends string> = {
  id: string;
  label: string;
  opcoes: readonly { value: T; label: string }[];
  selecionados: T[];
  onChange: (selecionados: T[]) => void;
};

export function FiltroMultiploVagas<T extends string>({ id, label, opcoes, selecionados, onChange }: FiltroMultiploVagasProps<T>) {
  return (
    <FieldSet id={id} className="min-w-0 gap-1.5">
      <FieldLegend variant="label">{label}</FieldLegend>
      <div className="flex flex-wrap gap-1.5">
        {opcoes.map(({ value, label }) => {
          const idOpcao = `${id}-${value}`;
          return (
            <FieldLabel
              key={value}
              htmlFor={idOpcao}
              className="min-h-9 max-w-full cursor-pointer items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs font-normal transition-colors hover:border-primary/25 has-data-checked:text-primary has-focus-visible:ring-2 has-focus-visible:ring-ring/40"
            >
              <Checkbox
                id={idOpcao}
                className="size-3.5 rounded-sm after:hidden [&_[data-slot=checkbox-indicator]>svg]:size-3"
                aria-labelledby={`${idOpcao}-label`}
                checked={selecionados.includes(value)}
                onCheckedChange={(marcado) => onChange(marcado
                  ? [...selecionados, value]
                  : selecionados.filter((opcao) => opcao !== value))}
              />
              <span id={`${idOpcao}-label`} className="min-w-0 break-words">{label}</span>
            </FieldLabel>
          );
        })}
      </div>
    </FieldSet>
  );
}
