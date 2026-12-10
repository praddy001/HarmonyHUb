import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Cpu, HeartHandshake, Leaf, ShieldCheck } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-tealcalm-600">About HarmonyHub</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-forest-900">
          Connecting Universal Human Values with Modern Engineering
        </h1>
        <p className="mt-4 text-base leading-relaxed text-forest-600">
          HarmonyHub is an academic Universal Human Values (UHV) and Professional Ethics platform built to help engineering students examine their personal aspirations, build healthier relationships, understand ecological interdependence, and make responsible technical decisions.
        </p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-card">
          <Compass className="h-6 w-6 text-forest-700" />
          <h2 className="mt-3 text-lg font-bold text-forest-900">Why UHV Matters</h2>
          <p className="mt-2 text-sm leading-relaxed text-forest-600">
            Technical skill alone cannot tell us why we build something or how it impacts people and ecosystems. Universal Human Values invites students to verify proposals through their own natural acceptance rather than memorizing rigid rules.
          </p>
        </div>

        <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-card">
          <Cpu className="h-6 w-6 text-tealcalm-600" />
          <h2 className="mt-3 text-lg font-bold text-forest-900">Engineering &amp; Professional Ethics</h2>
          <p className="mt-2 text-sm leading-relaxed text-forest-600">
            Software engineers shape privacy, AI fairness, cybersecurity, and sustainability at scale. HarmonyHub bridges UHV foundations directly to real-world IT dilemmas such as vulnerability disclosure, data minimization, and algorithmic bias.
          </p>
        </div>

        <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-card">
          <HeartHandshake className="h-6 w-6 text-forest-700" />
          <h2 className="mt-3 text-lg font-bold text-forest-900">Educational Development, Not Judgment</h2>
          <p className="mt-2 text-sm leading-relaxed text-forest-600">
            HarmonyHub never labels students as good or bad, never diagnoses psychological traits, and never merges reflection profiles with academic grades. Its goal is calm self-understanding.
          </p>
        </div>

        <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-card">
          <Leaf className="h-6 w-6 text-tealcalm-600" />
          <h2 className="mt-3 text-lg font-bold text-forest-900">Four Integrated Levels of Harmony</h2>
          <p className="mt-2 text-sm leading-relaxed text-forest-600">
            Harmony within the Individual, Harmony in Family &amp; Society, Harmony in Nature &amp; Existence, and Ethical Human Conduct in the Workplace form one cohesive educational arc.
          </p>
        </div>
      </div>

      <div className="mt-10 rounded-3xl bg-forest-900 p-8 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-tealcalm-300 text-xs font-semibold uppercase">
            <ShieldCheck className="h-4 w-4" />
            <span>Private &amp; Student-Centered</span>
          </div>
          <h3 className="mt-2 text-xl font-bold">Ready to begin your self-reflection journey?</h3>
        </div>
        <Link
          to="/register"
          className="shrink-0 rounded-2xl bg-tealcalm-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-tealcalm-400"
        >
          Create Student Account
        </Link>
      </div>
    </div>
  );
};
