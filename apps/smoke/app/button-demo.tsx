"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

// Client island for the Button checks: counters make activation and the unavailable-state guard observable.
export function ButtonDemo() {
  const [saved, setSaved] = useState(0);
  const [guarded, setGuarded] = useState(0);
  const [submitted, setSubmitted] = useState(0);
  const guard = () => setGuarded((n) => n + 1);
  return (
    <section className="flex flex-col gap-gap-md">
      <div className="flex flex-wrap items-center gap-gap-md">
        <Button onClick={() => setSaved((n) => n + 1)}>Запази промените</Button>
        <Button variant="secondary" disabled onClick={guard}>Изтрий</Button>
        <Button variant="ghost" aria-disabled onClick={guard}>Архивирай</Button>
      </div>
      <form
        className="flex flex-wrap items-center gap-gap-md"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted((n) => n + 1);
        }}
      >
        <input aria-label="Име" name="name" className="border border-border-input rounded-control-md px-inset-md" />
        <Button type="submit" size="sm" aria-disabled onClick={guard}>Изпрати</Button>
      </form>
      <p className="text-text-muted">
        Запазени: <output data-testid="saved">{saved}</output> · Блокирани: <output data-testid="guarded">{guarded}</output> ·
        Изпратени: <output data-testid="submitted">{submitted}</output>
      </p>
    </section>
  );
}
