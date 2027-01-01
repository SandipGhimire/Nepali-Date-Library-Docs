export interface FAQItem {
  question: string;
  answer: string;
}

/** Visible questions and answers. Keep the FAQPage markup on the same page fed from the same list. */
export function FAQ({ items }: { items: FAQItem[] }) {
  return (
    <section aria-labelledby="faq-heading" className="mx-auto w-full max-w-4xl px-4 sm:px-6 py-12 sm:py-16">
      <h2 id="faq-heading" className="text-2xl font-bold tracking-tight sm:text-3xl text-fd-foreground">
        Frequently asked questions
      </h2>
      <div className="mt-6 divide-y divide-fd-border rounded-xl border border-fd-border bg-fd-card">
        {items.map((item) => (
          <details key={item.question} className="group px-5 py-4">
            <summary className="cursor-pointer font-semibold text-fd-foreground">{item.question}</summary>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-fd-muted-foreground">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
