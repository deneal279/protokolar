/** Překlad chyb přihlášení do lidské češtiny. */
export function authErrorCs(message?: string | null): string {
  const m = (message ?? "").toLowerCase();
  if (m.includes("invalid login credentials")) return "E-mail nebo heslo nesedí. Zkuste to prosím znovu.";
  if (m.includes("email not confirmed")) return "E-mail zatím není ověřený. Klikněte na odkaz, který jsme vám poslali.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "Tento e-mail už je zaregistrovaný. Zkuste se přihlásit.";
  if (m.includes("password should be") || m.includes("weak password"))
    return "Heslo je příliš slabé. Použijte aspoň 8 znaků.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Příliš mnoho pokusů. Počkejte prosím chvíli a zkuste to znovu.";
  if (m.includes("invalid email") || m.includes("unable to validate email"))
    return "Zkontrolujte prosím zadaný e-mail.";
  if (m.includes("expired") || m.includes("invalid") && m.includes("token"))
    return "Odkaz už vypršel. Nechte si poslat nový.";
  return "Něco se nepovedlo. Zkuste to prosím znovu za chvíli.";
}
