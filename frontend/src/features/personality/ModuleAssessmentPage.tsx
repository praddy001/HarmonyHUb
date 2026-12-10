import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Compass,
  Info,
  Printer,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, extractErrorMessage } from '../../services/api';
import {
  AssessmentDimension,
  ModuleItem,
  PersonalityAssessmentItem,
  PersonalityResultItem,
} from '../../types';

export const ModuleAssessmentPage: React.FC = () => {
  const { moduleId } = useParams();
  const [moduleInfo, setModuleInfo] = useState<ModuleItem | null>(null);
  const [assessment, setAssessment] = useState<PersonalityAssessmentItem | null>(null);
  const [dimensions, setDimensions] = useState<AssessmentDimension[]>([]);
  const [result, setResult] = useState<PersonalityResultItem | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [showMethodology, setShowMethodology] = useState(false);
  const [reflectionNote, setReflectionNote] = useState('');
  const [reflectionSaved, setReflectionSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!moduleId) return;
    api
      .get(`/assessments/${moduleId}`)
      .then((res) => {
        setModuleInfo(res.data.module);
        setAssessment(res.data.assessment);
        setDimensions(res.data.dimensions || []);
        if (res.data.latest_result) {
          setResult(res.data.latest_result);
          setReflectionNote(res.data.latest_result.reflection_note || '');
        }
      })
      .catch((err) => setError(extractErrorMessage(err, 'Could not load course assessment.')))
      .finally(() => setLoading(false));
  }, [moduleId]);

  const handleSubmit = async () => {
    if (!assessment) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post(`/assessments/${assessment.id}/submit`, { answers });
      setResult(res.data.result);
      setReflectionNote(res.data.result.reflection_note || '');
      setReflectionSaved(false);
    } catch (err) {
      setError(extractErrorMessage(err, 'Please complete all scenario questions before submitting.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetake = async () => {
    if (!assessment) return;
    const res = await api.post(`/personality/${assessment.id}/retake`);
    setAssessment(res.data.assessment);
    setResult(null);
    setAnswers({});
    setCurrentIdx(0);
    setError(null);
  };

  const handleSaveReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result || !reflectionNote.trim()) return;
    try {
      const res = await api.post(`/assessments/results/${result.id}/reflection`, {
        reflection_note: reflectionNote.trim(),
      });
      setResult(res.data.result);
      setReflectionSaved(true);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not save reflection.'));
    }
  };

  if (loading) {
    return <div className="h-80 animate-pulse rounded-3xl bg-forest-100/50" />;
  }

  if (!assessment || !moduleInfo) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {error || 'Assessment not available.'}
      </div>
    );
  }

  const questions = assessment.questions || [];
  const activeQ = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;

  const chartData = result
    ? Object.entries(result.dimension_scores).map(([name, score]) => ({
        dimension: name.length > 20 ? `${name.slice(0, 18)}…` : name,
        fullName: name,
        score,
      }))
    : [];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/app/modules/${moduleInfo.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-600 hover:text-forest-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {moduleInfo.title}
        </Link>
        <button
          type="button"
          onClick={() => setShowMethodology((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-forest-200 bg-white px-3 py-1.5 text-xs font-semibold text-forest-700 hover:bg-forest-50"
        >
          <Info className="h-3.5 w-3.5 text-tealcalm-600" />
          <span>{showMethodology ? 'Hide Scoring Methodology' : 'How Scoring Works'}</span>
        </button>
      </div>

      {showMethodology && (
        <div className="rounded-2xl border border-tealcalm-200 bg-tealcalm-50/60 p-5 text-xs leading-relaxed text-forest-800">
          <p className="font-bold text-forest-900">Transparent Educational Scoring Methodology (v{assessment.version})</p>
          <p className="mt-1">
            Each scenario option carries predefined weights mapped to this module's reflection dimensions. Your dimension score (0–100) equals the sum of your chosen weights divided by the maximum achievable weight for that dimension across these scenarios. These results reflect scenario response patterns only—they are never combined with quiz grades, never used for ranking, and never diagnose psychological traits.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {dimensions.map((d) => (
              <div key={d.id} className="rounded-xl bg-white p-2.5 border border-tealcalm-100">
                <p className="font-semibold text-forest-900">{d.name}</p>
                <p className="text-forest-600">{d.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result ? (
        <div className="space-y-6">
          {/* Profile Summary Card */}
          <div className="rounded-3xl border border-forest-100 bg-white p-7 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-forest-100 pb-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-tealcalm-50 px-3 py-1 text-xs font-semibold text-tealcalm-700">
                  <Compass className="h-3.5 w-3.5" />
                  Your Harmony Profile — {moduleInfo.unit}
                </span>
                <h1 className="mt-2 font-serif text-3xl font-semibold text-forest-900">
                  {assessment.title}
                </h1>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-forest-700">
                  {result.personalized_summary}
                </p>
              </div>
              <div className="no-print flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-forest-200 px-3.5 py-2 text-xs font-semibold text-forest-700 hover:bg-forest-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Report
                </button>
                <button
                  type="button"
                  onClick={handleRetake}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retake Assessment
                </button>
              </div>
            </div>

            {/* Dimension Charts */}
            <div className="mt-6 grid gap-6 lg:grid-cols-2 items-center">
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={chartData}>
                    <PolarGrid stroke="#dcebe3" />
                    <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: '#1f4e3c' }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar
                      name="Orientation"
                      dataKey="score"
                      stroke="#2e8f8a"
                      fill="#49aba5"
                      fillOpacity={0.38}
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-3">
                {Object.entries(result.dimension_scores).map(([dim, score]) => (
                  <div key={dim}>
                    <div className="flex justify-between text-xs font-semibold text-forest-800">
                      <span>{dim}</span>
                      <span>{score}/100</span>
                    </div>
                    <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-forest-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-forest-600 to-tealcalm-500"
                        style={{ width: `${Math.min(100, score)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Strengths & Areas for Further Reflection */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-card">
              <h2 className="text-base font-bold text-forest-900">Observed Strengths &amp; Orientations</h2>
              <div className="mt-4 space-y-3">
                {result.strengths.map((s) => (
                  <div key={s.dimension} className="rounded-xl bg-forest-50/70 p-3.5">
                    <div className="flex items-center justify-between text-xs font-bold text-forest-900">
                      <span>{s.dimension}</span>
                      <span className="text-tealcalm-700">{s.score}/100</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-forest-700">{s.insight}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-card">
              <h2 className="text-base font-bold text-forest-900">Areas for Further Reflection</h2>
              <div className="mt-4 space-y-3">
                {result.growth_areas.map((g) => (
                  <div key={g.dimension} className="rounded-xl bg-sand/70 p-3.5">
                    <p className="text-xs font-bold text-forest-900">{g.dimension}</p>
                    <p className="mt-1 text-xs leading-relaxed text-forest-700">{g.suggestion}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Personalized Learning Suggestions */}
          <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-card">
            <h2 className="flex items-center gap-2 text-base font-bold text-forest-900">
              <Sparkles className="h-4 w-4 text-tealcalm-600" />
              <span>Personalized Learning Suggestions</span>
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {result.recommended_actions.map((rec, idx) => (
                <div key={idx} className="rounded-xl border border-forest-100 bg-warmwhite p-4">
                  <p className="text-xs font-bold text-forest-900">{rec.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-forest-600">{rec.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Reflection Summary Submission */}
          <form
            onSubmit={handleSaveReflection}
            className="no-print rounded-2xl border border-tealcalm-200 bg-tealcalm-50/40 p-6"
          >
            <h2 className="text-base font-bold text-forest-900">
              What did you discover about your approach to human values through this assessment?
            </h2>
            <textarea
              rows={3}
              value={reflectionNote}
              onChange={(e) => setReflectionNote(e.target.value)}
              placeholder="Write a brief private reflection on what stood out to you..."
              className="mt-3 w-full rounded-xl border border-forest-200 bg-white p-3.5 text-sm focus:border-tealcalm-500 focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                className="rounded-xl bg-tealcalm-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-tealcalm-700"
              >
                Save Private Reflection
              </button>
              {reflectionSaved && (
                <span className="text-xs font-semibold text-tealcalm-700">
                  Saved privately to your assessment record.
                </span>
              )}
            </div>
          </form>

          <div className="no-print flex justify-end">
            <Link
              to="/app/personality"
              className="rounded-xl bg-forest-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-800"
            >
              View Overall HarmonyHub Growth Profile →
            </Link>
          </div>
        </div>
      ) : (
        /* Assessment Wizard */
        <div className="rounded-3xl border border-forest-100 bg-white p-6 sm:p-8 shadow-card">
          <div className="border-b border-forest-100 pb-5">
            <span className="rounded-full bg-tealcalm-50 px-3 py-1 text-xs font-semibold text-tealcalm-700">
              End-of-Course Characteristics Assessment
            </span>
            <h1 className="mt-2 font-serif text-2xl font-semibold text-forest-900">{assessment.title}</h1>
            <p className="mt-1 text-sm text-forest-600">{assessment.description}</p>
            <div className="mt-4 flex items-center justify-between text-xs font-medium text-forest-500">
              <span>
                Scenario {currentIdx + 1} of {questions.length}
              </span>
              <span>
                {answeredCount}/{questions.length} answered
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-forest-100">
              <div
                className="h-full rounded-full bg-tealcalm-500 transition-all"
                style={{ width: `${questions.length ? ((currentIdx + 1) / questions.length) * 100 : 0}%` }}
              />
            </div>
          </div>

          {activeQ && (
            <div className="mt-6 space-y-5">
              <div className="rounded-2xl bg-forest-50/70 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-forest-500">Situation</p>
                <p className="mt-1.5 text-base leading-relaxed text-forest-900">{activeQ.scenario}</p>
                <p className="mt-4 text-sm font-bold text-forest-900">{activeQ.question}</p>
              </div>

              <div className="space-y-2.5">
                {activeQ.options.map((opt) => {
                  const chosen = answers[activeQ.id] === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm transition ${
                        chosen
                          ? 'border-tealcalm-500 bg-tealcalm-50/50 font-medium text-forest-900 shadow-sm'
                          : 'border-forest-100 bg-warmwhite text-forest-700 hover:bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`pq_${activeQ.id}`}
                        checked={chosen}
                        onChange={() => setAnswers({ ...answers, [activeQ.id]: opt.id })}
                        className="mt-1 accent-tealcalm-600"
                      />
                      <span>{opt.option_text}</span>
                    </label>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="rounded-xl border border-forest-200 px-4 py-2.5 text-xs font-semibold text-forest-700 disabled:opacity-40"
                >
                  Previous Scenario
                </button>

                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                    className="rounded-xl bg-forest-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-forest-800"
                  >
                    Next Scenario
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting || answeredCount < questions.length}
                    onClick={handleSubmit}
                    className="rounded-xl bg-tealcalm-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-tealcalm-700 disabled:opacity-50"
                  >
                    {submitting ? 'Generating Profile...' : 'Generate My Harmony Profile'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
