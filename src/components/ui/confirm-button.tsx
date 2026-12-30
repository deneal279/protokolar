"use client";

/** Odesílací tlačítko formuláře, které se nejdřív zeptá. */
export function ConfirmButton({ question, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { question: string }) {
  return (
    <button
      type="submit"
      {...props}
      onClick={(e) => {
        if (!window.confirm(question)) e.preventDefault();
      }}
    />
  );
}
