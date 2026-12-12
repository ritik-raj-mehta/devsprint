import { useMemo, useState } from 'react';
import {
  Bell,
  Briefcase,
  Download,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { JOB_STATUSES, JOB_STRATEGY, TARGET_ROLES } from '@/constants';
import { useJobApplications, useSettings } from '@/hooks/useAppData';
import { jobRepository } from '@/repositories';
import { useAppStore } from '@/stores/appStore';
import type { JobApplication, JobStatus, WorkMode } from '@/types';
import { createId } from '@/utils/cn';
import { formatDateDisplay, getTodayInTimezone } from '@/utils/date';
import { exportJobApplicationsCsv } from '@/utils/export';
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
  Select,
  StatCard,
  Textarea,
} from '@/components/ui';

const EMPTY_JOB = (today: string): JobApplication => ({
  id: '',
  companyName: '',
  jobTitle: 'Full Stack Developer',
  jobUrl: '',
  location: '',
  workMode: 'Remote',
  expectedSalary: '',
  applicationDate: today,
  recruiterName: '',
  recruiterContact: '',
  interviewDate: '',
  followUpDate: '',
  notes: '',
  status: 'Applied',
  createdAt: '',
  updatedAt: '',
});

export function JobsPage() {
  const settings = useSettings();
  const jobs = useJobApplications();
  const { addToast } = useAppStore();
  const today = getTodayInTimezone(settings.timezone);

  const [view, setView] = useState<'list' | 'kanban'>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<JobStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'date' | 'company'>('updated');
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<JobApplication>(() => EMPTY_JOB(today));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs
      .filter((j) => {
        if (statusFilter !== 'all' && j.status !== statusFilter) return false;
        if (
          q &&
          !j.companyName.toLowerCase().includes(q) &&
          !j.jobTitle.toLowerCase().includes(q) &&
          !j.location.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'company') return a.companyName.localeCompare(b.companyName);
        if (sortBy === 'date') return b.applicationDate.localeCompare(a.applicationDate);
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [jobs, statusFilter, search, sortBy]);

  const submittedCount = jobs.filter((j) => j.status !== 'Saved').length;
  const activeInterviews = jobs.filter(
    (j) =>
      j.status === 'Recruiter Screening' ||
      j.status === 'Online Assessment' ||
      j.status === 'Technical Interview' ||
      j.status === 'HR Interview'
  ).length;
  const dueFollowUps = jobs.filter(
    (j) =>
      j.followUpDate &&
      j.followUpDate <= today &&
      j.status !== 'Rejected' &&
      j.status !== 'Withdrawn' &&
      j.status !== 'Offer'
  );
  const upcomingInterviews = jobs.filter((j) => j.interviewDate && j.interviewDate >= today);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.companyName.trim() || !draft.jobTitle.trim()) return;
    const now = new Date().toISOString();
    await jobRepository.save({
      ...draft,
      id: draft.id || createId('job'),
      companyName: draft.companyName.trim(),
      jobTitle: draft.jobTitle.trim(),
      createdAt: draft.createdAt || now,
      updatedAt: now,
    });
    setModalOpen(false);
    addToast({ title: 'Application saved', variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Application Tracker"
        subtitle={`Goal: ${settings.jobApplicationTarget}+ targeted SDE-1 / Full Stack applications (manual tracking only — no automated submissions)`}
        actions={
          <>
            <Button
              size="sm"
              variant={view === 'list' ? 'primary' : 'outline'}
              onClick={() => setView('list')}
            >
              Cards / Table
            </Button>
            <Button
              size="sm"
              variant={view === 'kanban' ? 'primary' : 'outline'}
              onClick={() => setView('kanban')}
            >
              Kanban
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => exportJobApplicationsCsv(jobs)}
              disabled={jobs.length === 0}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setDraft(EMPTY_JOB(today));
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>Add Application</span>
            </Button>
          </>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Submitted"
          value={`${submittedCount} / ${settings.jobApplicationTarget}`}
          progress={
            settings.jobApplicationTarget > 0
              ? (submittedCount / settings.jobApplicationTarget) * 100
              : 0
          }
          icon={<Briefcase className="h-4 w-4" />}
        />
        <StatCard
          label="Active Pipeline"
          value={activeInterviews}
          subtext="Screening, OA, Tech & HR"
          icon={<Briefcase className="h-4 w-4" />}
          accentClass="text-emerald-500"
        />
        <StatCard
          label="Upcoming Interviews"
          value={upcomingInterviews.length}
          icon={<Bell className="h-4 w-4" />}
          accentClass="text-accent"
        />
        <StatCard
          label="Follow-ups Due"
          value={dueFollowUps.length}
          icon={<Bell className="h-4 w-4" />}
          accentClass="text-amber-500"
        />
      </div>

      {/* Follow-ups & Strategy */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Follow-up Reminders & Upcoming Interviews</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {dueFollowUps.length === 0 && upcomingInterviews.length === 0 ? (
              <p className="text-text-secondary">
                No follow-ups due or upcoming interviews scheduled.
              </p>
            ) : (
              <>
                {upcomingInterviews.map((j) => (
                  <div
                    key={`int-${j.id}`}
                    className="flex items-center justify-between rounded-lg border border-accent/30 bg-accent-soft/40 p-2.5"
                  >
                    <span>
                      <strong>Interview:</strong> {j.companyName} ({j.jobTitle})
                    </span>
                    <Badge variant="accent">
                      {formatDateDisplay(j.interviewDate, settings.dateFormat)}
                    </Badge>
                  </div>
                ))}
                {dueFollowUps.map((j) => (
                  <div
                    key={`fu-${j.id}`}
                    className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5"
                  >
                    <span>
                      <strong>Follow-up due:</strong> {j.companyName} ({j.recruiterName || j.status})
                    </span>
                    <Badge variant="warning">
                      {formatDateDisplay(j.followUpDate, settings.dateFormat)}
                    </Badge>
                  </div>
                ))}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>4-Month Application Strategy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-xs">
            {JOB_STRATEGY.map((s) => (
              <div key={s.month} className="flex gap-2">
                <strong className="text-text-primary w-20 shrink-0">{s.month}:</strong>
                <span className="text-text-secondary">{s.target}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Search & Filter */}
      <Card className="p-3 sm:p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, role, location..."
              className="pl-9"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as JobStatus | 'all')}
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            {JOB_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'updated' | 'date' | 'company')}
            aria-label="Sort applications"
          >
            <option value="updated">Recently Updated</option>
            <option value="date">Application Date</option>
            <option value="company">Company Name</option>
          </Select>
        </div>
      </Card>

      {/* LIST / CARDS VIEW */}
      {view === 'list' &&
        (filtered.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="h-6 w-6" />}
            title="No job applications tracked yet"
            description="Add target companies, roles, recruiter contacts, interview dates, and follow-ups."
            action={
              <Button
                onClick={() => {
                  setDraft(EMPTY_JOB(today));
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add First Application
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filtered.map((j) => (
              <Card key={j.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={
                          j.status === 'Offer'
                            ? 'success'
                            : j.status === 'Rejected' || j.status === 'Withdrawn'
                              ? 'danger'
                              : 'accent'
                        }
                      >
                        {j.status}
                      </Badge>
                      <Badge variant="outline">{j.workMode}</Badge>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-text-primary">
                      {j.companyName} — {j.jobTitle}
                    </h3>
                    <p className="text-xs text-text-muted">
                      {j.location || 'Location N/A'}
                      {j.expectedSalary ? ` · ${j.expectedSalary}` : ''}
                      {j.applicationDate
                        ? ` · Applied ${formatDateDisplay(j.applicationDate, settings.dateFormat)}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {j.jobUrl && (
                      <a href={j.jobUrl} target="_blank" rel="noreferrer">
                        <Button size="icon" variant="ghost" aria-label="Open job link">
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </a>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setDraft({ ...j });
                        setModalOpen(true);
                      }}
                      aria-label="Edit application"
                    >
                      <Edit3 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => jobRepository.delete(j.id)}
                      aria-label="Delete application"
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <Select
                    value={j.status}
                    onChange={(e) =>
                      jobRepository.save({ ...j, status: e.target.value as JobStatus })
                    }
                    aria-label={`Status for ${j.companyName}`}
                    className="h-8 text-xs w-48"
                  >
                    {JOB_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                  {j.followUpDate && (
                    <span className="text-[11px] text-text-muted">
                      Follow-up: {formatDateDisplay(j.followUpDate, settings.dateFormat)}
                    </span>
                  )}
                </div>
              </Card>
            ))}
          </div>
        ))}

      {/* KANBAN VIEW */}
      {view === 'kanban' && (
        <div className="overflow-x-auto pb-2">
          <div className="inline-flex gap-3 min-w-max">
            {JOB_STATUSES.map((status) => {
              const items = filtered.filter((j) => j.status === status);
              return (
                <Card key={status} className="w-64 p-3 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <span className="text-xs font-semibold text-text-primary">{status}</span>
                    <Badge variant="outline">{items.length}</Badge>
                  </div>
                  <div className="space-y-2">
                    {items.map((j) => (
                      <div
                        key={j.id}
                        className="rounded-lg border border-border bg-bg p-2.5 text-xs space-y-1.5"
                      >
                        <p className="font-semibold text-text-primary">{j.companyName}</p>
                        <p className="text-text-secondary">{j.jobTitle}</p>
                        <Select
                          value={j.status}
                          onChange={(e) =>
                            jobRepository.save({ ...j, status: e.target.value as JobStatus })
                          }
                          aria-label={`Move ${j.companyName} status`}
                          className="h-7 text-[11px] px-2"
                        >
                          {JOB_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </Select>
                      </div>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={draft.id ? 'Edit Job Application' : 'Add Job Application'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Company Name *
              </label>
              <Input
                value={draft.companyName}
                onChange={(e) => setDraft({ ...draft, companyName: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Job Title *
              </label>
              <Input
                value={draft.jobTitle}
                onChange={(e) => setDraft({ ...draft, jobTitle: e.target.value })}
                list="target-roles-list"
                required
              />
              <datalist id="target-roles-list">
                {TARGET_ROLES.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Status</label>
              <Select
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as JobStatus })}
              >
                {JOB_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Work Mode
              </label>
              <Select
                value={draft.workMode}
                onChange={(e) => setDraft({ ...draft, workMode: e.target.value as WorkMode })}
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Onsite">Onsite</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Location</label>
              <Input
                value={draft.location}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Job URL</label>
              <Input
                type="url"
                value={draft.jobUrl}
                onChange={(e) => setDraft({ ...draft, jobUrl: e.target.value })}
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Expected Salary / CTC
              </label>
              <Input
                value={draft.expectedSalary}
                onChange={(e) => setDraft({ ...draft, expectedSalary: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Application Date
              </label>
              <Input
                type="date"
                value={draft.applicationDate}
                onChange={(e) => setDraft({ ...draft, applicationDate: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Interview Date
              </label>
              <Input
                type="date"
                value={draft.interviewDate}
                onChange={(e) => setDraft({ ...draft, interviewDate: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Follow-up Date
              </label>
              <Input
                type="date"
                value={draft.followUpDate}
                onChange={(e) => setDraft({ ...draft, followUpDate: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Recruiter Name
              </label>
              <Input
                value={draft.recruiterName}
                onChange={(e) => setDraft({ ...draft, recruiterName: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Recruiter Contact
              </label>
              <Input
                value={draft.recruiterContact}
                onChange={(e) => setDraft({ ...draft, recruiterContact: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Notes</label>
            <Textarea
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Application</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
