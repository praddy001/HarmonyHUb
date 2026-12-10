import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2 } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { ModuleItem } from '../../types';

export const ModulesListPage: React.FC = () => {
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get('/modules')
      .then((res) => setModules(res.data.modules || []))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load modules.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-3xl bg-forest-100/50" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-tealcalm-600">Curriculum</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-forest-900">
          Universal Human Values Modules
        </h1>
        <p className="mt-2 text-sm text-forest-600">
          Complete topics, interactive exercises, knowledge quizzes, and end-of-course characteristics assessments in each module.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {modules.map((mod) => {
          const pct = mod.user_progress?.progress ?? 0;
          const completed = mod.user_progress?.completed ?? false;
          return (
            <div
              key={mod.id}
              className="flex flex-col justify-between rounded-3xl border border-forest-100 bg-white p-7 shadow-card"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-700">
                    {mod.unit}
                  </span>
                  {completed ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-tealcalm-50 px-3 py-1 text-xs font-semibold text-tealcalm-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Completed
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-forest-600">{pct}% complete</span>
                  )}
                </div>

                <h2 className="mt-4 font-serif text-2xl font-semibold text-forest-900">{mod.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-forest-600">{mod.description}</p>
              </div>

              <div className="mt-6">
                <div className="h-2 w-full overflow-hidden rounded-full bg-forest-100">
                  <div
                    className="h-full rounded-full bg-tealcalm-500 transition-all"
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs text-forest-500">
                    <BookOpen className="h-4 w-4" />
                    {mod.topic_count ?? 0} Topics • {mod.quiz_count ?? 0} Quiz
                  </span>
                  <Link
                    to={`/app/modules/${mod.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
                  >
                    <span>{pct > 0 ? 'Continue Module' : 'Start Module'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
