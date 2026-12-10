import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { ScenarioAttemptItem, ScenarioItem } from '../../types';

export const ScenariosPage: React.FC = () => {
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attempts, setAttempts] = useState<ScenarioAttemptItem[]>([]);
  const [problemId, setProblemId] = useState('');
  const [selectedStakeholders, setSelectedStakeholders] = useState<string[]>([]);
  const [selectedValues, setSelectedValues] = useState<string[]>([]);
  const [chosenAction, setChosenAction] = useState('');
  const [consequenceAnalysis, setConsequenceAnalysis] = useState('');
  const [reflection, setReflection] = useState('');
  const [guidanceShown, setGuidanceShown] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    try {
      const res = await api.get('/scenarios');
      const items: ScenarioItem[] = res.data.scenarios || [];
      setScenarios(items);
      if (items.length > 0) {
        setSelectedId((prev) => prev || items[0].id);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load scenarios.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (!selectedId) return;
    setGuidanceShown(null);
    setProblemId('');
    setSelectedStakeholders([]);
    setSelectedValues([]);
    setChosenAction('');
    setConsequenceAnalysis('');
    setReflection('');
    api
      .get(`/scenarios/${selectedId}`)
      .then((res) => setAttempts(res.data.attempts || []))
      .catch(() => setAttempts([]));
  }, [selectedId]);

  const activeScenario = scenarios.find((s) => s.id === selectedId) || null;

  const toggleSelection = (list: string[], setter: (v: string[]) => void, item: string) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeScenario) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post(`/scenarios/${activeScenario.id}/submit`, {
        problem_identification: problemId,
        stakeholders_identified: selectedStakeholders,
        values_identified: selectedValues,
        chosen_action: chosenAction,
        consequence_analysis: consequenceAnalysis,
        reflection,
      });
      setGuidanceShown(res.data.educational_guidance);
      setAttempts((prev) => [res.data.attempt, ...prev]);
      await loadList();
    } catch (err) {
      setError(extractErrorMessage(err, 'Please complete all required decision steps.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="h-72 animate-pulse rounded-3xl bg-forest-100/50" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-tealcalm-600">Applied Ethics Lab</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-forest-900">
          IT Ethical Scenario Simulator
        </h1>
        <p className="mt-1 text-sm text-forest-600">
          Practice structured ethical decision-making across realistic software engineering and AI dilemmas.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Scenario Picker */}
        <aside className="space-y-2 lg:col-span-4">
          {scenarios.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => setSelectedId(sc.id)}
              className={`flex w-full items-center justify-between gap-2 rounded-2xl border p-4 text-left text-sm transition ${
                activeScenario?.id === sc.id
                  ? 'border-forest-700 bg-forest-700 text-white shadow-sm'
                  : 'border-forest-100 bg-white text-forest-800 hover:bg-forest-50'
              }`}
            >
              <span className="font-semibold">{sc.title}</span>
              {sc.completed && (
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    activeScenario?.id === sc.id ? 'text-tealcalm-200' : 'text-tealcalm-600'
                  }`}
                />
              )}
            </button>
          ))}
        </aside>

        {/* 8-Step Simulator */}
        <div className="lg:col-span-8">
          {activeScenario && (
            <div className="rounded-3xl border border-forest-100 bg-white p-6 sm:p-8 shadow-card space-y-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-tealcalm-600">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Step 1: Read the Scenario</span>
                </div>
                <h2 className="mt-2 font-serif text-2xl font-semibold text-forest-900">
                  {activeScenario.title}
                </h2>
                <p className="mt-3 rounded-2xl bg-forest-50/70 p-4 text-sm leading-relaxed text-forest-800">
                  {activeScenario.situation}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-forest-700">
                    Step 2: Identify the Core Ethical Problem
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={problemId}
                    onChange={(e) => setProblemId(e.target.value)}
                    placeholder="What is the central conflict between technical pressure and human values?"
                    className="mt-1.5 w-full rounded-xl border border-forest-200 bg-warmwhite p-3 text-sm focus:border-tealcalm-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-forest-700">
                    Step 3: Identify Affected Stakeholders
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activeScenario.stakeholders.map((st) => {
                      const active = selectedStakeholders.includes(st);
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => toggleSelection(selectedStakeholders, setSelectedStakeholders, st)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                            active
                              ? 'border-tealcalm-500 bg-tealcalm-50 text-tealcalm-800'
                              : 'border-forest-100 bg-warmwhite text-forest-700'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-forest-700">
                    Step 4: Identify Relevant Human Values
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activeScenario.values.map((val) => {
                      const active = selectedValues.includes(val);
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => toggleSelection(selectedValues, setSelectedValues, val)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                            active
                              ? 'border-forest-600 bg-forest-700 text-white'
                              : 'border-forest-100 bg-warmwhite text-forest-700'
                          }`}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-forest-700">
                    Step 5 &amp; 6: Explore Alternative Actions &amp; Consequences
                  </label>
                  <div className="mt-2 space-y-2.5">
                    {activeScenario.possible_actions.map((act) => {
                      const chosen = chosenAction === act.label;
                      return (
                        <label
                          key={act.id}
                          className={`block cursor-pointer rounded-2xl border p-4 transition ${
                            chosen
                              ? 'border-tealcalm-500 bg-tealcalm-50/40'
                              : 'border-forest-100 bg-warmwhite hover:bg-white'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <input
                              type="radio"
                              name="chosen_action"
                              checked={chosen}
                              onChange={() => setChosenAction(act.label)}
                              className="mt-1 accent-tealcalm-600"
                            />
                            <div>
                              <p className="text-sm font-semibold text-forest-900">{act.label}</p>
                              <p className="mt-1 text-xs text-forest-600">
                                <strong>Likely Impact:</strong> {act.consequence_hint}
                              </p>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                  <textarea
                    rows={2}
                    value={consequenceAnalysis}
                    onChange={(e) => setConsequenceAnalysis(e.target.value)}
                    placeholder="Analyze short-term and long-term consequences for stakeholders..."
                    className="mt-3 w-full rounded-xl border border-forest-200 bg-warmwhite p-3 text-sm focus:border-tealcalm-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-forest-700">
                    Step 7: Submit Your Personal Reflection
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={reflection}
                    onChange={(e) => setReflection(e.target.value)}
                    placeholder="What makes this decision challenging in real engineering workplaces, and how would you communicate your reasoning?"
                    className="mt-1.5 w-full rounded-xl border border-forest-200 bg-warmwhite p-3 text-sm focus:border-tealcalm-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-forest-700 px-6 py-3 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-60"
                >
                  {submitting ? 'Submitting Analysis...' : 'Complete Simulation & View Guidance'}
                </button>
              </form>

              {(guidanceShown || attempts.length > 0) && (
                <div className="rounded-2xl border border-tealcalm-200 bg-tealcalm-50/70 p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-tealcalm-800">
                    Step 8: Educational Guidance
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-forest-800">
                    {guidanceShown || activeScenario.educational_guidance}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
