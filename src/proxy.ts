import { NextResponse, type NextRequest } from "next/server";
import { cabecalhoDestino } from "@/lib/redirecionamento";

export function proxy(request: NextRequest) {
  const destino = request.nextUrl.clone();
  destino.searchParams.delete("_rsc");
  const cabecalhos = new Headers(request.headers);
  cabecalhos.set(cabecalhoDestino, `${destino.pathname}${destino.search}`);
  return NextResponse.next({ request: { headers: cabecalhos } });
}

export const config = {
  matcher: ["/", "/vagas/:path*", "/cadastros/:path*", "/curriculo/:path*", "/painel/:path*"],
};
