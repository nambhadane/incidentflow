import ConnectionStatus from '../components/ConnectionStatus.jsx';

export default function Home() {
  return (
    <main className="grid min-h-dvh bg-slate-50 text-slate-900 lg:grid-cols-[42%_1fr]">
      <aside className="flex flex-col bg-[#101932] px-7 py-9 text-white sm:px-14 lg:py-14">
        <div className="flex items-center gap-3 text-2xl font-semibold tracking-tight">
          <img src="/pulse.svg" width="40" height="40" alt="" />
          IncidentFlow
        </div>
        <div className="my-auto pt-12 lg:pt-24">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">
            Incident management
          </p>
          <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl lg:text-[5.4vw] lg:leading-[1.06]">
            Report. <br className="hidden lg:block" />
            Investigate. <br className="hidden lg:block" />
            <span className="text-indigo-300">Resolve.</span>
          </h1>
          <p className="mt-6 max-w-sm leading-7 text-slate-300">
            A shared workspace for developers and DevOps teams to track incidents from first alert to resolution.
          </p>
        </div>
        <svg aria-hidden="true" viewBox="0 0 420 140" className="mt-10 hidden w-full lg:block">
          <defs>
            <pattern id="grid" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="1" fill="#39446c" />
            </pattern>
          </defs>
          <rect width="420" height="140" fill="url(#grid)" />
          <path d="M0 77H91l14-21 14 35 14-14h42l21-63 28 112 21-70 14 21h112"
            fill="none" stroke="#928bff" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="371" cy="77" r="14" fill="#928bff" opacity=".25" />
          <circle cx="371" cy="77" r="6" fill="#bcb8ff" />
        </svg>
      </aside>
      <section className="m-auto w-full max-w-xl px-6 py-12 sm:px-10">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Welcome to IncidentFlow</h2>
        <p className="mt-3 leading-6 text-slate-600">
          Check the connection between this browser and the IncidentFlow API.
        </p>
        <ConnectionStatus />
      </section>
    </main>
  );
}
