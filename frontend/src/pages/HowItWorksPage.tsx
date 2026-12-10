import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

const STAGES = [
  {
    phase: '1. Understand',
    detail: 'Read concise, structured topics across all four UHV units—from Self vs. Body to AI Ethics and Co-existence.',
  },
  {
    phase: '2. Reflect',
    detail: 'Complete interactive topic activities and record private thoughts in your personal Reflection Journal.',
  },
  {
    phase: '3. Apply',
    detail: 'Verify conceptual clarity with knowledge quizzes featuring instant explanations and attempt history.',
  },
  {
    phase: '4. Analyze',
    detail: 'Complete each course-end scenario assessment to view transparent dimension scores, strengths, and growth suggestions.',
  },
  {
    phase: '5. Practice',
    detail: 'Work through 8-step IT Ethical Scenario simulations—mapping stakeholders, human values, alternatives, and consequences.',
  },
  {
    phase: '6. Continue',
    detail: 'Explore your combined 4-module HarmonyHub Personal Growth Profile and converse with the Gemini Reflection Assistant.',
  },
];

export const HowItWorksPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-tealcalm-600">Learning Architecture</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-forest-900">
          Understand → Reflect → Apply → Analyze → Practice → Continue
        </h1>
        <p className="mt-4 text-base leading-relaxed text-forest-600">
          Every part of HarmonyHub follows a clear six-stage loop designed to turn human values into lived engineering wisdom.
        </p>
      </div>

      <div className="mt-10 space-y-4">
        {STAGES.map((stage) => (
          <div
            key={stage.phase}
            className="flex items-start gap-4 rounded-2xl border border-forest-100 bg-white p-6 shadow-card"
          >
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-tealcalm-600" />
            <div>
              <h2 className="text-lg font-bold text-forest-900">{stage.phase}</h2>
              <p className="mt-1 text-sm leading-relaxed text-forest-600">{stage.detail}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-2xl border border-tealcalm-200 bg-tealcalm-50/60 p-6">
        <h3 className="text-base font-bold text-forest-900">Our Ethical Assessment Safeguards</h3>
        <p className="mt-2 text-sm leading-relaxed text-forest-700">
          Knowledge quiz scores and characteristics assessment insights are always kept completely separate. Characteristics profiles describe patterns in your scenario choices using reflective phrasing ("your responses suggest...") and are strictly private to you.
        </p>
      </div>

      <div className="mt-8 flex justify-end">
        <Link
          to="/register"
          className="inline-flex items-center gap-2 rounded-2xl bg-forest-700 px-6 py-3 text-sm font-semibold text-white hover:bg-forest-800"
        >
          <span>Start Your Journey</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
};
