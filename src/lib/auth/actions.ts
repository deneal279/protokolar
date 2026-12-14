"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/config/app";
import { authErrorCs } from "./errors";

export type FormState = { error?: string; ok?: string } | undefined;

function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") ? n : "/app";
}

const signUpSchema = z.object({
  full_name: z.string().trim().min(2, "Vyplňte prosím jméno."),
  company_name: z.string().trim().optional(),
  email: z.string().trim().email("Zkontrolujte prosím e-mail."),
  password: z.string().min(8, "Heslo musí mít aspoň 8 znaků."),
  terms: z.literal("on", { message: "Pro registraci je potřeba souhlasit s obchodními podmínkami." }),
});

export async function signUp(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { email, password, full_name, company_name } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name, company_name: company_name || full_name },
      emailRedirectTo: `${siteUrl()}/auth/callback?next=/app`,
    },
  });
  if (error) return { error: authErrorCs(error.message) };
  // Pokud je ověření e-mailu vypnuté, rovnou jsme přihlášeni.
  if (data.session) redirect("/app");
  return { ok: `Hotovo! Poslali jsme vám e-mail na ${email}. Klikněte na odkaz v něm a účet se aktivuje.` };
}

export async function signIn(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Vyplňte prosím e-mail a heslo." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: authErrorCs(error.message) };
  redirect(safeNext(formData.get("next")));
}

export async function sendMagicLink(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!z.string().email().safeParse(email).success) return { error: "Zkontrolujte prosím e-mail." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${siteUrl()}/auth/callback?next=${encodeURIComponent(safeNext(formData.get("next")))}`,
    },
  });
  if (error) return { error: authErrorCs(error.message) };
  return { ok: `Poslali jsme přihlašovací odkaz na ${email}. Stačí na něj kliknout.` };
}

export async function signInWithGoogle(formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${siteUrl()}/auth/callback?next=${encodeURIComponent(safeNext(formData.get("next")))}`,
    },
  });
  if (error || !data.url) redirect("/prihlaseni?chyba=google");
  redirect(data.url);
}

export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!z.string().email().safeParse(email).success) return { error: "Zkontrolujte prosím e-mail." };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/callback?next=/app/nastaveni/heslo`,
  });
  // Záměrně neprozrazujeme, zda účet existuje.
  return { ok: "Pokud u nás účet s tímto e-mailem existuje, poslali jsme vám odkaz pro nastavení nového hesla." };
}

export async function updatePassword(_: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) return { error: "Heslo musí mít aspoň 8 znaků." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: authErrorCs(error.message) };
  return { ok: "Heslo je změněné." };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/prihlaseni");
}
