import { PortScene } from "@/components/port-scene/PortScene";
import { LoginCard } from "@/features/auth/components/LoginCard";
import { redirect } from "next/navigation";
import { obterUsuario } from "@/lib/sessao";
import { destinoAposLogin } from "@/lib/redirecionamento";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const parametros = await searchParams;
  const proximo = typeof parametros.next === "string" ? parametros.next : null;
  const usuario = await obterUsuario();
  if (usuario) redirect(destinoAposLogin(usuario.tipo, proximo));
  return (
    <main className="relative flex min-h-screen flex-1 items-center justify-center bg-neutral-950 px-4 py-10">
      <div aria-hidden className="fixed inset-0">
        <PortScene className="scale-[1.02] blur-[2px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(10,10,10,0.25),rgba(10,10,10,0.7))]" />
      </div>
      <LoginCard proximo={proximo} />
    </main>
  );
}
