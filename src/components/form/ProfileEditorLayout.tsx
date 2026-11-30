import type { ComponentProps, ReactNode } from "react";
import { LuEye, LuSave } from "react-icons/lu";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { SubmitButton } from "@/components/form/SubmitButton";

type ProfileEditorLayoutProps = Pick<ComponentProps<"div">, "onChangeCapture" | "onResetCapture"> & {
  form: string;
  pending: boolean;
  saveDisabled?: boolean;
  saved: boolean;
  error: string | null;
  status?: string | null;
  preview?: ReactNode;
  children: ReactNode;
};

export function ProfileEditorLayout({ form, pending, saveDisabled, saved, error, status, preview, children, onChangeCapture, onResetCapture }: ProfileEditorLayoutProps) {
  const mensagem = saved ? "Dados salvos." : status ?? "As alterações ficam em rascunho até salvar.";
  if (!preview) return <div onChangeCapture={onChangeCapture} onResetCapture={onResetCapture} className="relative z-10 mx-auto mt-4 max-w-6xl space-y-6 px-4 sm:px-6">
    <div className="space-y-3">
      <FormErrorAlert message={error} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p role="status" className="text-xs text-muted-foreground">{mensagem}</p>
        <SubmitButton form={form} pending={pending} disabled={saveDisabled} pendingLabel="Salvando..." icon={LuSave} size="lg" className="w-full sm:w-auto">Salvar dados</SubmitButton>
      </div>
    </div>
    <div className="flex min-w-0 flex-col gap-5">{children}</div>
  </div>;
  return <div onChangeCapture={onChangeCapture} onResetCapture={onResetCapture} className="relative z-10 mx-auto mt-4 grid max-w-6xl items-start gap-6 px-4 pb-40 sm:px-6 lg:grid-cols-[minmax(0,1fr)_23rem] lg:pb-0">
    <div className="flex min-w-0 flex-col gap-5">{children}</div>
    <aside aria-label="Pré-visualização e salvamento" className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7.5rem)] lg:self-start">
      <div className="hidden shrink-0 flex-col gap-3 lg:flex">
        <FormErrorAlert message={error} />
        <SubmitButton form={form} pending={pending} disabled={saveDisabled} pendingLabel="Salvando..." icon={LuSave} size="lg" className="w-full">Salvar dados</SubmitButton>
        <p role="status" className="text-center text-xs text-muted-foreground">{mensagem}</p>
      </div>
      <div className="min-h-0 lg:overflow-y-auto lg:pr-1"><p className="mb-2 flex items-center gap-2 px-1 text-sm font-medium text-muted-foreground"><LuEye aria-hidden className="size-4" />Pré-visualização</p>{preview}</div>
    </aside>
    <div className="fixed inset-x-4 bottom-4 z-40 flex flex-col gap-3 sm:inset-x-6 lg:hidden">
      <FormErrorAlert message={error} />
      <SubmitButton form={form} pending={pending} disabled={saveDisabled} pendingLabel="Salvando..." icon={LuSave} size="lg" className="w-full">Salvar dados</SubmitButton>
      <p role="status" className="rounded-lg bg-background/95 px-3 py-1.5 text-center text-xs text-muted-foreground">{mensagem}</p>
    </div>
  </div>;
}
