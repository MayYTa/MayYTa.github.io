import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  ChevronDown,
  CircleSlash,
  Cpu,
  FileSearch,
  FolderGit2,
  Languages,
  MessageSquareQuote,
  Quote,
  User,
  XCircle,
} from 'lucide-react';
import traces from '../data/ragDemo.json';
import type { Lang, Text } from '../data/portfolioData';

// Recorded with scripts/export_demo.py in the RAG repo; copy its demo_traces.json here to update.
type Example = (typeof traces.ejemplos)[number];
type Retrieved = Example['recuperados'][number];

const REPO = 'https://github.com/MayYTa/rag-model-private_data_protection';

// Results from the RAG repo's README
const STATS: { value: string; label: Text }[] = [
  {
    value: '0.95',
    label: { en: 'retrieval recall@5 (dev)', es: 'recall@5 de recuperación (dev)' },
  },
  {
    value: '0.83',
    label: { en: 'retrieval recall@5 (test)', es: 'recall@5 de recuperación (test)' },
  },
  {
    value: '16/19',
    label: {
      en: 'correct answers, manual review (dev)',
      es: 'respuestas correctas, revisión manual (dev)',
    },
  },
];

const T = {
  back: { en: 'Portfolio', es: 'Portafolio' },
  title: { en: 'RAG on personal data protection', es: 'RAG sobre protección de datos personales' },
  intro: {
    en: "Answers questions about Peru's Law 29733 and its regulation, citing the article it relies on, and abstains when the law does not answer. Everything runs locally.",
    es: 'Responde preguntas sobre la Ley 29733 del Perú y su reglamento citando el artículo en que se basa, y se abstiene cuando la norma no responde. Todo corre en local.',
  },
  recorded: {
    en: 'These are recorded runs of the real pipeline, not a live chat: the model needs a local GPU. Questions and answers are in Spanish, like the law. A learning project, not legal advice.',
    es: 'Son ejecuciones grabadas del pipeline real, no un chat en vivo: el modelo necesita una GPU local. Proyecto de aprendizaje, no es asesoría legal.',
  },
  pick: { en: 'Pick a question', es: 'Elige una pregunta' },
  answer: { en: 'Model answer', es: 'Respuesta del modelo' },
  cites: { en: 'Cites', es: 'Cita' },
  noCites: { en: 'No citation: the system abstained', es: 'Sin cita: el sistema se abstuvo' },
  review: { en: 'Manual review', es: 'Revisión manual' },
  expected: { en: 'Expected answer', es: 'Respuesta esperada' },
  retrieved: { en: 'Retrieved articles', es: 'Artículos recuperados' },
  retrievedHint: {
    en: 'The 5 most similar articles go to the model. It can only cite these.',
    es: 'Los 5 artículos más parecidos van al modelo. Solo puede citar estos.',
  },
  similarity: { en: 'similarity', es: 'similitud' },
  cited: { en: 'cited', es: 'citado' },
  expectedTag: { en: 'expected', es: 'esperado' },
  missing: {
    en: (a: string) => `The expected article (${a}) was not retrieved, so the model never saw it: a retrieval error.`,
    es: (a: string) => `El artículo esperado (${a}) no fue recuperado, así que el modelo nunca lo vio: error de recuperación.`,
  },
  note: { en: "Reviewer's note", es: 'Comentario de la revisión' },
  code: { en: 'Source code', es: 'Código' },
  pipeline: { en: 'How it works', es: 'Cómo funciona' },
} as const;

type Verdict = 'correct' | 'abstained' | 'incorrect' | 'unreviewed';

const verdictOf = (e: Example): Verdict => {
  if (e.revision.veredicto === 'incorrecta') return 'incorrect';
  if (e.revision.veredicto !== 'correcta') return 'unreviewed';
  return e.puede_responder ? 'correct' : 'abstained';
};

