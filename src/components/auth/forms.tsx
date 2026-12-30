"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/card";
import { SubmitButton } from "./submit-button";
import {
  signIn,
  signUp,
  sendMagicLink,
  requestPasswordReset,
  updatePassword,
  type FormState,
} from "@/lib/auth/actions";

function Message({ state }: { state: FormState }) {
  if (state?.error) return <Alert tone="danger">{state.error}</Alert>;
  if (state?.ok) return <Alert tone="ok">{state.ok}</Alert>;
  return null;
}

export function SignUpForm({ email, invited }: { email?: string; invited?: string } = {}) {
  const [state, action] = useActionState(signUp, undefined);
  if (state?.ok) return <Message state={state} />;
  return (
    <form action={action} className="space-y-4">
      <Field label="Vaše jméno" htmlFor="full_name">
        <Input id="full_name" name="full_name" autoComplete="name" required />
      </Field>
      {invited ? (
        <Alert tone="ok">Připojíte se do firmy {invited.replace(/\.$/, "")}. Registrujte se e-mailem, na který přišla pozvánka.</Alert>
      ) : (
        <Field label="Název firmy (nepovinné)" htmlFor="company_name" hint="Jste OSVČ? Klidně nechte prázdné.">
          <Input id="company_name" name="company_name" autoComplete="organization" />
        </Field>
      )}
      <Field label="E-mail" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required defaultValue={email} />
      </Field>
      <Field label="Heslo" htmlFor="password" hint="Aspoň 8 znaků.">
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="terms" required className="mt-0.5 size-5 accent-primary-800" />
        <span>
          Souhlasím s{" "}
          <Link href="/obchodni-podminky" className="font-semibold text-primary-600 underline" target="_blank">
            obchodními podmínkami
          </Link>{" "}
          a beru na vědomí{" "}
          <Link href="/ochrana-osobnich-udaju" className="font-semibold text-primary-600 underline" target="_blank">
            zpracování osobních údajů
          </Link>
          .
        </span>
      </label>
      <Message state={state} />
      <SubmitButton className="w-full" size="lg" pendingText="Zakládám účet…">
        Vyzkoušet 14 dní zdarma
      </SubmitButton>
      <p className="text-center text-sm text-muted-foreground">Bez platební karty. Zrušit můžete kdykoli.</p>
    </form>
  );
}

export function SignInForm({ next }: { next?: string }) {
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [state, action] = useActionState(mode === "password" ? signIn : sendMagicLink, undefined);
  return (
    <div>
      <div className="mb-5 grid grid-cols-2 rounded-xl bg-muted p-1 text-sm font-semibold" role="tablist">
        {(["password", "magic"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`h-10 rounded-lg ${mode === m ? "bg-white text-primary-900 shadow-sm" : "text-muted-foreground"}`}
          >
            {m === "password" ? "Heslem" : "Odkazem na e-mail"}
          </button>
        ))}
      </div>
      <form action={action} className="space-y-4" key={mode}>
        <input type="hidden" name="next" value={next ?? "/app"} />
        <Field label="E-mail" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required />
        </Field>
        {mode === "password" && (
          <Field label="Heslo" htmlFor="password">
            <Input id="password" name="password" type="password" autoComplete="current-password" required />
          </Field>
        )}
        <Message state={state} />
        <SubmitButton className="w-full" size="lg" variant="primary">
          {mode === "password" ? "Přihlásit se" : "Poslat přihlašovací odkaz"}
        </SubmitButton>
        {mode === "password" && (
          <p className="text-center text-sm">
            <Link href="/zapomenute-heslo" className="font-semibold text-primary-600 underline">
              Zapomněli jste heslo?
            </Link>
          </p>
        )}
      </form>
    </div>
  );
}

export function ResetRequestForm() {
  const [state, action] = useActionState(requestPasswordReset, undefined);
  if (state?.ok) return <Message state={state} />;
  return (
    <form action={action} className="space-y-4">
      <Field label="E-mail" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Message state={state} />
      <SubmitButton className="w-full" variant="primary">
        Poslat odkaz
      </SubmitButton>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action] = useActionState(updatePassword, undefined);
  return (
    <form action={action} className="space-y-4">
      <Field label="Nové heslo" htmlFor="password" hint="Aspoň 8 znaků.">
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <Message state={state} />
      <SubmitButton variant="primary">Uložit heslo</SubmitButton>
    </form>
  );
}
