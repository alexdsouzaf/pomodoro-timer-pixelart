import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "./dictionaries";
import PomodoroTimer from "@/components/PomodoroTimer";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;

  if (!hasLocale(lang)) notFound();

  const dict = await getDictionary(lang);
  const p = dict.page;

  return (
    <div className="flex flex-col min-h-screen">
      <div className="ad-banner w-full h-[60px]">
        {p.ad}
      </div>

      <main className="flex flex-col flex-1 items-center gap-6 px-4 py-6">
        <h1
          className="text-center"
          style={{
            fontSize: "clamp(1rem, 2.5vw, 1.5rem)",
            letterSpacing: "0.08em",
            color: "#e05252",
          }}
        >
          {p.title}
        </h1>

        <div className="flex flex-col gap-6 w-full max-w-[680px]">
          <div className="pixel-card w-full">
            <PomodoroTimer dict={dict.timer} />
          </div>

          <div className="pomodoro-info">
            <h2>{p.about.heading}</h2>
            <p>{p.about.description}</p>
            <ul className="pomodoro-steps">
              {p.about.steps.map((step: string, i: number) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
            <p>{p.about.conclusion}</p>
          </div>
        </div>
      </main>

      <div className="ad-banner w-full h-[60px] sticky bottom-0">
        {p.ad}
      </div>
    </div>
  );
}
