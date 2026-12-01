
import { Search, ArrowRight, MapPin, ShieldCheck, Heart } from 'lucide-react'

function App() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">

      {/* NAVBAR */}
      <nav className="flex items-center justify-between border-b border-slate-200 bg-white px-8 py-5">
        <div className="text-2xl font-bold">
          Campus<span className="text-emerald-600">Find</span>
        </div>

        <div className="hidden items-center gap-8 md:flex">
          <a href="#" className="text-sm text-slate-600 hover:text-emerald-600">
            Home
          </a>
          <a href="#" className="text-sm text-slate-600 hover:text-emerald-600">
            Lost & Found
          </a>
          <a href="#" className="text-sm text-slate-600 hover:text-emerald-600">
            How it works
          </a>
        </div>

        <div className="flex gap-3">
          <button className="rounded-lg px-4 py-2 text-sm font-medium">
            Login
          </button>

          <button className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
            Get Started
          </button>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="grid items-center gap-16 md:grid-cols-2">

          <div>
            <div className="mb-6 inline-flex rounded-full border border-emerald-100 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
              ✦ Made for your campus community
            </div>

            <h1 className="text-5xl font-bold leading-tight tracking-tight md:text-6xl">
              Lost something?
              <br />
              <span className="text-emerald-600">
                Let's find it.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-600">
              Lost something on campus or found something that belongs
              to someone else? We make reconnecting with your belongings
              simple, safe and stress-free.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <button className="flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white transition hover:bg-emerald-700">
                Explore Items
                <ArrowRight size={18} />
              </button>

              <button className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 hover:bg-slate-100">
                Report an Item
              </button>
            </div>

            <div className="mt-10 flex flex-wrap gap-6 text-sm text-slate-500">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-emerald-600" />
                Campus community
              </div>

              <div className="flex items-center gap-2">
                <Heart size={18} className="text-emerald-600" />
                Built on trust
              </div>
            </div>
          </div>

          {/* HERO CARD */}
          <div className="relative">
            <div className="rounded-3xl bg-emerald-100 p-8 md:p-12">
              <div className="rounded-2xl bg-white p-8 shadow-xl">
                <div className="mb-6 flex items-center justify-between">
                  <h2 className="text-xl font-bold">Find your item</h2>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm text-emerald-700">
                    CampusFind
                  </span>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-4">
                  <Search className="text-slate-400" size={20} />

                  <span className="text-slate-400">
                    Search keys, wallets, books...
                  </span>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-slate-50 p-5">
                    <div className="text-3xl">🔍</div>
                    <h3 className="mt-3 font-semibold">Lost something?</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Search for your missing belongings.
                    </p>
                  </div>

                  <div className="rounded-xl bg-emerald-50 p-5">
                    <div className="text-3xl">🤝</div>
                    <h3 className="mt-3 font-semibold">Found something?</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Help return it to its owner.
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-2 text-sm text-slate-500">
                  <MapPin size={16} className="text-emerald-600" />
                  Designed for your campus
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-7xl px-6 pb-20">
        <div className="mb-10">
          <p className="font-semibold text-emerald-600">SIMPLE. SAFE. CONNECTED.</p>
          <h2 className="mt-3 text-3xl font-bold">
            Making lost things found again.
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              title: 'Find lost belongings',
              description: 'Browse reported found items and search for what you lost.',
              icon: '🔎',
            },
            {
              title: 'Report found items',
              description: 'Help your campus community by reporting items you discover.',
              icon: '📦',
            },
            {
              title: 'Secure claim process',
              description: 'Submit a claim and verify ownership before collecting an item.',
              icon: '🔐',
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="text-3xl">{feature.icon}</div>

              <h3 className="mt-4 text-xl font-semibold">
                {feature.title}
              </h3>

              <p className="mt-3 leading-7 text-slate-600">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
        © 2026 CampusFind · Helping campus belongings find their way home.
      </footer>

    </div>
  )
}

export default App
