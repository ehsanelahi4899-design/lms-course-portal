'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { countAnswered, scoreQuiz, secondsRemaining, unansweredIndices } from '../lib/progress';
import type { Quiz } from '../lib/types';
import { useProgress } from './ProgressProvider';

type Phase = 'intro' | 'running' | 'results';

function formatTime(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Timed quiz with three question types (single choice, multi-select,
 * true/false), keyboard navigation (1–4 to pick an option, arrows to move
 * between questions), and a scored review at the end.
 */
export function Quiz({ quiz, courseId }: { quiz: Quiz; courseId: string }) {
  const { recordQuizAttempt } = useProgress();
  const [phase, setPhase] = useState<Phase>('intro');
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const [secondsLeft, setSecondsLeft] = useState(quiz.timeLimitSec);
  // True after a first Submit click with questions still unanswered: the
  // warning shows and the button becomes "Submit anyway", so a skipped
  // question is a deliberate choice rather than a surprise in the results.
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const submittedRef = useRef(false);
  const deadlineRef = useRef<number | null>(null);

  const question = quiz.questions[current];
  const selected = answers[question?.id] ?? [];

  const result = useMemo(() => (phase === 'results' ? scoreQuiz(quiz, answers) : null), [phase, quiz, answers]);

  const submit = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const scored = scoreQuiz(quiz, answers);
    recordQuizAttempt({
      courseId,
      scorePct: scored.scorePct,
      correctCount: scored.correctCount,
      totalCount: quiz.questions.length,
      passed: scored.passed,
      completedAt: new Date().toISOString(),
    });
    setPhase('results');
  }, [quiz, answers, courseId, recordQuizAttempt]);

  // Countdown timer — auto-submits at the deadline. Remaining time is read
  // from the wall clock on each tick (not decremented per tick), so timer
  // throttling in a background tab cannot stretch the time limit.
  useEffect(() => {
    if (phase !== 'running') return;
    const tick = () => {
      if (deadlineRef.current === null) return;
      const remaining = secondsRemaining(deadlineRef.current, Date.now());
      setSecondsLeft(remaining);
      if (remaining <= 0) submit();
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [phase, submit]);

  // Keyboard: number keys pick an option, arrows move between questions.
  useEffect(() => {
    if (phase !== 'running') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key >= '1' && event.key <= '9') {
        const index = Number(event.key) - 1;
        if (index < question.options.length) toggleOption(question.id, index, question.kind === 'multiple');
      } else if (event.key === 'ArrowRight') {
        setCurrent((c) => Math.min(quiz.questions.length - 1, c + 1));
      } else if (event.key === 'ArrowLeft') {
        setCurrent((c) => Math.max(0, c - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, current, question]);

  const toggleOption = (questionId: string, index: number, multi: boolean) => {
    setAnswers((prev) => {
      const currentSelected = prev[questionId] ?? [];
      if (multi) {
        const next = currentSelected.includes(index) ? currentSelected.filter((i) => i !== index) : [...currentSelected, index];
        return { ...prev, [questionId]: next };
      }
      return { ...prev, [questionId]: [index] };
    });
  };

  const startQuiz = () => {
    submittedRef.current = false;
    deadlineRef.current = Date.now() + quiz.timeLimitSec * 1000;
    setSecondsLeft(quiz.timeLimitSec);
    setConfirmSubmit(false);
    setPhase('running');
  };

  // Manual submit only — the timer still auto-submits straight away. With
  // questions unanswered, the first click just arms the warning below.
  const handleSubmitClick = () => {
    if (unansweredIndices(quiz, answers).length > 0 && !confirmSubmit) {
      setConfirmSubmit(true);
      return;
    }
    submit();
  };

  const retake = () => {
    setAnswers({});
    setCurrent(0);
    startQuiz();
  };

  if (phase === 'intro') {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-label="Quiz introduction">
        <h2 className="text-lg font-bold text-slate-900">{quiz.title}</h2>
        <p className="mt-1 text-sm text-slate-600">
          {quiz.questions.length} questions · {formatTime(quiz.timeLimitSec)} time limit · pass mark {quiz.passMarkPct}%
        </p>
        <ul className="mt-4 space-y-1.5 text-sm text-slate-600">
          <li>• Single choice, multi-select and true/false questions</li>
          <li>• Multi-select questions need every correct option — no partial credit</li>
          <li>• Keyboard: press 1–4 to choose an option, ← → to move between questions</li>
          <li>• The quiz auto-submits when the timer runs out</li>
        </ul>
        <button
          type="button"
          onClick={startQuiz}
          className="mt-5 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
        >
          Start quiz
        </button>
      </section>
    );
  }

  if (phase === 'results' && result) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-label="Quiz results">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">Your result</h2>
          <span className={`rounded-full px-3 py-1 text-sm font-bold ${result.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
            {result.passed ? 'Passed' : 'Not passed'} · {result.scorePct}%
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          {result.correctCount} of {quiz.questions.length} correct · pass mark {quiz.passMarkPct}%
        </p>
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={result.scorePct} aria-valuemin={0} aria-valuemax={100} aria-label={`Quiz score ${result.scorePct} percent`}>
          <div className={`h-full rounded-full ${result.passed ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{ width: `${result.scorePct}%` }} />
        </div>
        <ol className="mt-6 space-y-4">
          {result.results.map((r, i) => (
            <li key={r.question.id} className="rounded-xl border border-slate-200 p-4">
              <p className="text-sm font-semibold text-slate-900">
                <span className={r.correct ? 'text-emerald-600' : 'text-rose-600'}>{r.correct ? '✓' : '✗'} </span>
                Q{i + 1}. {r.question.question}
              </p>
              <p className="mt-1.5 text-sm text-slate-600">
                Your answer: {r.selected.length === 0 ? '— no answer —' : r.selected.map((idx) => r.question.options[idx]).join(', ')}
              </p>
              {!r.correct && (
                <p className="mt-1 text-sm text-slate-600">
                  Correct: {r.question.correctIndices.map((idx) => r.question.options[idx]).join(', ')}
                </p>
              )}
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{r.question.explanation}</p>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={retake}
          className="mt-5 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
        >
          Retake quiz
        </button>
      </section>
    );
  }

  const answeredCount = countAnswered(answers);
  const unanswered = unansweredIndices(quiz, answers);
  const showUnansweredWarning = confirmSubmit && unanswered.length > 0;
  const lowTime = secondsLeft <= 60;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-label={`Quiz question ${current + 1} of ${quiz.questions.length}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-500">
          Question {current + 1} of {quiz.questions.length} · {answeredCount} answered
        </p>
        <p className={`rounded-full px-3 py-1 font-mono text-sm font-bold tabular-nums ${lowTime ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-700'}`} role="timer" aria-label={`${formatTime(secondsLeft)} remaining`}>
          ⏱ {formatTime(secondsLeft)}
        </p>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
        <div className="h-full bg-violet-600 transition-all duration-300" style={{ width: `${((current + 1) / quiz.questions.length) * 100}%` }} />
      </div>

      <h2 className="mt-5 text-lg font-bold leading-snug text-slate-900">{question.question}</h2>
      {question.kind === 'multiple' && <p className="mt-1 text-xs font-medium text-violet-700">Choose all that apply.</p>}

      <div className="mt-4 space-y-2" role={question.kind === 'multiple' ? 'group' : 'radiogroup'} aria-label="Answer options">
        {question.options.map((option, index) => {
          const active = selected.includes(index);
          return (
            <button
              key={index}
              type="button"
              role={question.kind === 'multiple' ? 'checkbox' : 'radio'}
              aria-checked={active}
              onClick={() => toggleOption(question.id, index, question.kind === 'multiple')}
              className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                active ? 'border-violet-500 bg-violet-50 text-violet-900' : 'border-slate-300 bg-white text-slate-700 hover:border-violet-300 hover:bg-violet-50/50'
              }`}
            >
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${active ? 'border-violet-600 bg-violet-600 text-white' : 'border-slate-300 bg-white text-slate-500'}`}>
                {index + 1}
              </span>
              {option}
            </button>
          );
        })}
      </div>

      {showUnansweredWarning && (
        <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3" role="alert">
          <p className="text-sm font-semibold text-amber-900">
            {unanswered.length} question{unanswered.length === 1 ? ' is' : 's are'} still unanswered ({unanswered.map((i) => `Q${i + 1}`).join(', ')}) and will be marked wrong.
          </p>
          <button
            type="button"
            onClick={() => {
              setCurrent(unanswered[0]);
              setConfirmSubmit(false);
            }}
            className="mt-2 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-sm font-semibold text-amber-800 transition hover:bg-amber-100"
          >
            Go to first unanswered
          </button>
        </div>
      )}

      <div className="mt-6 flex items-center justify-between">
        <button
          type="button"
          disabled={current === 0}
          onClick={() => setCurrent((c) => c - 1)}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          ← Previous
        </button>
        {current < quiz.questions.length - 1 ? (
          <button
            type="button"
            onClick={() => setCurrent((c) => c + 1)}
            className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
          >
            Next →
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmitClick}
            className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            {showUnansweredWarning ? 'Submit anyway' : 'Submit quiz'}
          </button>
        )}
      </div>
      <p className="mt-4 text-center text-xs text-slate-400">Tip: press 1–{question.options.length} to select an option, ← → to move between questions.</p>
    </section>
  );
}
