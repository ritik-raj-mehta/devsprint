import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code,
  Edit3,
  MessageSquareCode,
  Mic,
  Plus,
  Trash2,
} from 'lucide-react';
import { INTERVIEW_CATEGORIES } from '@/constants';
import {
  useInterviewQuestions,
  useMachineCoding,
  useMockInterviews,
  useReadinessChecklist,
  useSettings,
} from '@/hooks/useAppData';
import { interviewRepository } from '@/repositories';
import { useAppStore } from '@/stores/appStore';
import type {
  InterviewCategory,
  InterviewQuestion,
  MachineCodingChallenge,
  MockInterview,
} from '@/types';
import { createId } from '@/utils/cn';
import { formatDateDisplay, getTodayInTimezone } from '@/utils/date';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  Textarea,
} from '@/components/ui';

export function InterviewsPage() {
  const settings = useSettings();
  const questions = useInterviewQuestions();
  const machineCoding = useMachineCoding();
  const mocks = useMockInterviews();
  const readiness = useReadinessChecklist();
  const { addToast } = useAppStore();

  const today = getTodayInTimezone(settings.timezone);
  const [tab, setTab] = useState<'qa' | 'machine' | 'mocks' | 'readiness'>('qa');
  const [catFilter, setCatFilter] = useState<InterviewCategory | 'all'>('all');

  // Question Modal
  const [qModalOpen, setQModalOpen] = useState(false);
  const [qDraft, setQDraft] = useState<InterviewQuestion>({
    id: '',
    category: 'JavaScript',
    question: '',
    answer: '',
    notes: '',
    confidence: 3,
    practiced: false,
    createdAt: '',
    updatedAt: '',
  });

  // Mock Modal
  const [mockModalOpen, setMockModalOpen] = useState(false);
  const [mDraft, setMDraft] = useState<MockInterview>({
    id: '',
    date: today,
    type: 'Full Stack Technical',
    durationMinutes: 60,
    questionsAsked: '',
    score: 7,
    feedback: '',
    weakTopics: '',
    improvementActions: '',
    status: 'completed',
    createdAt: '',
    updatedAt: '',
  });

  // Machine coding detail modal
  const [mcDraft, setMcDraft] = useState<MachineCodingChallenge | null>(null);

  const filteredQuestions = useMemo(
    () =>
      questions
        .filter((q) => catFilter === 'all' || q.category === catFilter)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [questions, catFilter]
  );

  const completedMocks = mocks.filter((m) => m.status === 'completed').length;
  const readinessCompleted = readiness.filter((r) => r.completed).length;
  const readinessPct = readiness.length
    ? Math.round((readinessCompleted / readiness.length) * 100)
    : 0;
  const mcCompleted = machineCoding.filter((m) => m.completed).length;

  const saveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qDraft.question.trim()) return;
    const now = new Date().toISOString();
    await interviewRepository.saveQuestion({
      ...qDraft,
      id: qDraft.id || createId('iq'),
      question: qDraft.question.trim(),
      createdAt: qDraft.createdAt || now,
      updatedAt: now,
    });
    setQModalOpen(false);
    addToast({ title: 'Interview question saved', variant: 'success' });
  };

  const saveMock = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    await interviewRepository.saveMockInterview({
      ...mDraft,
      id: mDraft.id || createId('mock'),
      createdAt: mDraft.createdAt || now,
      updatedAt: now,
    });
    setMockModalOpen(false);
    addToast({ title: 'Mock interview saved', variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Interview Preparation Tracker"
        subtitle={`Target: ${settings.mockInterviewTarget}+ mock interviews, 8 machine coding rounds & 14 technical Q&A categories`}
        actions={
          tab === 'qa' ? (
            <Button
              size="sm"
              onClick={() => {
                setQDraft({
                  id: '',
                  category: catFilter === 'all' ? 'JavaScript' : catFilter,
                  question: '',
                  answer: '',
                  notes: '',
                  confidence: 3,
                  practiced: false,
                  createdAt: '',
                  updatedAt: '',
                });
                setQModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>Add Question</span>
            </Button>
          ) : tab === 'mocks' ? (
            <Button
              size="sm"
              onClick={() => {
                setMDraft({
                  id: '',
                  date: today,
                  type: 'Full Stack Technical',
                  durationMinutes: 60,
                  questionsAsked: '',
                  score: 7,
                  feedback: '',
                  weakTopics: '',
                  improvementActions: '',
                  status: 'completed',
                  createdAt: '',
                  updatedAt: '',
                });
                setMockModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>Log Mock Interview</span>
            </Button>
          ) : null
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Mock Interviews"
          value={`${completedMocks} / ${settings.mockInterviewTarget}`}
          progress={
            settings.mockInterviewTarget > 0
              ? (completedMocks / settings.mockInterviewTarget) * 100
              : 0
          }
          icon={<Mic className="h-4 w-4" />}
        />
        <StatCard
          label="Machine Coding"
          value={`${mcCompleted} / ${machineCoding.length}`}
          progress={machineCoding.length ? (mcCompleted / machineCoding.length) * 100 : 0}
          icon={<Code className="h-4 w-4" />}
        />
        <StatCard
          label="Q&A Bank"
          value={questions.length}
          subtext={`${questions.filter((q) => q.practiced).length} practiced`}
          icon={<MessageSquareCode className="h-4 w-4" />}
        />
        <StatCard
          label="Readiness Checklist"
          value={`${readinessPct}%`}
          subtext={`${readinessCompleted} / ${readiness.length} items checked`}
          progress={readinessPct}
          icon={<CheckCircle2 className="h-4 w-4" />}
          accentClass="text-emerald-500"
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'qa', label: 'Q&A Bank (14 Categories)' },
            { id: 'machine', label: 'Machine Coding (8)' },
            { id: 'mocks', label: 'Mock Interviews' },
            { id: 'readiness', label: 'Readiness Checklist' },
          ] as { id: typeof tab; label: string }[]
        ).map((t) => (
          <Button
            key={t.id}
            size="sm"
            variant={tab === t.id ? 'primary' : 'outline'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {/* Q&A BANK */}
      {tab === 'qa' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            <Button
              size="sm"
              variant={catFilter === 'all' ? 'secondary' : 'ghost'}
              onClick={() => setCatFilter('all')}
            >
              All
            </Button>
            {INTERVIEW_CATEGORIES.map((c) => (
              <Button
                key={c}
                size="sm"
                variant={catFilter === c ? 'secondary' : 'ghost'}
                onClick={() => setCatFilter(c)}
              >
                {c}
              </Button>
            ))}
          </div>

          {filteredQuestions.length === 0 ? (
            <EmptyState
              icon={<MessageSquareCode className="h-6 w-6" />}
              title="No interview questions added here yet"
              description="Build your personal answers across DSA, JavaScript, React, Node.js, SQL, CS Core, System Design, and HR."
              action={
                <Button onClick={() => setQModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add First Question
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredQuestions.map((q) => (
                <Card key={q.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="accent">{q.category}</Badge>
                      <Badge variant={q.practiced ? 'success' : 'warning'}>
                        {q.practiced ? 'Practiced' : 'Unpracticed'}
                      </Badge>
                      <span className="text-xs text-text-muted">Confidence: {q.confidence}/5</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          interviewRepository.saveQuestion({ ...q, practiced: !q.practiced })
                        }
                      >
                        {q.practiced ? 'Mark Unpracticed' : 'Mark Practiced'}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setQDraft({ ...q });
                          setQModalOpen(true);
                        }}
                        aria-label="Edit question"
                      >
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => interviewRepository.deleteQuestion(q.id)}
                        aria-label="Delete question"
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                  <h3 className="text-sm font-semibold text-text-primary">{q.question}</h3>
                  {q.answer && (
                    <p className="text-xs text-text-secondary whitespace-pre-wrap">{q.answer}</p>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MACHINE CODING */}
      {tab === 'machine' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {machineCoding.map((mc) => (
            <Card key={mc.id} className="p-4 flex items-start justify-between gap-3">
              <label className="flex items-start gap-2.5 cursor-pointer min-w-0 flex-1">
                <input
                  type="checkbox"
                  checked={mc.completed}
                  onChange={() =>
                    interviewRepository.saveMachineCoding({
                      ...mc,
                      completed: !mc.completed,
                      completedAt: !mc.completed ? new Date().toISOString() : null,
                    })
                  }
                  className="mt-1 h-4 w-4 accent-emerald-500 shrink-0"
                />
                <div className="min-w-0">
                  <span
                    className={`text-sm font-semibold block ${
                      mc.completed ? 'line-through text-text-muted' : 'text-text-primary'
                    }`}
                  >
                    {mc.title}
                  </span>
                  <p className="text-xs text-text-muted">
                    Target: {mc.targetMinutes} min · Actual: {mc.actualMinutes || 0} min
                  </p>
                  {mc.notes && <p className="mt-1 text-xs text-text-secondary">{mc.notes}</p>}
                </div>
              </label>
              <Button size="sm" variant="outline" onClick={() => setMcDraft({ ...mc })}>
                Log
              </Button>
            </Card>
          ))}
        </div>
      )}

      {/* MOCK INTERVIEWS */}
      {tab === 'mocks' && (
        <div className="space-y-3">
          {mocks.length === 0 ? (
            <EmptyState
              icon={<Mic className="h-6 w-6" />}
              title="No mock interviews logged yet"
              description="Schedule and log at least 5 mock interviews across DSA, React Machine Coding, Backend/SQL, and System Design."
              action={
                <Button onClick={() => setMockModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Log Mock Interview
                </Button>
              }
            />
          ) : (
            [...mocks]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((m) => (
                <Card key={m.id} className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="accent">{m.type}</Badge>
                      <Badge variant={m.status === 'completed' ? 'success' : 'warning'}>
                        {m.status}
                      </Badge>
                      <span className="text-xs text-text-muted">
                        {formatDateDisplay(m.date, settings.dateFormat)} · {m.durationMinutes}m ·
                        Score: <strong>{m.score}/10</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setMDraft({ ...m });
                          setMockModalOpen(true);
                        }}
                        aria-label="Edit mock interview"
                      >
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => interviewRepository.deleteMockInterview(m.id)}
                        aria-label="Delete mock interview"
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                  {m.questionsAsked && (
                    <p className="text-xs text-text-primary">
                      <strong>Questions:</strong> {m.questionsAsked}
                    </p>
                  )}
                  {m.feedback && (
                    <p className="text-xs text-text-secondary">
                      <strong>Feedback:</strong> {m.feedback}
                    </p>
                  )}
                  {m.weakTopics && (
                    <p className="text-xs text-amber-400">
                      <strong>Weak topics:</strong> {m.weakTopics}
                    </p>
                  )}
                </Card>
              ))
          )}
        </div>
      )}

      {/* READINESS CHECKLIST */}
      {tab === 'readiness' && (
        <Card>
          <CardHeader>
            <CardTitle>Interview Readiness Checklist ({readinessCompleted}/{readiness.length})</CardTitle>
            <Badge variant="accent">{readinessPct}%</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <ProgressBar value={readinessPct} />
            <div className="space-y-2 pt-1">
              {readiness.map((item) => (
                <label
                  key={item.id}
                  className="flex items-start gap-2.5 rounded-lg border border-border bg-bg p-3 text-sm cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() =>
                      interviewRepository.saveReadiness({
                        ...item,
                        completed: !item.completed,
                      })
                    }
                    className="mt-0.5 h-4 w-4 accent-emerald-500 shrink-0"
                  />
                  <span className={item.completed ? 'line-through text-text-muted' : 'text-text-primary'}>
                    {item.title}
                  </span>
                </label>
              ))}
            </div>
            <p className="text-xs text-text-muted pt-1">
              Note: This checklist tracks personal preparation milestones and confidence self-checks;
              it is not a guarantee or prediction of hiring outcomes.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Question Modal */}
      <Modal
        open={qModalOpen}
        onClose={() => setQModalOpen(false)}
        title={qDraft.id ? 'Edit Interview Question' : 'Add Interview Question'}
      >
        <form onSubmit={saveQuestion} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Category</label>
              <Select
                value={qDraft.category}
                onChange={(e) =>
                  setQDraft({ ...qDraft, category: e.target.value as InterviewCategory })
                }
              >
                {INTERVIEW_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Confidence (1–5)
              </label>
              <Select
                value={qDraft.confidence}
                onChange={(e) => setQDraft({ ...qDraft, confidence: Number(e.target.value) })}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Question *</label>
            <Textarea
              rows={2}
              value={qDraft.question}
              onChange={(e) => setQDraft({ ...qDraft, question: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Personal Answer
            </label>
            <Textarea
              rows={4}
              value={qDraft.answer}
              onChange={(e) => setQDraft({ ...qDraft, answer: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setQModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Question</Button>
          </div>
        </form>
      </Modal>

      {/* Mock Interview Modal */}
      <Modal
        open={mockModalOpen}
        onClose={() => setMockModalOpen(false)}
        title={mDraft.id ? 'Edit Mock Interview' : 'Log Mock Interview'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={saveMock} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Date</label>
              <Input
                type="date"
                value={mDraft.date}
                onChange={(e) => setMDraft({ ...mDraft, date: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Status</label>
              <Select
                value={mDraft.status}
                onChange={(e) =>
                  setMDraft({ ...mDraft, status: e.target.value as MockInterview['status'] })
                }
              >
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Duration (m)
              </label>
              <Input
                type="number"
                value={mDraft.durationMinutes}
                onChange={(e) =>
                  setMDraft({ ...mDraft, durationMinutes: Number(e.target.value) || 45 })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Score (1–10)
              </label>
              <Input
                type="number"
                min={1}
                max={10}
                value={mDraft.score}
                onChange={(e) => setMDraft({ ...mDraft, score: Number(e.target.value) || 5 })}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Interview Type
            </label>
            <Input
              value={mDraft.type}
              onChange={(e) => setMDraft({ ...mDraft, type: e.target.value })}
              placeholder="DSA / React Machine Coding / System Design / HR"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Questions Asked
            </label>
            <Textarea
              rows={2}
              value={mDraft.questionsAsked}
              onChange={(e) => setMDraft({ ...mDraft, questionsAsked: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Feedback</label>
            <Textarea
              rows={2}
              value={mDraft.feedback}
              onChange={(e) => setMDraft({ ...mDraft, feedback: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Weak Topics
              </label>
              <Input
                value={mDraft.weakTopics}
                onChange={(e) => setMDraft({ ...mDraft, weakTopics: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Improvement Actions
              </label>
              <Input
                value={mDraft.improvementActions}
                onChange={(e) => setMDraft({ ...mDraft, improvementActions: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setMockModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Mock Interview</Button>
          </div>
        </form>
      </Modal>

      {/* Machine Coding Detail Modal */}
      <Modal
        open={Boolean(mcDraft)}
        onClose={() => setMcDraft(null)}
        title={mcDraft?.title ?? 'Machine Coding'}
      >
        {mcDraft && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">
                  Actual Minutes
                </label>
                <Input
                  type="number"
                  min={0}
                  value={mcDraft.actualMinutes}
                  onChange={(e) =>
                    setMcDraft({ ...mcDraft, actualMinutes: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">
                  Repo / Sandbox URL
                </label>
                <Input
                  value={mcDraft.repoUrl}
                  onChange={(e) => setMcDraft({ ...mcDraft, repoUrl: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Notes</label>
              <Textarea
                value={mcDraft.notes}
                onChange={(e) => setMcDraft({ ...mcDraft, notes: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setMcDraft(null)}>
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  await interviewRepository.saveMachineCoding(mcDraft);
                  setMcDraft(null);
                  addToast({ title: 'Challenge updated', variant: 'success' });
                }}
              >
                Save
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
