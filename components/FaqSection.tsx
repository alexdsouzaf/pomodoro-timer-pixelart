/**
 * components/FaqSection.tsx  —  Seção de FAQ com acordeão e JSON-LD Schema
 *
 * Este componente é um React Server Component (sem "use client"). Ele recebe
 * os itens do FAQ vindos do dicionário e:
 *   1. Renderiza um acordeão acessível usando <details>/<summary> nativos do
 *      HTML — funciona sem JavaScript e é amigável a leitores de tela.
 *   2. Injeta um <script type="application/ld+json"> com o FAQ Schema
 *      (schema.org/FAQPage) para melhorar o SEO e possibilitar que o Google
 *      exiba respostas diretamente nos resultados de busca (rich results).
 *
 * Por que <details>/<summary> e não um componente com useState?
 *   - Funciona sem JavaScript (Server Component)
 *   - Nativo do navegador: comportamento de acordeão sem código extra
 *   - Acessível por padrão (teclado, screen readers)
 *   - Melhor desempenho: sem hidratação nem re-renders no cliente
 */

/** Estrutura de um item do FAQ vinda do dicionário */
export interface FaqItem {
  question: string;
  answer: string;
  steps?: string[];
}

interface FaqSectionProps {
  heading: string;
  items: FaqItem[];
}

export default function FaqSection({ heading, items }: FaqSectionProps) {
  /** JSON-LD estruturado para FAQ Schema (schema.org/FAQPage) */
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        // Use the prose `answer` field for the schema — it's a pre-formatted
        // summary of the steps, suitable for search result rich snippets.
        text: item.answer,
      },
    })),
  };

  return (
    <>
      {/* JSON-LD injetado no <head> via renderização servidor — invisível ao
          usuário, mas lido pelos crawlers do Google para rich results.       */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="faq-section" aria-label={heading}>
        <h2 className="faq-heading">{heading}</h2>

        {items.map((item) => (
          <details key={item.question} className="faq-item">
            <summary className="faq-question">{item.question}</summary>

            <div className="faq-answer">
              {item.steps ? (
                /* Se o item tiver passos, renderiza como lista ordenada —
                   os passos têm sequência obrigatória (ol = ordered list). */
                <ol className="faq-steps">
                  {item.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              ) : (
                <p>{item.answer}</p>
              )}
            </div>
          </details>
        ))}
      </section>
    </>
  );
}
