import { Link } from "@/components/ui/link";

export default function Page() {
  return (
    <main className="p-layout-md">
      <p>
        Преди да изпратиш заявката, прочети <Link href="#terms">условията за ползване</Link> и виж какво се променя през 2027 г.
      </p>
      <p id="terms" className="text-text-muted">Условия за ползване</p>
    </main>
  );
}
