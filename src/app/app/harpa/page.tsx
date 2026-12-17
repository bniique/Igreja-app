import { HarpaPicker } from "./harpa-picker";

export const metadata = { title: "Harpa Cristã" };

export default function HarpaPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl uppercase">Harpa Cristã</h1>
        <p className="mt-1 rounded-xl bg-white/80 p-3 text-xs text-muted-foreground">
          As letras da Harpa são da CPAD, por isso ficam no app da Harpa. Digite o número do hino e abra o app.
        </p>
      </div>
      <HarpaPicker />
    </div>
  );
}
