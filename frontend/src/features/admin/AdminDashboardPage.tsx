import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ClipboardList,
  Compass,
  Eye,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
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

type AdminTab = 'analytics' | 'modules' | 'quizzes' | 'assessments' | 'scenarios' | 'students';

export const AdminDashboardPage: React.FC = () => {
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [analytics, setAnalytics] = useState<any>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [assessments, setAssessments] = useState<any[]>([]);
  const [dimensions, setDimensions] = useState<any[]>([]);
  const [scenarios, setScenarios] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [previewResult, setPreviewResult] = useState<Record<string, number> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Forms state
  const [topicModuleId, setTopicModuleId] = useState('');
  const [topicTitle, setTopicTitle] = useState('');
  const [topicContent, setTopicContent] = useState('');

  const [quizIdForQ, setQuizIdForQ] = useState('');
  const [qqText, setQqText] = useState('');
  const [qqOpts, setQqOpts] = useState(['', '', '', '']);
  const [qqCorrectIdx, setQqCorrectIdx] = useState(0);
  const [qqExplanation, setQqExplanation] = useState('');

  const [scTitle, setScTitle] = useState('');
  const [scSituation, setScSituation] = useState('');
  const [scGuidance, setScGuidance] = useState('');

  const [assessIdForQ, setAssessIdForQ] = useState('');
  const [aqScenario, setAqScenario] = useState('');
  const [aqQuestion, setAqQuestion] = useState('');
  const [aqOpt1, setAqOpt1] = useState('');
  const [aqOpt2, setAqOpt2] = useState('');
  const [aqDimName, setAqDimName] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [anRes, modRes, qzRes, asRes, scRes, stRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/modules'),
        api.get('/admin/quizzes'),
        api.get('/admin/assessments'),
        api.get('/admin/scenarios'),
        api.get('/admin/students'),
      ]);
      setAnalytics(anRes.data);
      const mods = modRes.data.modules || [];
      setModules(mods);
      if (mods[0]) setTopicModuleId((p) => p || mods[0].id);

      const qzs = qzRes.data.quizzes || [];
      setQuizzes(qzs);
      if (qzs[0]) setQuizIdForQ((p) => p || qzs[0].id);

      const ass = asRes.data.assessments || [];
      const dims = asRes.data.dimensions || [];
      setAssessments(ass);
      setDimensions(dims);
      if (ass[0]) setAssessIdForQ((p) => p || ass[0].id);
      if (dims[0]) setAqDimName((p) => p || dims[0].name);

      setScenarios(scRes.data.scenarios || []);
      setStudents(stRes.data.students || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin console.'));
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3500);
  };

  const handleToggleModulePublish = async (mod: any) => {
    await api.put(`/admin/modules/${mod.id}`, { published: !mod.published });
    showNotice(`Module "${mod.title}" updated.`);
    await loadAll();
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/admin/topics', {
        module_id: topicModuleId,
        title: topicTitle,
        content: topicContent,
      });
      setTopicTitle('');
      setTopicContent('');
      showNotice('Topic added successfully.');
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleToggleTopicPublish = async (topic: any) => {
    await api.put(`/admin/topics/${topic.id}`, { published: !topic.published });
    showNotice(`Topic "${topic.title}" updated.`);
    await loadAll();
  };

  const handleAddQuizQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanOpts = qqOpts.map((o) => o.trim()).filter(Boolean);
    if (cleanOpts.length < 2) {
      setError('Provide at least two options.');
      return;
    }
    try {
      await api.post(`/admin/quizzes/${quizIdForQ}/questions`, {
        question: qqText,
        options: cleanOpts,
        correct_answer: cleanOpts[qqCorrectIdx] || cleanOpts[0],
        explanation: qqExplanation,
      });
      setQqText('');
      setQqOpts(['', '', '', '']);
      setQqExplanation('');
      showNotice('Quiz question added.');
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleDeleteQuizQuestion = async (id: string) => {
    await api.delete(`/admin/quiz-questions/${id}`);
    showNotice('Quiz question deleted.');
    await loadAll();
  };

  const handlePreviewAssessment = async (assessmentId: string) => {
    const res = await api.post(`/admin/assessments/${assessmentId}/preview`, { answers: {} });
    setPreviewResult(res.data.dimension_scores);
  };

  const handleToggleAssessmentPublish = async (ass: any) => {
    await api.put(`/admin/assessments/${ass.id}`, { published: !ass.published });
    showNotice(`Assessment "${ass.title}" visibility updated.`);
    await loadAll();
  };

  const handleAddAssessmentQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post(`/admin/assessments/${assessIdForQ}/questions`, {
        scenario: aqScenario,
        question: aqQuestion,
        options: [
          { option_text: aqOpt1, scoring_weights: { [aqDimName]: 4 } },
          { option_text: aqOpt2, scoring_weights: { [aqDimName]: 1 } },
        ],
      });
      setAqScenario('');
      setAqQuestion('');
      setAqOpt1('');
      setAqOpt2('');
      showNotice('Scenario question added and scoring version incremented.');
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleCreateScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/admin/scenarios', {
        title: scTitle,
        situation: scSituation,
        stakeholders: ['End Users', 'Engineering Team', 'Organization Leadership'],
        values: ['Transparency', 'Accountability', 'Trust'],
        possible_actions: [
          {
            id: 'transparent_fix',
            label: 'Document the issue transparently and propose a responsible mitigation plan.',
            consequence_hint: 'Protects users and upholds engineering accountability.',
          },
          {
            id: 'defer',
            label: 'Defer addressing the issue until after release.',
            consequence_hint: 'Meets immediate deadlines while leaving stakeholder risk unresolved.',
          },
        ],
        educational_guidance: scGuidance,
      });
      setScTitle('');
      setScSituation('');
      setScGuidance('');
      showNotice('Ethical scenario created.');
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleToggleScenarioPublish = async (sc: any) => {
    await api.put(`/admin/scenarios/${sc.id}`, { published: !sc.published });
    showNotice(`Scenario "${sc.title}" updated.`);
    await loadAll();
  };

  const handleToggleStudentStatus = async (stu: any) => {
    await api.patch(`/admin/students/${stu.id}/status`, { is_active: !stu.is_active });
    showNotice(`Updated account status for ${stu.full_name}.`);
    await loadAll();
  };

  const tabs: Array<{ key: AdminTab; label: string; icon: any }> = [
    { key: 'analytics', label: 'Analytics', icon: BarChart3 },
    { key: 'modules', label: 'Modules & Topics', icon: BookOpen },
    { key: 'quizzes', label: 'Quizzes', icon: ClipboardList },
    { key: 'assessments', label: 'Assessments', icon: Compass },
    { key: 'scenarios', label: 'Scenarios', icon: ShieldCheck },
    { key: 'students', label: 'Students', icon: Users },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-tealcalm-600">
          Faculty &amp; Administration Console
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-forest-900">
          HarmonyHub CMS &amp; Learning Analytics
        </h1>
        <p className="mt-1 text-xs text-forest-600">
          Manage UHV curriculum, quizzes, scenario assessments, and aggregated engagement. Private student reflections and personal profile rankings are never exposed.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">{error}</div>
      )}
      {notice && (
        <div className="rounded-xl border border-tealcalm-200 bg-tealcalm-50 p-3.5 text-sm text-tealcalm-800">
          {notice}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-forest-100 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                tab === t.key
                  ? 'bg-forest-700 text-white shadow-sm'
                  : 'bg-white border border-forest-100 text-forest-700 hover:bg-forest-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Analytics Tab */}
      {tab === 'analytics' && analytics && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl border border-forest-100 bg-white p-5 shadow-card">
              <p className="text-xs text-forest-500">Total Students</p>
              <p className="mt-1 text-2xl font-bold text-forest-900">{analytics.summary.total_students}</p>
            </div>
            <div className="rounded-2xl border border-forest-100 bg-white p-5 shadow-card">
              <p className="text-xs text-forest-500">Active Verified</p>
              <p className="mt-1 text-2xl font-bold text-tealcalm-700">{analytics.summary.active_students}</p>
            </div>
            <div className="rounded-2xl border border-forest-100 bg-white p-5 shadow-card">
              <p className="text-xs text-forest-500">Avg Quiz Score</p>
              <p className="mt-1 text-2xl font-bold text-forest-900">
                {analytics.summary.average_quiz_score_pct}%
              </p>
              <p className="text-[11px] text-forest-500">{analytics.summary.total_quiz_attempts} attempts</p>
            </div>
            <div className="rounded-2xl border border-forest-100 bg-white p-5 shadow-card">
              <p className="text-xs text-forest-500">Scenarios Completed</p>
              <p className="mt-1 text-2xl font-bold text-forest-900">
                {analytics.summary.scenario_completions}
              </p>
            </div>
            <div className="rounded-2xl border border-forest-100 bg-white p-5 shadow-card">
              <p className="text-xs text-forest-500">Assessments Completed</p>
              <p className="mt-1 text-2xl font-bold text-forest-900">
                {analytics.summary.assessment_completions}
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-forest-100 bg-white p-6 shadow-card">
            <h2 className="text-base font-bold text-forest-900">Aggregated Module Progress</h2>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.module_stats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e6efe9" />
                  <XAxis dataKey="unit" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="average_progress" name="Avg Progress %" fill="#2e8f8a" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Modules & Topics CMS */}
      {tab === 'modules' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {modules.map((m) => (
              <div key={m.id} className="rounded-2xl border border-forest-100 bg-white p-5 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold text-tealcalm-600">{m.unit}</span>
                    <h3 className="text-base font-bold text-forest-900">{m.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleModulePublish(m)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                      m.published ? 'bg-tealcalm-50 text-tealcalm-700' : 'bg-sand text-forest-600'
                    }`}
                  >
                    {m.published ? 'Published' : 'Unpublished'}
                  </button>
                </div>
                <div className="mt-3 space-y-1.5">
                  {(m.topics || []).map((t: any) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-xl bg-warmwhite px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-forest-800">
                        {t.display_order}. {t.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleTopicPublish(t)}
                        className="font-semibold text-tealcalm-600 hover:underline"
                      >
                        {t.published ? 'Published' : 'Draft'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateTopic}
            className="h-fit space-y-4 rounded-2xl border border-forest-100 bg-white p-6 shadow-card lg:col-span-5"
          >
            <h3 className="flex items-center gap-2 text-base font-bold text-forest-900">
              <Plus className="h-4 w-4 text-tealcalm-600" />
              Add New Module Topic
            </h3>
            <div>
              <label className="block text-xs font-semibold text-forest-700">Module</label>
              <select
                value={topicModuleId}
                onChange={(e) => setTopicModuleId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest-200 bg-warmwhite px-3 py-2 text-sm"
              >
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.unit}: {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-forest-700">Topic Title</label>
              <input
                type="text"
                required
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest-200 bg-warmwhite px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-forest-700">Educational Content</label>
              <textarea
                rows={5}
                required
                value={topicContent}
                onChange={(e) => setTopicContent(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest-200 bg-warmwhite p-3 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-forest-700 py-2.5 text-xs font-semibold text-white hover:bg-forest-800"
            >
              Publish Topic
            </button>
          </form>
        </div>
      )}

      {/* Quizzes CMS */}
      {tab === 'quizzes' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {quizzes.map((q) => (
              <div key={q.id} className="rounded-2xl border border-forest-100 bg-white p-5 shadow-card">
                <h3 className="text-base font-bold text-forest-900">{q.title}</h3>
                <p className="text-xs text-forest-500">{q.questions?.length || 0} questions</p>
                <ul className="mt-3 space-y-2">
                  {(q.questions || []).map((qq: any) => (
                    <li
                      key={qq.id}
                      className="flex items-start justify-between gap-2 rounded-xl bg-warmwhite p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-forest-900">{qq.question}</p>
                        <p className="mt-0.5 text-tealcalm-700">Answer: {qq.correct_answer}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuizQuestion(qq.id)}
                        className="rounded p-1 text-red-600 hover:bg-red-50"
                        aria-label="Delete question"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddQuizQuestion}
            className="h-fit space-y-3 rounded-2xl border border-forest-100 bg-white p-6 shadow-card lg:col-span-5"
          >
            <h3 className="text-base font-bold text-forest-900">Add Knowledge Quiz Question</h3>
            <select
              value={quizIdForQ}
              onChange={(e) => setQuizIdForQ(e.target.value)}
              className="w-full rounded-xl border border-forest-200 bg-warmwhite px-3 py-2 text-xs"
            >
              {quizzes.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Question prompt"
              value={qqText}
              onChange={(e) => setQqText(e.target.value)}
              className="w-full rounded-xl border border-forest-200 bg-warmwhite px-3 py-2 text-xs"
            />
            {qqOpts.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="correct_opt"
                  checked={qqCorrectIdx === idx}
                  onChange={() => setQqCorrectIdx(idx)}
                  aria-label={`Mark option ${idx + 1} correct`}
                />
                <input
                  type="text"
                  placeholder={`Option ${idx + 1}`}
                  value={opt}
                  onChange={(e) => {
                    const next = [...qqOpts];
                    next[idx] = e.target.value;
                    setQqOpts(next);
                  }}
                  className="flex-1 rounded-xl border border-forest-200 bg-warmwhite px-3 py-1.5 text-xs"
                />
              </div>
            ))}
            <textarea
              rows={2}
              placeholder="Educational explanation"
              value={qqExplanation}
              onChange={(e) => setQqExplanation(e.target.value)}
              className="w-full rounded-xl border border-forest-200 bg-warmwhite p-2.5 text-xs"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-forest-700 py-2.5 text-xs font-semibold text-white hover:bg-forest-800"
            >
              Add Question
            </button>
          </form>
        </div>
      )}

      {/* Assessments CMS */}
      {tab === 'assessments' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {assessments.map((ass) => (
              <div key={ass.id} className="rounded-2xl border border-forest-100 bg-white p-5 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-forest-900">{ass.title}</h3>
                    <p className="text-xs text-forest-500">
                      Scoring Version v{ass.version} • {ass.questions?.length || 0} scenario questions
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handlePreviewAssessment(ass.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-forest-200 px-3 py-1.5 text-xs font-semibold text-forest-700"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview Score
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleAssessmentPublish(ass)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                        ass.published ? 'bg-tealcalm-50 text-tealcalm-700' : 'bg-sand text-forest-600'
                      }`}
                    >
                      {ass.published ? 'Published' : 'Hidden'}
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {previewResult && (
              <div className="rounded-2xl border border-tealcalm-200 bg-tealcalm-50/60 p-4 text-xs">
                <p className="font-bold text-forest-900">Sample Scoring Preview (Baseline Option 1):</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {Object.entries(previewResult).map(([dim, score]) => (
                    <div key={dim} className="flex justify-between rounded-lg bg-white px-3 py-1.5">
                      <span>{dim}</span>
                      <strong>{score}/100</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={handleAddAssessmentQuestion}
            className="h-fit space-y-3 rounded-2xl border border-forest-100 bg-white p-6 shadow-card lg:col-span-5"
          >
            <h3 className="text-base font-bold text-forest-900">Add Weighted Scenario Question</h3>
            <select
              value={assessIdForQ}
              onChange={(e) => setAssessIdForQ(e.target.value)}
              className="w-full rounded-xl border border-forest-200 bg-warmwhite px-3 py-2 text-xs"
            >
              {assessments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
            <select
              value={aqDimName}
              onChange={(e) => setAqDimName(e.target.value)}
              className="w-full rounded-xl border border-forest-200 bg-warmwhite px-3 py-2 text-xs"
            >
              {dimensions.map((d) => (
                <option key={d.id} value={d.name}>
                  Primary Dimension: {d.name}
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              required
              placeholder="Realistic everyday scenario..."
              value={aqScenario}
              onChange={(e) => setAqScenario(e.target.value)}
              className="w-full rounded-xl border border-forest-200 bg-warmwhite p-2.5 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Question prompt"
              value={aqQuestion}
              onChange={(e) => setAqQuestion(e.target.value)}
              className="w-full rounded-xl border border-forest-200 bg-warmwhite px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Reflective option (weight +4)"
              value={aqOpt1}
              onChange={(e) => setAqOpt1(e.target.value)}
              className="w-full rounded-xl border border-forest-200 bg-warmwhite px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Alternative option (weight +1)"
              value={aqOpt2}
              onChange={(e) => setAqOpt2(e.target.value)}
              className="w-full rounded-xl border border-forest-200 bg-warmwhite px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-forest-700 py-2.5 text-xs font-semibold text-white hover:bg-forest-800"
            >
              Add Scenario Question (Auto-Versions)
            </button>
          </form>
        </div>
      )}

      {/* Scenarios CMS */}
      {tab === 'scenarios' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {scenarios.map((sc) => (
              <div key={sc.id} className="rounded-2xl border border-forest-100 bg-white p-5 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-forest-900">{sc.title}</h3>
                  <button
                    type="button"
                    onClick={() => handleToggleScenarioPublish(sc)}
                    className={`rounded-xl px-3 py-1 text-xs font-semibold ${
                      sc.published ? 'bg-tealcalm-50 text-tealcalm-700' : 'bg-sand text-forest-600'
                    }`}
                  >
                    {sc.published ? 'Published' : 'Hidden'}
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-forest-600">{sc.situation}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateScenario}
            className="h-fit space-y-3 rounded-2xl border border-forest-100 bg-white p-6 shadow-card lg:col-span-5"
          >
            <h3 className="text-base font-bold text-forest-900">Create IT Ethical Scenario</h3>
            <input
              type="text"
              required
              placeholder="Scenario title"
              value={scTitle}
              onChange={(e) => setScTitle(e.target.value)}
              className="w-full rounded-xl border border-forest-200 bg-warmwhite px-3 py-2 text-xs"
            />
            <textarea
              rows={4}
              required
              placeholder="Describe the engineering dilemma..."
              value={scSituation}
              onChange={(e) => setScSituation(e.target.value)}
              className="w-full rounded-xl border border-forest-200 bg-warmwhite p-2.5 text-xs"
            />
            <textarea
              rows={3}
              required
              placeholder="Educational guidance shown after reflection..."
              value={scGuidance}
              onChange={(e) => setScGuidance(e.target.value)}
              className="w-full rounded-xl border border-forest-200 bg-warmwhite p-2.5 text-xs"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-forest-700 py-2.5 text-xs font-semibold text-white hover:bg-forest-800"
            >
              Publish Scenario
            </button>
          </form>
        </div>
      )}

      {/* Students Management */}
      {tab === 'students' && (
        <div className="overflow-x-auto rounded-2xl border border-forest-100 bg-white shadow-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-forest-100 bg-forest-50/70 text-forest-700">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Verified</th>
                <th className="px-4 py-3 font-semibold">Modules Completed</th>
                <th className="px-4 py-3 font-semibold">Overall Progress</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest-100">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-forest-500">
                    No registered students yet.
                  </td>
                </tr>
              ) : (
                students.map((stu) => (
                  <tr key={stu.id} className="hover:bg-warmwhite">
                    <td className="px-4 py-3 font-semibold text-forest-900">{stu.full_name}</td>
                    <td className="px-4 py-3 text-forest-600">{stu.email}</td>
                    <td className="px-4 py-3">{stu.is_email_verified ? 'Yes' : 'Pending'}</td>
                    <td className="px-4 py-3">{stu.completed_modules}/4</td>
                    <td className="px-4 py-3">{stu.overall_progress}%</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          stu.is_active ? 'bg-tealcalm-50 text-tealcalm-700' : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {stu.is_active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleStudentStatus(stu)}
                        className="font-semibold text-forest-700 hover:underline"
                      >
                        {stu.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
