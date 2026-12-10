import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, ClipboardCheck, RotateCcw, XCircle } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { QuizAttemptItem, QuizItem, QuizReviewItem } from '../../types';

export const QuizPage: React.FC = () => {
  const { quizId } = useParams();
  const [quiz, setQuiz] = useState<QuizItem | null>(null);
  const [attempts, setAttempts] = useState<QuizAttemptItem[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [review, setReview] = useState<QuizReviewItem[] | null>(null);
  const [latestAttempt, setLatestAttempt] = useState<QuizAttemptItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!quizId) return;
    api
      .get(`/quizzes/${quizId}`)
      .then((res) => {
        setQuiz(res.data.quiz);
        setAttempts(res.data.attempts || []);
      })
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load quiz.')))
      .finally(() => setLoading(false));
  }, [quizId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quiz) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post(`/quizzes/${quiz.id}/submit`, { answers: selectedAnswers });
      setLatestAttempt(res.data.attempt);
      setReview(res.data.review);
      setAttempts((prev) => [res.data.attempt, ...prev]);
    } catch (err) {
      setError(extractErrorMessage(err, 'Please answer all questions before submitting.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewPastAttempt = async () => {
    if (!quiz) return;
    const res = await api.get(`/quizzes/${quiz.id}/results`);
    setReview(res.data.latest_review || []);
    if (res.data.attempts?.[0]) {
      setLatestAttempt(res.data.attempts[0]);
    }
  };

  if (loading) {
    return <div className="h-72 animate-pulse rounded-3xl bg-forest-100/50" />;
  }

  if (!quiz) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {error || 'Quiz not found.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to={`/app/modules/${quiz.module_id}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-600 hover:text-forest-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Module
      </Link>

      <div className="rounded-3xl border border-forest-100 bg-white p-6 sm:p-8 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-forest-100 pb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-700">
              <ClipboardCheck className="h-3.5 w-3.5" />
              Knowledge Assessment (Conceptual Understanding)
            </span>
            <h1 className="mt-2 font-serif text-2xl font-semibold text-forest-900">{quiz.title}</h1>
            <p className="mt-1 text-sm text-forest-600">{quiz.description}</p>
          </div>
          {attempts.length > 0 && !review && (
            <button
              type="button"
              onClick={handleViewPastAttempt}
              className="rounded-xl border border-forest-200 px-4 py-2 text-xs font-semibold text-forest-700 hover:bg-forest-50"
            >
              Review Latest Attempt ({attempts[0].percentage}%)
            </button>
          )}
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {review && latestAttempt ? (
          <div className="mt-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-forest-50 p-5">
              <div>
                <p className="text-xs font-semibold uppercase text-forest-600">Knowledge Score</p>
                <p className="mt-1 text-3xl font-bold text-forest-900">
                  {latestAttempt.score} / {latestAttempt.total_questions} ({latestAttempt.percentage}%)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReview(null);
                  setSelectedAnswers({});
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-forest-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-forest-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retake Quiz
              </button>
            </div>

            <div className="space-y-4">
              {review.map((item, idx) => (
                <div
                  key={item.question_id}
                  className={`rounded-2xl border p-5 ${
                    item.is_correct ? 'border-tealcalm-200 bg-tealcalm-50/40' : 'border-amber-200 bg-amber-50/40'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {item.is_correct ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-tealcalm-600" />
                    ) : (
                      <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                    )}
                    <div className="space-y-1.5 text-sm">
                      <p className="font-semibold text-forest-900">
                        {idx + 1}. {item.question}
                      </p>
                      <p className="text-forest-700">
                        <strong>Your answer:</strong> {item.selected_answer}
                      </p>
                      {!item.is_correct && (
                        <p className="text-forest-900">
                          <strong>Correct answer:</strong> {item.correct_answer}
                        </p>
                      )}
                      <p className="text-xs leading-relaxed text-forest-600">{item.explanation}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            {(quiz.questions || []).map((q, idx) => (
              <div key={q.id} className="rounded-2xl border border-forest-100 bg-warmwhite p-5">
                <p className="text-sm font-bold text-forest-900">
                  {idx + 1}. {q.question}
                </p>
                <div className="mt-3 space-y-2">
                  {q.options.map((opt) => {
                    const checked = selectedAnswers[q.id] === opt;
                    return (
                      <label
                        key={opt}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                          checked
                            ? 'border-tealcalm-500 bg-white font-medium text-forest-900 shadow-sm'
                            : 'border-forest-100 bg-white/70 text-forest-700 hover:bg-white'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q_${q.id}`}
                          value={opt}
                          checked={checked}
                          onChange={() => setSelectedAnswers({ ...selectedAnswers, [q.id]: opt })}
                          className="accent-tealcalm-600"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}

            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-forest-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-forest-800 disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Knowledge Quiz'}
            </button>
          </form>
        )}
      </div>

      {attempts.length > 0 && (
        <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-card">
          <h2 className="text-base font-bold text-forest-900">Attempt History</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {attempts.map((a) => (
              <div key={a.id} className="rounded-xl bg-warmwhite px-4 py-3 text-xs">
                <p className="font-bold text-forest-900">
                  {a.score}/{a.total_questions} ({a.percentage}%)
                </p>
                <p className="mt-0.5 text-forest-500">
                  {new Date(a.completed_at).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
