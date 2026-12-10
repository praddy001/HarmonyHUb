import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Flame,
  NotebookPen,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { StudentDashboardData } from '../../types';

export const StudentDashboardPage: React.FC = () => {
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get('/dashboard/student')
      .then((res) => setData(res.data))
      .catch((err) => setError(extractErrorMessage(err, 'Unable to load your dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-3xl bg-forest-100/60" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-2xl bg-forest-100/50" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {error || 'Dashboard unavailable.'}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome & Overall Progress */}
      <section className="rounded-3xl bg-gradient-to-br from-forest-800 via-forest-800 to-tealcalm-700 p-7 text-white shadow-soft">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-tealcalm-100">
              <Sparkles className="h-3.5 w-3.5" />
              Personal Learning Space
            </span>
            <h1 className="mt-3 font-serif text-3xl font-semibold">
              Welcome back, {data.user.full_name}
            </h1>
            <p className="mt-1.5 text-sm text-forest-100">
              {data.user.email} • Continue your journey across self, relationships, nature, and engineering ethics.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-2xl bg-white/10 px-4 py-3 text-center backdrop-blur-sm">
              <p className="text-2xl font-bold">{data.overall_progress}%</p>
              <p className="text-[11px] text-forest-100">Overall Progress</p>
            </div>
            <div className="rounded-2xl bg-white/10 px-4 py-3 text-center backdrop-blur-sm">
              <p className="flex items-center justify-center gap-1 text-2xl font-bold">
                <Flame className="h-5 w-5 text-amber-300" />
                {data.learning_streak}
              </p>
              <p className="text-[11px] text-forest-100">Day Streak</p>
            </div>
            <div className="rounded-2xl bg-white/10 px-4 py-3 text-center backdrop-blur-sm">
              <p className="text-2xl font-bold">
                {data.badges.filter((b) => b.earned).length}/{data.badges.length}
              </p>
              <p className="text-[11px] text-forest-100">Badges Earned</p>
            </div>
          </div>
        </div>

        {/* Recommended Next Activity */}
        <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-white/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-tealcalm-200">Recommended Next</p>
            <p className="mt-0.5 text-base font-semibold">{data.recommended_next.title}</p>
            <p className="text-xs text-forest-100">{data.recommended_next.description}</p>
          </div>
          <Link
            to={data.recommended_next.target_path}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-forest-900 transition hover:bg-forest-50"
          >
            <span>Continue</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Four Module Cards */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-forest-900">Your Four UHV Modules</h2>
          <Link to="/app/modules" className="text-sm font-semibold text-tealcalm-600 hover:underline">
            View all →
          </Link>
        </div>

        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {data.modules.map((mod) => (
            <Link
              key={mod.id}
              to={`/app/modules/${mod.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-forest-100 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-tealcalm-300 hover:shadow-soft"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-forest-50 px-2.5 py-1 text-xs font-semibold text-forest-700">
                    {mod.unit}
                  </span>
                  {mod.completed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-tealcalm-600">
                      <CheckCircle2 className="h-4 w-4" />
                      Done
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-forest-500">{mod.progress ?? 0}%</span>
                  )}
                </div>
                <h3 className="mt-3 text-base font-bold text-forest-900 group-hover:text-tealcalm-700">
                  {mod.title}
                </h3>
                <p className="mt-2 line-clamp-2 text-xs text-forest-600">{mod.description}</p>
              </div>

              <div className="mt-5">
                <div className="h-2 w-full overflow-hidden rounded-full bg-forest-100">
                  <div
                    className="h-full rounded-full bg-tealcalm-500 transition-all"
                    style={{ width: `${Math.min(100, mod.progress ?? 0)}%` }}
                  />
                </div>
                <p className="mt-2 text-[11px] font-medium text-forest-500">
                  {mod.topic_count ?? 0} topics • {mod.quiz_count ?? 0} quiz
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Quick Shortcuts + Recent Progress */}
      <section className="grid gap-6 lg:grid-cols-3">
        {/* Quick Shortcuts */}
        <div className="space-y-3 rounded-2xl border border-forest-100 bg-white p-6 shadow-card">
          <h2 className="text-base font-bold text-forest-900">Reflection &amp; Practice Shortcuts</h2>
          <Link
            to="/app/personality"
            className="flex items-center justify-between rounded-xl border border-forest-100 bg-forest-50/60 p-3.5 transition hover:border-tealcalm-300"
          >
            <div className="flex items-center gap-3">
              <Compass className="h-5 w-5 text-tealcalm-600" />
              <div>
                <p className="text-sm font-semibold text-forest-900">Harmony Growth Profile</p>
                <p className="text-xs text-forest-500">
                  {data.assessments_completed}/4 course profiles completed
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-forest-500" />
          </Link>

          <Link
            to="/app/scenarios"
            className="flex items-center justify-between rounded-xl border border-forest-100 bg-warmwhite p-3.5 transition hover:border-tealcalm-300"
          >
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-forest-700" />
              <div>
                <p className="text-sm font-semibold text-forest-900">IT Ethical Simulator</p>
                <p className="text-xs text-forest-500">
                  {data.scenarios.completed}/{data.scenarios.total} scenarios completed
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-forest-500" />
          </Link>

          <Link
            to="/app/reflections"
            className="flex items-center justify-between rounded-xl border border-forest-100 bg-warmwhite p-3.5 transition hover:border-tealcalm-300"
          >
            <div className="flex items-center gap-3">
              <NotebookPen className="h-5 w-5 text-tealcalm-600" />
              <div>
                <p className="text-sm font-semibold text-forest-900">Private Reflection Journal</p>
                <p className="text-xs text-forest-500">{data.reflection_count} private entries saved</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-forest-500" />
          </Link>
        </div>

        {/* Recent Topics & Quiz Results */}
        <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-card lg:col-span-2">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-forest-900">
                <BookOpen className="h-4 w-4 text-tealcalm-600" />
                <span>Recently Completed Topics</span>
              </h3>
              {data.recent_topics.length === 0 ? (
                <p className="mt-3 text-sm text-forest-500">
                  No completed topics yet. Open Module 1 to begin learning!
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {data.recent_topics.map((item) => (
                    <li key={item.topic_id} className="rounded-xl bg-warmwhite px-3.5 py-2.5">
                      <Link
                        to={`/app/modules/${item.module_id}`}
                        className="text-sm font-semibold text-forest-800 hover:text-tealcalm-700"
                      >
                        {item.topic_title}
                      </Link>
                      <p className="text-xs text-forest-500">{item.module_title}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-base font-bold text-forest-900">Recent Knowledge Quiz Results</h3>
              {data.quiz_results.length === 0 ? (
                <p className="mt-3 text-sm text-forest-500">
                  Complete a module's knowledge quiz to view your score history here.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {data.quiz_results.slice(0, 4).map((q) => (
                    <li
                      key={q.id}
                      className="flex items-center justify-between rounded-xl bg-warmwhite px-3.5 py-2.5"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate text-sm font-semibold text-forest-800">{q.quiz_title}</p>
                        <p className="text-xs text-forest-500">
                          {q.score}/{q.total_questions} correct
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-forest-100 px-2.5 py-1 text-xs font-bold text-forest-800">
                        {q.percentage}%
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Earned Badges */}
      <section className="rounded-2xl border border-forest-100 bg-white p-6 shadow-card">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-tealcalm-600" />
          <h2 className="text-base font-bold text-forest-900">Completion Badges</h2>
        </div>
        <p className="mt-1 text-xs text-forest-500">
          Badges celebrate verified module and scenario completions—never personality or moral ratings.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {data.badges.map((badge) => (
            <div
              key={badge.key}
              className={`rounded-xl border p-4 transition ${
                badge.earned
                  ? 'border-tealcalm-300 bg-tealcalm-50/60'
                  : 'border-forest-100 bg-warmwhite opacity-65'
              }`}
            >
              <div className="flex items-center justify-between">
                <Award className={`h-5 w-5 ${badge.earned ? 'text-tealcalm-600' : 'text-forest-400'}`} />
                <span className="text-[11px] font-semibold uppercase text-forest-600">
                  {badge.earned ? 'Earned' : 'Locked'}
                </span>
              </div>
              <p className="mt-2.5 text-sm font-bold text-forest-900">{badge.name}</p>
              <p className="mt-1 text-xs leading-relaxed text-forest-600">{badge.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
