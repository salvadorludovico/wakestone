// Chamada de 5 em 5 minutos pelo GitHub Actions (.github/workflows/lembretes.yml), com o CRON_SECRET: o cron da Vercel no plano grátis só roda uma vez por dia.
import { timingSafeEqual } from "node:crypto";
import { varrer } from "./_avisos.js";

export async function POST(req: Request): Promise<Response> {
  const segredo = process.env.CRON_SECRET;
  const veio = Buffer.from(req.headers.get("authorization") ?? "");
  const certo = Buffer.from(`Bearer ${segredo}`);
  if (!segredo || veio.length !== certo.length || !timingSafeEqual(veio, certo)) return Response.json({}, { status: 401 });
  return Response.json(await varrer());
}
