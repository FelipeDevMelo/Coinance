import { createClient } from "@supabase/supabase-js";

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
