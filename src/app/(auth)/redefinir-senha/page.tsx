import type { Metadata } from "next";
import { PasswordRecoveryCard } from "@/features/auth/components/PasswordRecoveryCard";

export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false, follow: false } };

export default async function RedefinirSenhaPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  return <PasswordRecoveryCard redefinir token={typeof token === "string" ? token : undefined} />;
}
