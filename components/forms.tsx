"use client";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Address } from "@/lib/types";
export type Action = (
  data: FormData,
) => Promise<{ success?: string; error?: string; url?: string }>;
export function ActionForm({
  action,
  children,
  button = "Save changes",
  className = "",
  confirm,
}: {
  action: Action;
  children?: ReactNode;
  button?: string;
  className?: string;
  confirm?: string;
}) {
  const [busy, setBusy] = useState(false),
    [msg, setMsg] = useState<{ success?: string; error?: string }>({});
  const router = useRouter();
  return (
    <form
      className={"form " + className}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || (confirm && !window.confirm(confirm))) return;
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setMsg({});
        try {
          const r = await action(f);
          if (r.url) {
            location.assign(r.url);
            return;
          }
          setMsg(r);
          if (r.success) router.refresh();
        } catch {
          setMsg({ error: "The request failed. Please try again." });
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      <button className="btn" disabled={busy}>
        {busy ? "Working…" : button}
      </button>
      {msg.error && (
        <p className="error" role="alert">
          {msg.error}
        </p>
      )}
      {msg.success && (
        <p className="success" role="status">
          {msg.success}
        </p>
      )}
    </form>
  );
}
export function AddressFields({ value }: { value: Address }) {
  return (
    <div className="field-grid">
      {(
        [
          ["name", "Full name", "name"],
          ["line1", "Address line 1", "address-line1"],
          ["line2", "Address line 2 (optional)", "address-line2"],
          ["city", "City", "address-level2"],
          ["region", "State / region", "address-level1"],
          ["postal", "Postal code", "postal-code"],
          ["country", "Country (two-letter code)", "country"],
        ] as const
      ).map(([k, label, auto]) => (
        <label key={k}>
          {label}
          <input
            name={k}
            autoComplete={auto}
            required={!["line2", "region"].includes(k)}
            defaultValue={value[k]}
            maxLength={k === "country" ? 2 : k === "postal" ? 20 : 160}
            pattern={k === "country" ? "[A-Za-z]{2}" : undefined}
          />
        </label>
      ))}
    </div>
  );
}