const VERDICT: Record<Verdict, { label: Text; className: string; Icon: typeof CheckCircle2 }> = {
  correct: {
    label: { en: 'Correct', es: 'Correcta' },
    className: 'text-[#6ee7b7] border-[#2dd4a0]/45 bg-[#2dd4a0]/10',
    Icon: CheckCircle2,
  },
  abstained: {
    label: { en: 'Correctly abstained', es: 'Abstención correcta' },
    className: 'text-[#67f3ff] border-[#38d9e8]/45 bg-[#38d9e8]/10',
    Icon: CircleSlash,
  },
  incorrect: {
    label: { en: 'Incorrect', es: 'Incorrecta' },
    className: 'text-[#fca5a5] border-[#f87171]/50 bg-[#f87171]/10',
    Icon: XCircle,
  },
  unreviewed: {
    label: { en: 'Not reviewed', es: 'Sin revisar' },
    className: 'text-[#97c2cc] border-[#97c2cc]/40 bg-white/5',
    Icon: CircleSlash,
  },
};

function Badge({ verdict, lang }: { verdict: Verdict; lang: Lang }) {
  const { label, className, Icon } = VERDICT[verdict];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${className}`}
    >
      <Icon className="h-3 w-3" />
      {label[lang]}
    </span>
  );
}

// "DS 016-2024-JUS (Reglamento)" + ["51.1"] matches DS 016-2024-JUS, art. 51
const isExpected = (e: Example, r: Retrieved) =>
  !!e.norma_esperada?.startsWith(r.norma) && e.articulos_esperados.some((a) => a.split('.')[0] === r.articulo);

const shortNorm = (norma: string) => norma.replace('DS 016-2024-JUS', 'Reglamento');

function RetrievedItem({
  e,
  r,
  rank,
  lang,
  maxSim,
  minSim,
}: {
  e: Example;
  r: Retrieved;
  rank: number;
  lang: Lang;
  maxSim: number;
  minSim: number;
}) {
  const [open, setOpen] = useState(false);
  const expected = isExpected(e, r);
  // Bar width is relative to this question's range, so small differences stay visible
  const width = 35 + (65 * (r.similitud - minSim)) / Math.max(maxSim - minSim, 0.001);
  return (
    <li className={`aero-well rounded-xl ${r.citado ? 'border-[#2dd4a0]/45' : ''}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center gap-3 px-3.5 py-2.5 text-left"
      >
        <span className="w-4 shrink-0 text-xs font-bold text-[#97c2cc]">{rank}</span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
            {shortNorm(r.norma)}, art. {r.articulo}
            {r.citado && (
              <span className="rounded-full bg-[#2dd4a0]/20 px-2 py-px text-[10px] font-bold uppercase tracking-wide text-[#6ee7b7]">
                {T.cited[lang]}
              </span>
            )}
            {expected && (
              <span className="rounded-full bg-[#f5a623]/15 px-2 py-px text-[10px] font-bold uppercase tracking-wide text-[#fbbf24]">
                {T.expectedTag[lang]}
              </span>
            )}
          </span>
          <span className="mt-1.5 flex items-center gap-2">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <span
                className={`block h-full rounded-full ${r.citado ? 'bg-[#2dd4a0]' : 'bg-[#38d9e8]/70'}`}
                style={{ width: `${width}%` }}
              />
            </span>
            <span className="w-24 shrink-0 text-right text-[11px] text-[#97c2cc]">
              {T.similarity[lang]} {r.similitud.toFixed(3)}
            </span>
          </span>
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-[#97c2cc] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <p lang="es" className="border-t border-[#38d9e8]/15 px-4 py-3 text-[13px] leading-relaxed">
          {r.texto}
        </p>
      )}
    </li>
  );
}

