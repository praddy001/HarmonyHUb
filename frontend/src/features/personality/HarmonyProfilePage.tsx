import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass, Printer, ShieldAlert } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, extractErrorMessage } from '../../services/api';
import { OverallHarmonyProfile } from '../../types';

export const HarmonyProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<OverallHarmonyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get('/personality/my-profile')
      .then((res) => setProfile(res.data))
      .catch((err) => setError(extractErrorMessage(err, 'Unable to load Harmony Profile.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-80 animate-pulse rounded-3xl bg-forest-100/50" />;
  }

  if (error || !profile) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {error || 'Profile unavailable.'}
      </div>
    );
  }

  const barData = Object.entries(profile.combined_dimensions).map(([name, score]) => ({
    name: name.length > 22 ? `${name.slice(0, 20)}…` : name,
    fullName: name,
    score,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-tealcalm-600">
            Combined Self-Reflection Insights
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-forest-900">
            HarmonyHub Personal Growth Profile
          </h1>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-2 rounded-xl border border-forest-200 bg-white px-4 py-2 text-xs font-semibold text-forest-700 hover:bg-forest-50"
        >
          <Printer className="h-4 w-4" />
          Print / Save PDF Report
        </button>
      </div>

      {/* Overview Card */}
      <div className="rounded-3xl border border-forest-100 bg-white p-7 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-tealcalm-700">
            <Compass className="h-5 w-5" />
            <span>
              {profile.completed_modules} of {profile.total_modules} Course Assessments Completed
            </span>
          </div>
          {profile.is_complete && (
            <span className="inline-flex items-center gap-1 rounded-full bg-tealcalm-50 px-3 py-1 text-xs font-semibold text-tealcalm-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Full 4-Pillar Profile Unlocked
            </span>
          )}
        </div>
        <p className="mt-4 text-base leading-relaxed text-forest-800">{profile.overall_summary}</p>

        {barData.length > 0 && (
          <div className="mt-6 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} layout="vertical" margin={{ left: 30, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e6efe9" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={170} tick={{ fontSize: 11, fill: '#1f4e3c' }} />
                <Tooltip />
                <Bar dataKey="score" fill="#2e8f8a" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Four Pillar Breakdown */}
      <div className="grid gap-4 md:grid-cols-2">
        {profile.module_profiles.map((mp) => (
          <div key={mp.module_id} className="rounded-2xl border border-forest-100 bg-white p-6 shadow-card">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-forest-50 px-2.5 py-1 text-xs font-semibold text-forest-700">
                {mp.unit}
              </span>
              <span
                className={`text-xs font-semibold ${
                  mp.completed ? 'text-tealcalm-600' : 'text-forest-400'
                }`}
              >
                {mp.completed ? 'Completed' : 'Pending Assessment'}
              </span>
            </div>
            <h2 className="mt-3 text-lg font-bold text-forest-900">{mp.module_title}</h2>
            {mp.result ? (
              <p className="mt-2 text-xs leading-relaxed text-forest-600">
                {mp.result.personalized_summary}
              </p>
            ) : (
              <p className="mt-2 text-xs text-forest-500">
                Complete this module's scenario assessment to include its insights in your overall profile.
              </p>
            )}
            <Link
              to={`/app/assessments/${mp.module_id}`}
              className="no-print mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-tealcalm-600 hover:text-tealcalm-700"
            >
              <span>{mp.completed ? 'Inspect Full Profile or Retake' : 'Take Assessment'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>

      {/* Top Strengths & Reflection Suggestions */}
      {(profile.top_strengths.length > 0 || profile.growth_areas.length > 0) && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-card">
            <h3 className="text-base font-bold text-forest-900">Key Strengths Observed</h3>
            <ul className="mt-3 space-y-2.5">
              {profile.top_strengths.map((s, idx) => (
                <li key={idx} className="rounded-xl bg-forest-50/70 p-3 text-xs">
                  <span className="font-bold text-forest-900">
                    {s.dimension} ({s.score}/100):
                  </span>{' '}
                  <span className="text-forest-700">{s.insight}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-card">
            <h3 className="text-base font-bold text-forest-900">Constructive Reflection Areas</h3>
            <ul className="mt-3 space-y-2.5">
              {profile.growth_areas.map((g, idx) => (
                <li key={idx} className="rounded-xl bg-sand/70 p-3 text-xs">
                  <span className="font-bold text-forest-900">{g.dimension}:</span>{' '}
                  <span className="text-forest-700">{g.suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Safeguard Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-forest-200 bg-forest-50/60 p-4 text-xs text-forest-700">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
        <p>{profile.safeguard_notice}</p>
      </div>
    </div>
  );
};
