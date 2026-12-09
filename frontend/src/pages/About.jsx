import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Leaf, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';

export default function About() {
  const { settings } = useStore();

  return (
    <main>
      <section className="bg-emerald-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200">Our story</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-tight sm:text-5xl">
            Little things, made with a lot of care.
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-emerald-100 sm:text-base">
            {settings?.storeName || 'Kids Durbar'} brings together thoughtful everyday clothing, playful discoveries,
            and useful essentials for growing children and the families who care for them.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:items-center">
        <div className="space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-800">Comfort for growing days</p>
          <h2 className="font-display text-3xl font-bold text-slate-900">A little more thoughtful, every day.</h2>
          <p className="text-sm leading-7 text-slate-600">
            Childhood is full of firsts: first steps, favorite stories, and clothes that need to keep up with all of it.
            We curate comfortable pieces and joyful finds with practical details and welcoming designs.
          </p>
          <p className="text-sm leading-7 text-slate-600">
            From choosing a size to following a delivery, our team wants shopping to feel simple and personal. We keep
            listening to parents and learning how to make each visit to {settings?.storeName || 'Kids Durbar'} better.
          </p>
          <Link to="/shop" className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800">
            Explore the collection <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          {[
            { icon: Heart, title: 'Family first', text: 'Friendly service and helpful support at every step.' },
            { icon: Leaf, title: 'Thoughtful picks', text: 'Useful, comfortable pieces chosen for everyday life.' },
            { icon: ShieldCheck, title: 'A dependable shop', text: 'Clear order updates and a team ready to help.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-4 rounded-xl border border-slate-200 bg-white p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-900">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-semibold text-slate-900">{title}</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
