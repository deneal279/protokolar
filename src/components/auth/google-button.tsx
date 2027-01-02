import { signInWithGoogle } from "@/lib/auth/actions";
import { SubmitButton } from "./submit-button";

/**
 * Google přihlášení se ukáže, až když je nastavené v Supabase (Authentication → Providers → Google)
 * a proměnná NEXT_PUBLIC_GOOGLE_LOGIN=1. Jinak by tlačítko vedlo na chybu.
 */
export function GoogleSignIn(props: { next?: string; label?: string }) {
  if (process.env.NEXT_PUBLIC_GOOGLE_LOGIN !== "1") return null;
  return (
    <>
      <GoogleButton {...props} />
      <OrDivider />
    </>
  );
}

function GoogleButton({ next, label = "Pokračovat přes Google" }: { next?: string; label?: string }) {
  return (
    <form action={signInWithGoogle}>
      <input type="hidden" name="next" value={next ?? "/app"} />
      <SubmitButton variant="outline" className="w-full">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z" />
        </svg>
        {label}
      </SubmitButton>
    </form>
  );
}

function OrDivider() {
  return (
    <div className="my-5 flex items-center gap-3 text-sm text-muted-foreground">
      <span className="h-px flex-1 bg-border" />
      nebo
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}
