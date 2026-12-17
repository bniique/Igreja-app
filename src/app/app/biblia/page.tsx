import { BiblePicker } from "./bible-picker";

export const metadata = { title: "Bíblia" };

export default function BibliaPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl uppercase">Bíblia</h1>
        <p className="mt-1 rounded-xl bg-white/80 p-3 text-xs text-muted-foreground">
          Escolha o livro, o capítulo e, se quiser, o versículo. Abre no app da Bíblia (YouVersion), que é gratuito. Se o app não estiver
          instalado, abre no navegador.
        </p>
      </div>
      <BiblePicker />
    </div>
  );
}
