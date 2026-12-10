import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Leaf,
  Sparkles,
} from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { ActivityItem, ModuleItem, PersonalityAssessmentItem, QuizItem, TopicItem } from '../../types';

interface ModuleDetailResponse {
  module: ModuleItem;
  topics: TopicItem[];
  quizzes: QuizItem[];
  assessment: PersonalityAssessmentItem | null;
  user_progress: { progress: number; completed: boolean };
}

const ActivityWidget: React.FC<{
  activity: ActivityItem;
  onSaved: () => void;
}> = ({ activity, onSaved }) => {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<number>(0);

  const prompts = (activity.content?.prompts as string[] | undefined) || [];
  const categorizeItems =
    (activity.content?.items as Array<{ label: string; expected: string }> | undefined) || [];
  const natureOrders =
    (activity.content?.orders as Array<{ name: string; examples: string; role: string }> | undefined) || [];

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg(null);
    try {
      await api.post(`/modules/activities/${activity.id}/complete`, { response: answers });
      setSavedMsg('Activity saved and recorded toward your module progress.');
      onSaved();
    } catch {
      setSavedMsg('Could not save activity response.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-5 rounded-2xl border border-tealcalm-200 bg-tealcalm-50/40 p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-tealcalm-600" />
          <h4 className="text-sm font-bold text-forest-900">Interactive Activity: {activity.title}</h4>
        </div>
        {activity.completed && (
          <span className="inline-flex items-center gap-1 rounded-full bg-tealcalm-100 px-2.5 py-0.5 text-xs font-semibold text-tealcalm-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Completed
          </span>
        )}
      </div>
      <p className="mt-1.5 text-xs text-forest-600">{activity.instructions}</p>

      {/* Four Orders Explorer */}
      {natureOrders.length > 0 && (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {natureOrders.map((ord, idx) => (
              <button
                key={ord.name}
                type="button"
                onClick={() => setSelectedOrder(idx)}
                className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                  selectedOrder === idx
                    ? 'border-tealcalm-500 bg-white text-forest-900 shadow-sm'
                    : 'border-forest-100 bg-white/60 text-forest-600 hover:bg-white'
                }`}
              >
                <Leaf className="mb-1 h-3.5 w-3.5 text-tealcalm-600" />
                {ord.name}
              </button>
            ))}
          </div>
          <div className="rounded-xl border border-forest-100 bg-white p-4 text-xs">
            <p className="font-bold text-forest-900">{natureOrders[selectedOrder].name}</p>
            <p className="mt-1 text-forest-600">
              <strong>Examples:</strong> {natureOrders[selectedOrder].examples}
            </p>
            <p className="mt-1 text-forest-700">
              <strong>Ecological Role:</strong> {natureOrders[selectedOrder].role}
            </p>
          </div>
          <textarea
            rows={2}
            placeholder="Write one way engineering interacts responsibly with these four orders..."
            value={answers.order_note || ''}
            onChange={(e) => setAnswers({ ...answers, order_note: e.target.value })}
            className="w-full rounded-xl border border-forest-200 bg-white p-3 text-xs focus:border-tealcalm-500 focus:outline-none"
          />
        </div>
      )}

      {/* Categorize Activity (Self vs Body) */}
      {categorizeItems.length > 0 && (
        <div className="mt-4 space-y-2.5">
          {categorizeItems.map((item) => {
            const chosen = answers[item.label];
            const isCorrect = chosen && chosen === item.expected;
            return (
              <div
                key={item.label}
                className="flex flex-col gap-2 rounded-xl border border-forest-100 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="text-xs font-medium text-forest-800">{item.label}</span>
                <div className="flex items-center gap-2">
                  {['Self', 'Body'].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers({ ...answers, [item.label]: opt })}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                        chosen === opt
                          ? 'bg-forest-700 text-white'
                          : 'bg-forest-50 text-forest-700 hover:bg-forest-100'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                  {chosen && (
                    <span className={`text-[11px] font-semibold ${isCorrect ? 'text-tealcalm-600' : 'text-amber-700'}`}>
                      {isCorrect ? 'Aligned' : `Typically ${item.expected}`}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Prompt-based reflection/questionnaire */}
      {prompts.length > 0 && (
        <div className="mt-4 space-y-3">
          {prompts.map((p, idx) => (
            <div key={idx}>
              <label className="block text-xs font-medium text-forest-800">{p}</label>
              <textarea
                rows={2}
                value={answers[`prompt_${idx}`] || ''}
                onChange={(e) => setAnswers({ ...answers, [`prompt_${idx}`]: e.target.value })}
                placeholder="Write your reflection..."
                className="mt-1 w-full rounded-xl border border-forest-200 bg-white p-2.5 text-xs focus:border-tealcalm-500 focus:outline-none"
              />
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="rounded-xl bg-tealcalm-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-tealcalm-700 disabled:opacity-60"
        >
          {saving ? 'Saving...' : activity.completed ? 'Update Activity' : 'Save & Complete Activity'}
        </button>
        {savedMsg && <span className="text-xs font-medium text-tealcalm-700">{savedMsg}</span>}
      </div>
    </div>
  );
};

export const ModuleDetailPage: React.FC = () => {
  const { moduleId } = useParams();
  const [detail, setDetail] = useState<ModuleDetailResponse | null>(null);
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [completingTopic, setCompletingTopic] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!moduleId) return;
    try {
      const res = await api.get(`/modules/${moduleId}`);
      setDetail(res.data);
      setActiveTopicId((prev) => prev || res.data.topics?.[0]?.id || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load module.'));
    } finally {
      setLoading(false);
    }
  }, [moduleId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleMarkTopicComplete = async (topicId: string) => {
    setCompletingTopic(true);
    try {
      await api.post(`/modules/topics/${topicId}/complete`);
      await loadDetail();
    } finally {
      setCompletingTopic(false);
    }
  };

  if (loading) {
    return <div className="h-80 animate-pulse rounded-3xl bg-forest-100/50" />;
  }

  if (error || !detail) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {error || 'Module not found.'}
      </div>
    );
  }

  const activeTopic = detail.topics.find((t) => t.id === activeTopicId) || detail.topics[0];

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/app/modules"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-600 hover:text-forest-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Modules
        </Link>
        <div className="mt-3 flex flex-col gap-4 rounded-3xl border border-forest-100 bg-white p-6 shadow-card sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="rounded-full bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-700">
              {detail.module.unit}
            </span>
            <h1 className="mt-2 font-serif text-2xl font-semibold text-forest-900 sm:text-3xl">
              {detail.module.title}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-forest-600">{detail.module.description}</p>
          </div>
          <div className="shrink-0 rounded-2xl bg-forest-50 px-5 py-3 text-center">
            <p className="text-2xl font-bold text-forest-800">{detail.user_progress.progress}%</p>
            <p className="text-xs text-forest-600">Module Completion</p>
          </div>
        </div>
      </div>

      {/* Topic Selector + Content */}
      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="space-y-2 lg:col-span-4">
          <p className="px-1 text-xs font-semibold uppercase tracking-wider text-forest-500">
            Topics ({detail.topics.filter((t) => t.completed).length}/{detail.topics.length})
          </p>
          <div className="space-y-1.5">
            {detail.topics.map((topic) => (
              <button
                key={topic.id}
                type="button"
                onClick={() => setActiveTopicId(topic.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-sm transition ${
                  activeTopic?.id === topic.id
                    ? 'border-forest-700 bg-forest-700 text-white shadow-sm'
                    : 'border-forest-100 bg-white text-forest-800 hover:bg-forest-50'
                }`}
              >
                <span className="font-medium leading-snug">
                  {topic.display_order}. {topic.title}
                </span>
                {topic.completed && (
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      activeTopic?.id === topic.id ? 'text-tealcalm-200' : 'text-tealcalm-600'
                    }`}
                  />
                )}
              </button>
            ))}
          </div>

          {/* Quiz & End-of-Course Assessment Cards */}
          <div className="pt-4 space-y-3">
            {detail.quizzes.map((quiz) => (
              <Link
                key={quiz.id}
                to={`/app/quizzes/${quiz.id}`}
                className="block rounded-2xl border border-forest-200 bg-white p-4 shadow-sm transition hover:border-tealcalm-400"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-700">
                    <ClipboardCheck className="h-4 w-4 text-tealcalm-600" />
                    Knowledge Quiz
                  </span>
                  {quiz.latest_attempt && (
                    <span className="rounded-full bg-forest-100 px-2 py-0.5 text-[11px] font-bold text-forest-800">
                      Best/Last: {quiz.latest_attempt.percentage}%
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm font-bold text-forest-900">{quiz.title}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-tealcalm-600">
                  {quiz.latest_attempt ? 'Review or Retake Quiz' : 'Start Knowledge Quiz'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}

            {detail.assessment && (
              <Link
                to={`/app/assessments/${detail.module.id}`}
                className="block rounded-2xl border border-tealcalm-200 bg-gradient-to-br from-tealcalm-50 to-white p-4 shadow-sm transition hover:border-tealcalm-400"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-tealcalm-700">
                    <Compass className="h-4 w-4" />
                    End-of-Course Profile
                  </span>
                  {detail.assessment.completed && (
                    <span className="rounded-full bg-tealcalm-100 px-2 py-0.5 text-[11px] font-semibold text-tealcalm-800">
                      Completed
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm font-bold text-forest-900">{detail.assessment.title}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-tealcalm-700">
                  {detail.assessment.completed ? 'View Profile or Retake' : 'Take Characteristics Assessment'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            )}
          </div>
        </aside>

        {/* Active Topic Reader */}
        <div className="lg:col-span-8">
          {activeTopic && (
            <div className="rounded-3xl border border-forest-100 bg-white p-6 sm:p-8 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-forest-100 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-tealcalm-600">
                    Topic {activeTopic.display_order}
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-forest-900">
                    {activeTopic.title}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => handleMarkTopicComplete(activeTopic.id)}
                  disabled={completingTopic || activeTopic.completed}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    activeTopic.completed
                      ? 'bg-tealcalm-50 text-tealcalm-700 border border-tealcalm-200'
                      : 'bg-forest-700 text-white hover:bg-forest-800'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {activeTopic.completed
                      ? 'Topic Completed'
                      : completingTopic
                        ? 'Saving...'
                        : 'Mark Topic Complete'}
                  </span>
                </button>
              </div>

              <div className="mt-5 space-y-4 text-base leading-relaxed text-forest-700 whitespace-pre-line">
                {activeTopic.content}
              </div>

              {activeTopic.activities.map((act) => (
                <ActivityWidget key={act.id} activity={act} onSaved={loadDetail} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
