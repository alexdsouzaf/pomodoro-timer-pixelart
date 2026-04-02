"use client";

import { useRouter, usePathname } from "next/navigation";

interface LanguageSwitcherProps {
  currentLang: string;
  label: string;
}

export default function LanguageSwitcher({ currentLang, label }: LanguageSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();

  const targetLang = currentLang === "pt" ? "en" : "pt";

  const handleSwitch = () => {
    // Replace the current locale segment in the pathname
    const newPath = pathname.replace(`/${currentLang}`, `/${targetLang}`);
    router.push(newPath);
  };

  return (
    <button
      onClick={handleSwitch}
      className="pixel-btn pixel-btn-gray"
      style={{ fontSize: "0.7rem", padding: "4px 10px" }}
      aria-label={`Switch to ${targetLang === "en" ? "English" : "Português"}`}
    >
      {label}
    </button>
  );
}
