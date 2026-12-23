import { dadosDemo } from "./demo";
import { configurado, dadosSupabase } from "./supabase";
import type { Dados } from "./tipos";

export const dados: Dados = configurado ? dadosSupabase : dadosDemo;
