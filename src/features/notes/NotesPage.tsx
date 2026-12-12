import { useEffect, useMemo, useState } from 'react';
import { Download, Eye, FileText, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { NOTE_CATEGORIES } from '@/constants';
import {
  useDsaProblems,
  useNotes,
  useProjects,
  useSettings,
  useTasks,
} from '@/hooks/useAppData';
import { notesRepository } from '@/repositories';
import { useAppStore } from '@/stores/appStore';
import type { NoteCategory, NoteRecord } from '@/types';
import { createId } from '@/utils/cn';
import { formatDateDisplay } from '@/utils/date';
import { exportNoteMarkdown } from '@/utils/export';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui';
import { MarkdownView } from '@/components/shared/MarkdownView';

export function NotesPage() {
  const settings = useSettings();
  const notes = useNotes();
  const tasks = useTasks();
  const dsaProblems = useDsaProblems();
  const projects = useProjects();
  const { addToast } = useAppStore();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<NoteCategory | 'all'>('all');
  const [previewMode, setPreviewMode] = useState(false);

  const [draft, setDraft] = useState<NoteRecord | null>(null);
  const [tagsInput, setTagsInput] = useState('');

  const sortedNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...notes]
      .filter((n) => {
        if (catFilter !== 'all' && n.category !== catFilter) return false;
        if (
          q &&
          !n.title.toLowerCase().includes(q) &&
          !n.content.toLowerCase().includes(q) &&
          !n.tags.some((t) => t.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, catFilter, search]);

  useEffect(() => {
    if (!selectedId && sortedNotes.length > 0) {
      const first = sortedNotes[0];
      setSelectedId(first.id);
      setDraft(first);
      setTagsInput(first.tags.join(', '));
    }
  }, [selectedId, sortedNotes]);

  const selectNote = (note: NoteRecord) => {
    setSelectedId(note.id);
    setDraft(note);
    setTagsInput(note.tags.join(', '));
  };

  // Debounced autosave when draft changes
  useEffect(() => {
    if (!draft) return;
    const handle = setTimeout(() => {
      void notesRepository.save(draft);
    }, 350);
    return () => clearTimeout(handle);
  }, [draft]);

  const createNewNote = async () => {
    const now = new Date().toISOString();
    const note: NoteRecord = {
      id: createId('note'),
      title: 'Untitled Study Note',
      content: '## Key Takeaways\n\n- ',
      category: 'General',
      tags: [],
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };
    await notesRepository.save(note);
    setSelectedId(note.id);
    setDraft(note);
    setTagsInput('');
    setPreviewMode(false);
    addToast({ title: 'New note created', variant: 'success' });
  };

  const handleDeleteNote = async (id: string) => {
    await notesRepository.delete(id);
    if (selectedId === id) {
      setSelectedId(null);
      setDraft(null);
    }
    addToast({ title: 'Note deleted', variant: 'warning' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Personal Markdown Notes"
        subtitle="Autosaving notes with sanitized Markdown rendering, tags, pinning, and roadmap/DSA/project linking."
        actions={
          <Button size="sm" onClick={createNewNote}>
            <Plus className="h-4 w-4" />
            <span>New Note</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Sidebar List */}
        <Card className="p-3 lg:col-span-4 space-y-3">
          <div className="space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, tags, content..."
                className="pl-9"
              />
            </div>
            <Select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as NoteCategory | 'all')}
              aria-label="Filter notes by category"
            >
              <option value="all">All Categories</option>
              {NOTE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5 max-h-[520px] overflow-y-auto">
            {sortedNotes.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                title="No notes yet"
                description="Create notes for JS closures, React internals, System Design, or C++ patterns."
                action={
                  <Button size="sm" onClick={createNewNote}>
                    Create Note
                  </Button>
                }
              />
            ) : (
              sortedNotes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => selectNote(n)}
                  className={`w-full rounded-lg border p-2.5 text-left transition-colors ${
                    selectedId === n.id
                      ? 'border-accent bg-accent-soft/50'
                      : 'border-border bg-bg hover:bg-bg-elevated/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-sm font-medium text-text-primary">{n.title}</span>
                    {n.pinned && <Pin className="h-3.5 w-3.5 text-amber-500 shrink-0" />}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-text-muted">
                    <span>{n.category}</span>
                    <span>{formatDateDisplay(n.updatedAt.slice(0, 10), settings.dateFormat)}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>

        {/* Editor / Preview */}
        <Card className="p-4 sm:p-5 lg:col-span-8">
          {!draft ? (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              title="Select or create a note"
              description="Your notes automatically persist offline in IndexedDB as you type."
              action={
                <Button onClick={createNewNote}>
                  <Plus className="h-4 w-4" />
                  Create Note
                </Button>
              }
            />
          ) : (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-text-muted">
                  <Badge variant="outline">Autosaved</Badge>
                  <span>
                    Updated {formatDateDisplay(draft.updatedAt.slice(0, 10), settings.dateFormat)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    size="sm"
                    variant={draft.pinned ? 'primary' : 'outline'}
                    onClick={() => setDraft({ ...draft, pinned: !draft.pinned })}
                  >
                    <Pin className="h-3.5 w-3.5" />
                    <span>{draft.pinned ? 'Pinned' : 'Pin'}</span>
                  </Button>
                  <Button
                    size="sm"
                    variant={previewMode ? 'primary' : 'outline'}
                    onClick={() => setPreviewMode((p) => !p)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{previewMode ? 'Edit' : 'Preview'}</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => exportNoteMarkdown(draft)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export .md</span>
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDeleteNote(draft.id)}
                    aria-label="Delete note"
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </div>

              <Input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="text-base font-semibold"
                placeholder="Note title..."
              />

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Select
                  value={draft.category}
                  onChange={(e) =>
                    setDraft({ ...draft, category: e.target.value as NoteCategory })
                  }
                  aria-label="Note category"
                >
                  {NOTE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
                <Input
                  value={tagsInput}
                  onChange={(e) => {
                    setTagsInput(e.target.value);
                    const tags = e.target.value
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean);
                    setDraft({ ...draft, tags });
                  }}
                  placeholder="Tags (comma separated, e.g. closures, interview)"
                />
              </div>

              {/* Entity links */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <Select
                  value={draft.linkedTaskId ?? ''}
                  onChange={(e) =>
                    setDraft({ ...draft, linkedTaskId: e.target.value || undefined })
                  }
                  aria-label="Link roadmap task"
                >
                  <option value="">Link Roadmap Task (none)</option>
                  {tasks.slice(0, 112).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.dayNumber ? `D${t.dayNumber}: ` : ''}
                      {t.title}
                    </option>
                  ))}
                </Select>

                <Select
                  value={draft.linkedDsaProblemId ?? ''}
                  onChange={(e) =>
                    setDraft({ ...draft, linkedDsaProblemId: e.target.value || undefined })
                  }
                  aria-label="Link DSA problem"
                >
                  <option value="">Link DSA Problem (none)</option>
                  {dsaProblems.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </Select>

                <Select
                  value={draft.linkedProjectId ?? ''}
                  onChange={(e) =>
                    setDraft({ ...draft, linkedProjectId: e.target.value || undefined })
                  }
                  aria-label="Link project"
                >
                  <option value="">Link Project (none)</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </div>

              {previewMode ? (
                <div className="min-h-[300px] rounded-lg border border-border bg-bg p-4">
                  <MarkdownView content={draft.content} />
                </div>
              ) : (
                <Textarea
                  rows={14}
                  value={draft.content}
                  onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                  placeholder="Write Markdown notes here (# headings, `code`, lists, links)..."
                  className="font-mono text-xs leading-relaxed"
                />
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
