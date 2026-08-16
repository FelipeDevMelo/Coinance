import { createClient } from "@supabase/supabase-js";

// Cliente Supabase pronto. Enquanto usamos mock, ele fica ocioso.
// Quando o schema existir, troque as leituras em app/*/page.tsx por queries aqui.
//
// Preencha .env.local:
//   NEXT_PUBLIC_SUPABASE_URL=...
//   NEXT_PUBLIC_SUPABASE_ANON_KEY=...

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabase =
  url && anon ? createClient(url, anon) : null;

// Exemplo de como as telas vão puxar dados reais (depois do schema pronto):
//
//   const { data } = await supabase!
//     .from("v_gastos_por_categoria")
//     .select("*");
//
// A view já devolve agregado — o front só renderiza.
