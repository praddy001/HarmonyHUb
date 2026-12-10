import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Compass,
  HeartHandshake,
  Leaf,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { HeroHarmonyIllustration } from '../components/HarmonyIllustrations';
import { api } from '../services/api';
import { ModuleItem } from '../types';

const JOURNEY_STEPS = [
  { step: '01', label: 'Understand', desc: 'Explore core Universal Human Values proposals with clarity.' },
  { step: '02', label: 'Reflect', desc: 'Examine ideas against your own natural acceptance.' },
  { step: '03', label: 'Apply', desc: 'Connect values to teams, daily habits, and engineering work.' },
  { step: '04', label: 'Analyze', desc: 'Discover patterns in your personalized characteristics profile.' },
  { step: '05', label: 'Practice', desc: 'Navigate realistic IT ethical dilemmas step-by-step.' },
  { step: '06', label: 'Continue', desc: 'Grow steadily with private journaling and AI guidance.' },
];

const FALLBACK_MODULE_ICONS = [UserCheck, HeartHandshake, Leaf, ShieldCheck];

export const LandingPage: React.FC = () => {
  const [modules, setModules] = useState<ModuleItem[]>([]);

  useEffect(() => {
    api
      .get('/modules')
      .then((res) => setModules(res.data.modules || []))
      .catch(() => {
        // Public landing renders gracefully even before API connection
      });
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-forest-50/70 via-warmwhite to-warmwhite">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-forest-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-forest-700 shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-tealcalm-500" />
              Universal Human Values &amp; Professional Ethics
            </span>
            <h1 className="mt-5 font-serif text-4xl font-semibold tracking-tight text-forest-900 sm:text-5xl lg:text-[3.35rem] lg:leading-[1.12]">
              Understand Yourself. Build Better Relationships.{' '}
              <span className="text-tealcalm-600">Live in Harmony.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-forest-600 sm:text-lg">
              HarmonyHub is an interactive self-reflection and professional ethics platform for engineering students—combining four structured UHV courses, scenario-based characteristics profiles, ethical IT simulations, and guided AI reflection.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-2xl bg-forest-700 px-6 py-3.5 text-sm font-semibold text-white shadow-soft transition hover:bg-forest-800"
              >
                <span>Start Your Journey</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#modules"
                className="inline-flex items-center gap-2 rounded-2xl border border-forest-200 bg-white px-6 py-3.5 text-sm font-semibold text-forest-800 transition hover:bg-forest-50"
              >
                <BookOpen className="h-4 w-4 text-tealcalm-600" />
                <span>Explore Modules</span>
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mx-auto w-full max-w-lg"
          >
            <HeroHarmonyIllustration />
          </motion.div>
        </div>
      </section>

      {/* Four Learning Modules */}
      <section id="modules" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-tealcalm-600">Curriculum Pillars</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-forest-900 sm:text-4xl">
            Four Interactive UHV Learning Modules
          </h2>
          <p className="mt-3 text-forest-600">
            Progress from inner clarity to family harmony, ecological coexistence, and ethical engineering practice.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {(modules.length > 0
            ? modules
            : [
                {
                  id: '1',
                  unit: 'Unit 1',
                  title: 'Harmony in the Human Being — Self-Exploration',
                  description: 'Self vs. body, basic human aspirations, happiness, prosperity, and self-regulation.',
                  slug: 'harmony-in-human-being',
                  display_order: 1,
                  published: true,
                },
                {
                  id: '2',
                  unit: 'Unit 2',
                  title: 'Harmony in Family and Society',
                  description: 'Trust, respect, justice, responsibility, and constructive conflict resolution.',
                  slug: 'harmony-in-family-and-society',
                  display_order: 2,
                  published: true,
                },
                {
                  id: '3',
                  unit: 'Unit 3',
                  title: 'Harmony in Nature and Existence',
                  description: 'Four orders of nature, interconnectedness, coexistence, and sustainable engineering.',
                  slug: 'harmony-in-nature-and-existence',
                  display_order: 3,
                  published: true,
                },
                {
                  id: '4',
                  unit: 'Unit 4',
                  title: 'Professional Ethics and Application of Values',
                  description: 'Data privacy, cybersecurity ethics, AI fairness, IP integrity, and workplace dilemmas.',
                  slug: 'professional-ethics-and-values',
                  display_order: 4,
                  published: true,
                },
              ]
          ).map((mod, idx) => {
            const Icon = FALLBACK_MODULE_ICONS[idx % FALLBACK_MODULE_ICONS.length];
            return (
              <div
                key={mod.id}
                className="flex flex-col justify-between rounded-2xl border border-forest-100 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:border-tealcalm-200 hover:shadow-soft"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-700">
                      {mod.unit}
                    </span>
                    <div className="rounded-xl bg-tealcalm-50 p-2 text-tealcalm-600">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-forest-900 leading-snug">{mod.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-forest-600">{mod.description}</p>
                </div>
                <Link
                  to="/register"
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-tealcalm-600 hover:text-tealcalm-700"
                >
                  <span>Begin Module</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Harmony Journey Visualization */}
      <section className="bg-forest-900 text-warmwhite py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-tealcalm-300">
              How HarmonyHub Works
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
              A Guided Six-Stage Learning Journey
            </h2>
            <p className="mt-3 text-forest-200">
              Theory becomes meaningful when paired with reflection, realistic situations, and continuous practice.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {JOURNEY_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-forest-700 bg-forest-800/70 p-5"
              >
                <span className="text-xs font-bold tracking-widest text-tealcalm-300">{item.step}</span>
                <h3 className="mt-2 text-base font-bold text-white">{item.label}</h3>
                <p className="mt-2 text-xs leading-relaxed text-forest-200">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Personality Insights & AI Assistant Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-3xl border border-forest-100 bg-white p-8 shadow-card">
            <div className="inline-flex rounded-2xl bg-forest-50 p-3 text-forest-700">
              <Compass className="h-6 w-6" />
            </div>
            <h3 className="mt-5 font-serif text-2xl font-semibold text-forest-900">
              End-of-Course Personality &amp; Characteristics Insights
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-forest-600">
              At the end of every UHV module, respond to realistic everyday and technical scenarios. HarmonyHub computes a transparent, non-judgmental profile across dimensions like self-awareness, trust, sustainability orientation, and professional accountability—kept strictly separate from quiz marks.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-forest-700">
              <li>• Module-specific profiles plus an overall 4-pillar HarmonyHub Growth Profile</li>
              <li>• Visual dimension charts, strengths, and constructive reflection prompts</li>
              <li>• Printable personal report with full retake support</li>
            </ul>
          </div>

          <div className="rounded-3xl border border-tealcalm-100 bg-gradient-to-br from-tealcalm-50/70 to-white p-8 shadow-card">
            <div className="inline-flex rounded-2xl bg-tealcalm-100 p-3 text-tealcalm-700">
              <MessageSquareHeart className="h-6 w-6" />
            </div>
            <h3 className="mt-5 font-serif text-2xl font-semibold text-forest-900">
              AI-Powered Reflection Assistant
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-forest-600">
              Powered securely via Google Gemini through our backend, the Reflection Assistant helps you unpack UHV ideas, analyze ethical software dilemmas, and explore open-ended reflection questions—without moralizing or diagnosing.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-forest-700">
              <li>• Dedicated conversational reflection space with saved history</li>
              <li>• Paired with a private Reflection Journal and 8-step IT Ethical Simulator</li>
              <li>• Protected by two-step email OTP authentication</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
