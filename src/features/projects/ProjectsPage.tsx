import { useMemo, useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  FolderGit2,
  GitBranch,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import { useProjects, useProjectTasks, useSettings } from '@/hooks/useAppData';
import { projectRepository } from '@/repositories';
import { useAppStore } from '@/stores/appStore';
import type { ProjectRecord, ProjectTask, ProjectTaskStage, TaskPriority } from '@/types';
import { createId } from '@/utils/cn';
import { formatDateDisplay } from '@/utils/date';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  Textarea,
} from '@/components/ui';

const STAGES: { key: ProjectTaskStage; label: string }[] = [
  { key: 'backlog', label: 'Backlog' },
  { key: 'todo', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'review', label: 'Review' },
  { key: 'done', label: 'Done' },
];

export function ProjectsPage() {
  const settings = useSettings();
  const projects = useProjects();
  const projectTasks = useProjectTasks();
  const { addToast } = useAppStore();

  const [selectedProjectId, setSelectedProjectId] = useState<string>('proj-cooktrack');
  const [viewTab, setViewTab] = useState<'checklist' | 'kanban' | 'overview'>('checklist');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const [newProjOpen, setNewProjOpen] = useState(false);
  const [projName, setProjName] = useState('');
  const [projTagline, setProjTagline] = useState('');
  const [projStack, setProjStack] = useState('');
  const [projDeadline, setProjDeadline] = useState('2027-04-04');

  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskKind, setTaskKind] = useState<ProjectTask['kind']>('task');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskEstHours, setTaskEstHours] = useState(2);
  const [taskWeek, setTaskWeek] = useState<number>(9);
  const [taskDesc, setTaskDesc] = useState('');

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? projects[0],
    [projects, selectedProjectId]
  );

  const tasksForProject = useMemo(
    () => projectTasks.filter((t) => t.projectId === activeProject?.id),
    [projectTasks, activeProject]
  );

  const milestones = tasksForProject.filter((t) => t.kind === 'milestone');
  const featuresAndTasks = tasksForProject.filter((t) => t.kind !== 'milestone');
  const doneCount = tasksForProject.filter((t) => t.completed || t.stage === 'done').length;
  const projectPct = tasksForProject.length
    ? Math.round((doneCount / tasksForProject.length) * 100)
    : 0;

  const toggleProjectTask = async (task: ProjectTask) => {
    const nextCompleted = !task.completed;
    await projectRepository.saveTask({
      ...task,
      completed: nextCompleted,
      stage: nextCompleted ? 'done' : task.stage === 'done' ? 'todo' : task.stage,
    });
  };

  const moveStage = async (task: ProjectTask, stage: ProjectTaskStage) => {
    await projectRepository.saveTask({
      ...task,
      stage,
      completed: stage === 'done',
    });
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    const now = new Date().toISOString();
    const record: ProjectRecord = {
      id: createId('proj'),
      name: projName.trim(),
      tagline: projTagline.trim() || 'Custom Portfolio Project',
      description: '',
      status: 'active',
      isOptional: false,
      enabled: true,
      startWeek: 1,
      endWeek: 16,
      techStack: projStack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      githubUrl: '',
      liveUrl: '',
      notes: '',
      deadline: projDeadline,
      createdAt: now,
      updatedAt: now,
    };
    await projectRepository.saveProject(record);
    setSelectedProjectId(record.id);
    setProjName('');
    setProjTagline('');
    setProjStack('');
    setNewProjOpen(false);
    addToast({ title: 'Project created', variant: 'success' });
  };

  const handleCreateProjectTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !taskTitle.trim()) return;
    const now = new Date().toISOString();
    await projectRepository.saveTask({
      id: createId('pt'),
      projectId: activeProject.id,
      title: taskTitle.trim(),
      description: taskDesc.trim(),
      kind: taskKind,
      stage: 'todo',
      priority: taskPriority,
      weekNumber: taskWeek,
      estimatedHours: taskEstHours,
      actualHours: 0,
      dependencies: [],
      completed: false,
      createdAt: now,
      updatedAt: now,
    });
    setTaskTitle('');
    setTaskDesc('');
    setNewTaskOpen(false);
    addToast({ title: 'Project item added', variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portfolio Projects Tracker"
        subtitle="Cook Track (MERN hardening), TaskForge (Flagship SaaS), PulseAPI (Optional) & custom builds"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setNewProjOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>New Project</span>
            </Button>
            {activeProject && (
              <Button size="sm" onClick={() => setNewTaskOpen(true)}>
                <Plus className="h-4 w-4" />
                <span>Add Milestone / Task</span>
              </Button>
            )}
          </>
        }
      />

      {/* Project Selector Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => {
          const list = projectTasks.filter((t) => t.projectId === p.id);
          const done = list.filter((t) => t.completed || t.stage === 'done').length;
          const pct = list.length ? Math.round((done / list.length) * 100) : 0;
          const selected = p.id === activeProject?.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedProjectId(p.id)}
              className={`rounded-xl border p-4 text-left transition-colors ${
                selected
                  ? 'border-accent bg-accent-soft/40'
                  : 'border-border bg-bg-surface hover:bg-bg-elevated/50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FolderGit2 className="h-4 w-4 text-accent shrink-0" />
                    <span className="font-semibold text-sm text-text-primary truncate">
                      {p.name}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-text-secondary truncate">{p.tagline}</p>
                </div>
                <Badge
                  variant={
                    !p.enabled ? 'default' : p.status === 'completed' ? 'success' : 'accent'
                  }
                >
                  {!p.enabled ? 'Optional (Off)' : `W${p.startWeek}–W${p.endWeek}`}
                </Badge>
              </div>
              <div className="mt-3 space-y-1">
                <div className="flex justify-between text-xs text-text-muted">
                  <span>
                    {done}/{list.length} items
                  </span>
                  <span className="tabular-nums">{pct}%</span>
                </div>
                <ProgressBar value={pct} colorClass={pct === 100 ? 'bg-emerald-500' : 'bg-accent'} />
              </div>
            </button>
          );
        })}
      </div>

      {activeProject && (
        <div className="space-y-4">
          {/* Active Project Header & Tabs */}
          <Card className="p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-text-primary">{activeProject.name}</h2>
                  <Badge variant="outline">
                    Deadline: {formatDateDisplay(activeProject.deadline, settings.dateFormat)}
                  </Badge>
                  {activeProject.isOptional && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        projectRepository.saveProject({
                          ...activeProject,
                          enabled: !activeProject.enabled,
                          status: !activeProject.enabled ? 'active' : 'optional',
                        })
                      }
                    >
                      {activeProject.enabled ? 'Disable Optional Project' : 'Enable Project'}
                    </Button>
                  )}
                </div>
                <p className="mt-1 text-xs text-text-secondary">{activeProject.description}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeProject.techStack.map((tech) => (
                    <Badge key={tech} variant="default">
                      {tech}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeProject.githubUrl && (
                  <a href={activeProject.githubUrl} target="_blank" rel="noreferrer">
                    <Button size="sm" variant="outline">
                      <GitBranch className="h-3.5 w-3.5" />
                      GitHub
                    </Button>
                  </a>
                )}
                {activeProject.liveUrl && (
                  <a href={activeProject.liveUrl} target="_blank" rel="noreferrer">
                    <Button size="sm" variant="outline">
                      <ExternalLink className="h-3.5 w-3.5" />
                      Live
                    </Button>
                  </a>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
              <Button
                size="sm"
                variant={viewTab === 'checklist' ? 'primary' : 'outline'}
                onClick={() => setViewTab('checklist')}
              >
                <CheckSquare className="h-3.5 w-3.5" />
                Milestones & Checklist ({projectPct}%)
              </Button>
              <Button
                size="sm"
                variant={viewTab === 'kanban' ? 'primary' : 'outline'}
                onClick={() => setViewTab('kanban')}
              >
                <Layers className="h-3.5 w-3.5" />
                Kanban Board
              </Button>
              <Button
                size="sm"
                variant={viewTab === 'overview' ? 'primary' : 'outline'}
                onClick={() => setViewTab('overview')}
              >
                Links, Notes & Config
              </Button>
            </div>
          </Card>

          {/* CHECKLIST & MILESTONES */}
          {viewTab === 'checklist' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {milestones.length > 0 && (
                <Card className="lg:col-span-5">
                  <CardHeader>
                    <CardTitle>Milestones ({milestones.filter((m) => m.completed).length}/{milestones.length})</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {milestones.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-start justify-between gap-2 rounded-lg border border-border bg-bg p-3 text-xs"
                      >
                        <label className="flex items-start gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={m.completed}
                            onChange={() => toggleProjectTask(m)}
                            className="mt-0.5 h-4 w-4 accent-emerald-500 shrink-0"
                          />
                          <div>
                            <span
                              className={`font-semibold block ${
                                m.completed ? 'line-through text-text-muted' : 'text-text-primary'
                              }`}
                            >
                              {m.title}
                            </span>
                            <span className="text-[11px] text-text-muted">
                              {m.weekNumber ? `Week ${m.weekNumber} · ` : ''}Est {m.estimatedHours}h
                            </span>
                          </div>
                        </label>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => projectRepository.deleteTask(m.id)}
                          aria-label="Delete milestone"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              <Card className={milestones.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'}>
                <CardHeader>
                  <CardTitle>
                    Feature & Engineering Checklist (
                    {featuresAndTasks.filter((t) => t.completed).length}/{featuresAndTasks.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {featuresAndTasks.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-bg p-3 text-xs"
                    >
                      <label className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={t.completed}
                          onChange={() => toggleProjectTask(t)}
                          className="h-4 w-4 accent-emerald-500 shrink-0"
                        />
                        <div className="min-w-0">
                          <span
                            className={`font-medium block truncate ${
                              t.completed ? 'line-through text-text-muted' : 'text-text-primary'
                            }`}
                          >
                            {t.title}
                          </span>
                          <span className="text-[11px] text-text-muted">
                            {t.kind} · {t.priority} · Est {t.estimatedHours}h · Stage:{' '}
                            {t.stage.replace('_', ' ')}
                          </span>
                        </div>
                      </label>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => projectRepository.deleteTask(t.id)}
                        aria-label="Delete task"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

          {/* KANBAN BOARD */}
          {viewTab === 'kanban' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5">
              {STAGES.map((col) => {
                const colItems = tasksForProject.filter((t) => t.stage === col.key);
                return (
                  <Card
                    key={col.key}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={async () => {
                      if (!draggedTaskId) return;
                      const found = tasksForProject.find((t) => t.id === draggedTaskId);
                      if (found) await moveStage(found, col.key);
                      setDraggedTaskId(null);
                    }}
                    className="p-3 min-h-[240px] flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between border-b border-border pb-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                        {col.label}
                      </span>
                      <Badge variant="outline">{colItems.length}</Badge>
                    </div>
                    <div className="space-y-2 flex-1">
                      {colItems.map((item) => (
                        <div
                          key={item.id}
                          draggable
                          onDragStart={() => setDraggedTaskId(item.id)}
                          className="rounded-lg border border-border bg-bg p-2.5 text-xs space-y-2 cursor-grab active:cursor-grabbing"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <Badge variant={item.priority === 'critical' ? 'danger' : 'outline'}>
                              {item.priority}
                            </Badge>
                            <span className="text-[10px] text-text-muted">
                              {item.estimatedHours}h
                            </span>
                          </div>
                          <p className="font-medium text-text-primary">{item.title}</p>
                          <Select
                            value={item.stage}
                            onChange={(e) =>
                              moveStage(item, e.target.value as ProjectTaskStage)
                            }
                            aria-label={`Move ${item.title} stage`}
                            className="h-7 text-[11px] px-2"
                          >
                            {STAGES.map((s) => (
                              <option key={s.key} value={s.key}>
                                {s.label}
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
          )}

          {/* OVERVIEW / REPO / NOTES */}
          {viewTab === 'overview' && (
            <Card className="p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-text-secondary">
                    GitHub Repository URL
                  </label>
                  <Input
                    value={activeProject.githubUrl}
                    onChange={(e) =>
                      projectRepository.saveProject({
                        ...activeProject,
                        githubUrl: e.target.value,
                      })
                    }
                    placeholder="https://github.com/username/repo"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-text-secondary">
                    Live Deployment URL
                  </label>
                  <Input
                    value={activeProject.liveUrl}
                    onChange={(e) =>
                      projectRepository.saveProject({
                        ...activeProject,
                        liveUrl: e.target.value,
                      })
                    }
                    placeholder="https://..."
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-text-secondary">
                    Target Deadline
                  </label>
                  <Input
                    type="date"
                    value={activeProject.deadline}
                    onChange={(e) =>
                      projectRepository.saveProject({
                        ...activeProject,
                        deadline: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">
                  Architecture & Project Notes
                </label>
                <Textarea
                  rows={5}
                  value={activeProject.notes}
                  onChange={(e) =>
                    projectRepository.saveProject({
                      ...activeProject,
                      notes: e.target.value,
                    })
                  }
                  placeholder="Demo credentials, deployment commands, architecture trade-offs..."
                />
              </div>
            </Card>
          )}
        </div>
      )}

      {/* New Project Modal */}
      <Modal open={newProjOpen} onClose={() => setNewProjOpen(false)} title="Create Custom Project">
        <form onSubmit={handleCreateProject} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Project Name *
            </label>
            <Input value={projName} onChange={(e) => setProjName(e.target.value)} required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Tagline</label>
            <Input
              value={projTagline}
              onChange={(e) => setProjTagline(e.target.value)}
              placeholder="Short summary..."
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Tech Stack (comma separated)
              </label>
              <Input
                value={projStack}
                onChange={(e) => setProjStack(e.target.value)}
                placeholder="React, Node.js, PostgreSQL"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Deadline</label>
              <Input
                type="date"
                value={projDeadline}
                onChange={(e) => setProjDeadline(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setNewProjOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Project</Button>
          </div>
        </form>
      </Modal>

      {/* Add Project Task / Milestone */}
      <Modal
        open={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
        title={`Add Item to ${activeProject?.name ?? 'Project'}`}
      >
        <form onSubmit={handleCreateProjectTask} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Title *</label>
            <Input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Type</label>
              <Select
                value={taskKind}
                onChange={(e) => setTaskKind(e.target.value as ProjectTask['kind'])}
              >
                <option value="task">Task</option>
                <option value="feature">Feature</option>
                <option value="milestone">Milestone</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Priority</label>
              <Select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Est Hours</label>
              <Input
                type="number"
                min={0.5}
                step={0.5}
                value={taskEstHours}
                onChange={(e) => setTaskEstHours(Number(e.target.value) || 1)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Week</label>
              <Input
                type="number"
                min={1}
                max={16}
                value={taskWeek}
                onChange={(e) => setTaskWeek(Number(e.target.value) || 1)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Description
            </label>
            <Textarea value={taskDesc} onChange={(e) => setTaskDesc(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setNewTaskOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Item</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
