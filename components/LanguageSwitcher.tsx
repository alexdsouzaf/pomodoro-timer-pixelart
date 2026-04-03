/**
 * components/LanguageSwitcher.tsx  —  Botão de troca de idioma
 *
 * Este é um Client Component ("use client") porque usa hooks do Next.js que
 * dependem do navegador: useRouter (para navegar) e usePathname (para ler
 * a URL atual). Server Components não têm acesso ao browser.
 *
 * Como funciona a troca de idioma?
 *   1. usePathname() lê o path atual, ex.: "/pt" ou "/pt/outra-pagina"
 *   2. handleSwitch() substitui o segmento de locale no path:
 *      "/pt" → "/en"  |  "/en/timer" → "/pt/timer"
 *   3. router.push() navega para o novo path sem recarregar a página toda
 *      (client-side navigation do Next.js)
 *
 * O que o componente recebe via props?
 *   currentLang  → locale ativo ("pt" ou "en"), passado pelo Server Layout
 *   label        → texto do botão vindo do dicionário (ex.: "EN" quando
 *                  o idioma atual é PT, e "PT" quando é EN)
 *
 * Por que o label vem do dicionário e não é calculado aqui?
 *   Para manter toda a lógica de tradução centralizada nos arquivos JSON.
 *   Se precisar alterar o texto do botão, basta editar o JSON — sem tocar
 *   no componente.
 */
"use client";

import { useRouter, usePathname } from "next/navigation";

interface LanguageSwitcherProps {
  /** Locale atualmente ativo: "pt" ou "en" */
  currentLang: string;
  /** Texto exibido no botão — deve indicar o idioma de DESTINO (ex.: "EN") */
  label: string;
}

export default function LanguageSwitcher({ currentLang, label }: LanguageSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();

  // O locale de destino é sempre o oposto do atual
  const targetLang = currentLang === "pt" ? "en" : "pt";

  const handleSwitch = () => {
    // Substitui apenas o segmento do locale no path atual.
    // Ex.: pathname="/pt/outra-pagina" → newPath="/en/outra-pagina"
    const newPath = pathname.replace(`/${currentLang}`, `/${targetLang}`);
    router.push(newPath);
  };

  return (
    <button
      onClick={handleSwitch}
      className="pixel-btn pixel-btn-gray"
      style={{ fontSize: "0.7rem", padding: "4px 10px" }}
      // aria-label descreve a ação para leitores de tela
      aria-label={`Switch to ${targetLang === "en" ? "English" : "Português"}`}
    >
      {label}
    </button>
  );
}
