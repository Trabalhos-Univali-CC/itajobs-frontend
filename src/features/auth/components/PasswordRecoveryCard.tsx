"use client";

import Link from "next/link";
import { useState } from "react";
import { LuArrowLeft, LuKeyRound, LuMail } from "react-icons/lu";
import { ItajobsLogo } from "@/components/brand/ItajobsLogo";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { SubmitButton } from "@/components/form/SubmitButton";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { post } from "@/lib/api";

export function PasswordRecoveryCard({ redefinir = false, token }: { redefinir?: boolean; token?: string }) {
  const [concluido, setConcluido] = useState(false);
  const tokenValido = !!token?.trim() && token.length <= 200;
  const { erro, enviando, onSubmit } = useFormSubmit(async (form) => {
    if (redefinir) {
      if (!tokenValido) throw new Error("O link de recuperação é inválido. Solicite um novo link.");
      const novaSenha = String(form.get("novaSenha") ?? "");
      if (novaSenha !== form.get("confirmarSenha")) throw new Error("As senhas não coincidem.");
      await post("/api/auth/redefinir-senha", { token, novaSenha });
    } else {
      await post("/api/auth/esqueci-senha", { email: String(form.get("email") ?? "").trim().toLowerCase() });
    }
    setConcluido(true);
  });

  return (
    <main className="flex min-h-screen items-center justify-center bg-primary px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <ItajobsLogo className="mx-auto w-24" />
        <Card className="gap-5 rounded-3xl border-4 border-white/20 bg-clip-padding p-6 sm:p-8">
          <div className="space-y-2"><LuKeyRound aria-hidden className="size-8 text-primary" /><h1 className="text-2xl font-bold text-primary">{redefinir ? "Criar nova senha" : "Recuperar senha"}</h1><p className="text-sm leading-relaxed text-muted-foreground">{redefinir ? "Escolha uma nova senha para acessar sua conta ItaJobs." : "Informe o e-mail usado no seu cadastro para solicitar a recuperação."}</p></div>
          {concluido ? <div role="status" className="rounded-xl bg-accent p-4 text-sm leading-relaxed text-primary">{redefinir ? "Sua senha foi redefinida. Você já pode entrar com a nova senha." : "Se houver uma conta com esse e-mail, você receberá as instruções para redefinir sua senha. Confira também a caixa de spam."}</div> : redefinir && !tokenValido ? <><FormErrorAlert message="O link de recuperação está incompleto ou é inválido." /><Link href="/esqueci-senha" className={buttonVariants()}>Solicitar novo link</Link></> : <form onSubmit={onSubmit}>
            <fieldset disabled={enviando} className="space-y-4">
              {redefinir ? <><Input id="novaSenha" name="novaSenha" label="Nova senha" type="password" minLength={8} maxLength={100} required autoComplete="new-password" description="Use pelo menos 8 caracteres." /><Input id="confirmarSenha" name="confirmarSenha" label="Confirmar nova senha" type="password" minLength={8} maxLength={100} required autoComplete="new-password" /></> : <Input id="email" name="email" label="E-mail" icon={<LuMail />} type="email" required maxLength={100} autoComplete="email" placeholder="seu@email.com" />}
              <FormErrorAlert message={erro} />
              <SubmitButton pending={enviando} pendingLabel="Enviando..." className="w-full">{redefinir ? "Salvar nova senha" : "Enviar instruções"}</SubmitButton>
              {redefinir && erro && <Link href="/esqueci-senha" className="block text-sm text-primary underline underline-offset-4">Solicitar novo link</Link>}
            </fieldset>
          </form>}
          <Link href="/login" className="inline-flex min-h-11 items-center justify-center gap-2 text-sm font-medium text-primary hover:underline"><LuArrowLeft aria-hidden />Voltar para o login</Link>
        </Card>
      </div>
    </main>
  );
}