function ExampleView({ e, lang }: { e: Example; lang: Lang }) {
  const verdict = verdictOf(e);
  const sims = e.recuperados.map((r) => r.similitud);
  const missingExpected =
    e.articulos_esperados.length > 0 && !e.recuperados.some((r) => isExpected(e, r))
      ? `${shortNorm(e.norma_esperada?.split(' (')[0] ?? '')}, art. ${e.articulos_esperados.join(', ')}`
      : '';

  return (
    <div className="flex flex-col gap-5">
      <div className="aero-window rounded-2xl p-4 sm:p-5">
        {/* Question */}
        <div className="flex justify-end">
          <div className="flex max-w-[85%] items-start gap-2.5">
            <p lang="es" className="aero-gel-primary rounded-2xl rounded-tr-sm px-4 py-2.5 text-[15px]">
              {e.pregunta}
            </p>
            <span className="aero-nav-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
              <User className="h-4 w-4" />
            </span>
          </div>
        </div>

        {/* Answer */}
        <div className="mt-4 flex max-w-[92%] items-start gap-2.5">
          <span className="aero-sphere-play flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
            <Bot className="h-4 w-4" />
          </span>
          <div className="aero-well min-w-0 rounded-2xl rounded-tl-sm px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#97c2cc]">{T.answer[lang]}</p>
            <p lang="es" className="mt-1 text-[15px] leading-relaxed">
              {e.respuesta}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
              {e.citas.length ? (
                <>
                  <Quote className="h-3.5 w-3.5 text-[#2dd4a0]" />
                  <span className="font-semibold">{T.cites[lang]}:</span>
                  {e.citas.map((c) => (
                    <span key={c.norma + c.articulo} className="aero-tag rounded-full px-2.5 py-0.5 font-semibold">
                      {shortNorm(c.norma)}, art. {c.articulo}
                    </span>
                  ))}
                </>
              ) : (
                <span className="text-[#97c2cc]">{T.noCites[lang]}</span>
              )}
            </div>
          </div>
        </div>

        {/* Review */}
        <div className="mt-5 rounded-xl border border-[#38d9e8]/20 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold">{T.review[lang]}</span>
            <Badge verdict={verdict} lang={lang} />
          </div>
          <p className="mt-2 text-sm">
            <span className="font-semibold">{T.expected[lang]}: </span>
            <span lang="es">{e.respuesta_esperada}</span>
          </p>
          {e.revision.comentario && verdict === 'incorrect' && (
            <p className="mt-1 text-sm">
              <span className="font-semibold">{T.note[lang]}: </span>
              <span lang="es" className="text-[#fca5a5]">
                {e.revision.comentario}
              </span>
            </p>
          )}
          {missingExpected && verdict === 'incorrect' && (
            <p className="mt-2 text-sm">
              {/* Colour on the span: the glow mode sets the colour of every p */}
              <span className="text-[#fbbf24]">{T.missing[lang](missingExpected)}</span>
            </p>
          )}
        </div>
      </div>

      {/* Retrieved */}
      <div className="aero-window rounded-2xl">
        <div className="aero-titlebar flex items-center gap-2.5 px-5 py-3">
          <FileSearch className="h-3.5 w-3.5" />
          <h2 className="text-sm font-bold">{T.retrieved[lang]}</h2>
        </div>
        <div className="p-4 sm:p-5">
          <p className="mb-3 text-[13px] text-[#97c2cc]">{T.retrievedHint[lang]}</p>
          <ol className="flex flex-col gap-2">
            {e.recuperados.map((r, i) => (
              <RetrievedItem
                key={r.norma + r.articulo}
                e={e}
                r={r}
                rank={i + 1}
                lang={lang}
                maxSim={Math.max(...sims)}
                minSim={Math.min(...sims)}
              />
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

const params = new URLSearchParams(window.location.search);
const initialLang = (): Lang => (params.get('lang') === 'es' ? 'es' : 'en');
// ?q=pdp-031 opens a specific example
const initialExample = () => traces.ejemplos.find((e) => e.id === params.get('q'))?.id ?? traces.ejemplos[0].id;

export default function RagDemo() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [selected, setSelected] = useState(initialExample);
  const answerRef = useRef<HTMLDivElement>(null);

  const pick = (id: string) => {
    setSelected(id);
    // On phones the answer is below the list, so bring it into view
    if (!window.matchMedia('(min-width: 1024px)').matches) answerRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  const example = traces.ejemplos.find((e) => e.id === selected) ?? traces.ejemplos[0];

  useEffect(() => {
    document.documentElement.lang = lang;
    const url = new URL(window.location.href);
    url.searchParams.set('lang', lang);
    window.history.replaceState(null, '', url);
  }, [lang]);

  const recordedOn = new Intl.DateTimeFormat(lang === 'es' ? 'es-PE' : 'en-GB', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(traces.generado));
  const pipeline = [
    { Icon: MessageSquareQuote, text: { en: 'Question', es: 'Pregunta' } },
    {
      Icon: FileSearch,
      text: {
        en: `${traces.embeddings.split('/')[1]}: top ${traces.k} articles`,
        es: `${traces.embeddings.split('/')[1]}: ${traces.k} artículos`,
      },
    },
    {
      Icon: Cpu,
      text: { en: `${traces.modelo} on Ollama (local)`, es: `${traces.modelo} en Ollama (local)` },
    },
    { Icon: Quote, text: { en: 'Answer with citations', es: 'Respuesta con citas' } },
  ];

  return (
    <div className="font-illuminated relative min-h-screen text-[#d7eef2]">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-20 h-[28rem] w-[28rem] rounded-full bg-[#2dd4a0] opacity-14 blur-[145px]" />
        <div className="absolute top-1/5 -right-24 h-[30rem] w-[30rem] rounded-full bg-[#38d9e8] opacity-16 blur-[155px]" />
      </div>

      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6 lg:px-8">
        <nav className="aero-dock-bar mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 sm:px-5">
          <a
            href={`/?lang=${lang}#works`}
            className="aero-nav-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {T.back[lang]}
          </a>
          <div className="flex items-center gap-2">
            <a
              href={REPO}
              target="_blank"
              rel="noreferrer"
              className="aero-nav-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <FolderGit2 className="h-3.5 w-3.5 text-[#2dd4a0]" />
              {T.code[lang]}
            </a>
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'es' : 'en'))}
              aria-label={lang === 'en' ? 'Ver en español' : 'View in English'}
              className="aero-nav-btn flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <Languages className="h-3.5 w-3.5" />
              {lang === 'en' ? 'ES' : 'EN'}
            </button>
          </div>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 lg:px-8">
        <h1 className="aero-text-shadow text-2xl font-bold text-[#f2fbfd] sm:text-3xl">{T.title[lang]}</h1>
        <p className="mt-3 max-w-3xl text-[15px] leading-relaxed">{T.intro[lang]}</p>

        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="aero-window rounded-2xl p-4 sm:p-5 lg:col-span-7">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#97c2cc]">{T.pipeline[lang]}</p>
            <ol className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
              {pipeline.map(({ Icon, text }, i) => (
                <li key={text.en} className="flex items-center gap-2">
                  <span className="aero-tag inline-flex items-center gap-1.5 rounded-full px-3 py-1.5">
                    <Icon className="h-3.5 w-3.5 text-[#67f3ff]" />
                    {text[lang]}
                  </span>
                  {i < pipeline.length - 1 && <span className="text-[#38d9e8]">→</span>}
                </li>
              ))}
            </ol>
            <p className="mt-4 text-[13px] leading-relaxed text-[#a7d8e2]">
              {T.recorded[lang]} ({recordedOn})
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 lg:col-span-5">
            {STATS.map((s) => (
              <div key={s.label.en} className="aero-card flex flex-col justify-center rounded-2xl p-3.5 text-center">
                <span className="text-2xl font-bold text-[#f2fbfd]">{s.value}</span>
                <span className="mt-1 text-[11px] leading-snug text-[#a7d8e2]">{s.label[lang]}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Sticky lives on a wrapper: .aero-window sets position: relative */}
          <div className="lg:sticky lg:top-24 lg:col-span-4">
            <div className="aero-window rounded-2xl">
              <h2 className="aero-titlebar px-5 py-3 text-sm font-bold">{T.pick[lang]}</h2>
              <ul className="flex flex-col gap-2 p-3">
                {traces.ejemplos.map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => pick(e.id)}
                      aria-pressed={e.id === selected}
                      className={`flex w-full cursor-pointer flex-col items-start gap-2 rounded-xl px-3.5 py-3 text-left text-sm ${
                        e.id === selected ? 'aero-nav-btn-active' : 'aero-nav-btn'
                      }`}
                    >
                      <span lang="es" className="font-semibold leading-snug">
                        {e.pregunta}
                      </span>
                      <Badge verdict={verdictOf(e)} lang={lang} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div ref={answerRef} className="scroll-mt-24 lg:col-span-8">
            <ExampleView key={example.id} e={example} lang={lang} />
          </div>
        </div>
      </main>
    </div>
  );
}
