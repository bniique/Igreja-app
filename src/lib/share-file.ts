"use client";

/**
 * Envia imagem + texto pelo menu de compartilhar do celular (WhatsApp, Instagram…).
 * Devolve false quando o aparelho não suporta arquivos — aí quem chamou abre o wa.me só com texto.
 */
export async function shareImageWithText(imageUrl: string, text: string, fileName = "cartaz") {
  if (typeof navigator === "undefined" || !navigator.share) return false;
  try {
    const res = await fetch(imageUrl);
    const blob = await res.blob();
    const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
    const file = new File([blob], `${fileName}.${ext}`, { type: blob.type || "image/jpeg" });
    if (navigator.canShare && !navigator.canShare({ files: [file] })) return false;
    await navigator.share({ files: [file], text });
    return true;
  } catch (err) {
    // cancelado pelo usuário: não abre o WhatsApp por cima
    if (err instanceof DOMException && err.name === "AbortError") return true;
    return false;
  }
}
