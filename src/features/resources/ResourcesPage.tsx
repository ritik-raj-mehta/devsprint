import { useMemo, useState } from 'react';
import { Bookmark, BookOpen, Edit3, ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import { useResources } from '@/hooks/useAppData';
import { resourceRepository } from '@/repositories';
import { useAppStore } from '@/stores/appStore';
import type { LearningResource } from '@/types';
import { createId } from '@/utils/cn';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui';

export function ResourcesPage() {
  const resources = useResources();
  const { addToast } = useAppStore();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<LearningResource>({
    id: '',
    title: '',
    url: '',
    category: 'Backend',
    description: '',
    bookmarked: false,
    isSeeded: false,
    createdAt: '',
    updatedAt: '',
  });

  const categories = useMemo(
    () => Array.from(new Set(resources.map((r) => r.category))).sort(),
    [resources]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resources
      .filter((r) => {
        if (catFilter !== 'all' && r.category !== catFilter) return false;
        if (onlyBookmarked && !r.bookmarked) return false;
        if (
          q &&
          !r.title.toLowerCase().includes(q) &&
          !r.description.toLowerCase().includes(q) &&
          !r.category.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.bookmarked) - Number(a.bookmarked) || a.title.localeCompare(b.title));
  }, [resources, catFilter, onlyBookmarked, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim() || !draft.url.trim()) return;
    const now = new Date().toISOString();
    await resourceRepository.save({
      ...draft,
      id: draft.id || createId('res'),
      title: draft.title.trim(),
      url: draft.url.trim(),
      createdAt: draft.createdAt || now,
      updatedAt: now,
    });
    setModalOpen(false);
    addToast({ title: 'Resource saved', variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Resources Library"
        subtitle="Curated reference docs, Striver A2Z, MDN, JavaScript.info, Namaste JS, Gate Smashers, Knowledge Gate & your bookmarks."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setDraft({
                id: '',
                title: '',
                url: '',
                category: 'Frontend',
                description: '',
                bookmarked: false,
                isSeeded: false,
                createdAt: '',
                updatedAt: '',
              });
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>Add Resource</span>
          </Button>
        }
      />

      <Card className="p-3 sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search resources..."
              className="pl-9"
            />
          </div>
          <Select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            aria-label="Filter resources by category"
            className="sm:w-48"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Button
            variant={onlyBookmarked ? 'primary' : 'outline'}
            onClick={() => setOnlyBookmarked((v) => !v)}
          >
            <Bookmark className="h-4 w-4" />
            <span>Bookmarked</span>
          </Button>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No resources match your filters"
          description="Try clearing search or add a custom study link."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((res) => (
            <Card key={res.id} className="p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="accent">{res.category}</Badge>
                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() =>
                        resourceRepository.save({ ...res, bookmarked: !res.bookmarked })
                      }
                      aria-label="Bookmark resource"
                    >
                      <Bookmark
                        className={`h-4 w-4 ${
                          res.bookmarked ? 'fill-amber-500 text-amber-500' : ''
                        }`}
                      />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setDraft({ ...res });
                        setModalOpen(true);
                      }}
                      aria-label="Edit resource"
                    >
                      <Edit3 className="h-4 w-4" />
                    </Button>
                    {!res.isSeeded && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => resourceRepository.delete(res.id)}
                        aria-label="Delete resource"
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    )}
                  </div>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-text-primary">{res.title}</h3>
                <p className="mt-1 text-xs text-text-secondary leading-relaxed">
                  {res.description}
                </p>
              </div>

              <a
                href={res.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline truncate"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{res.url}</span>
              </a>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={draft.id ? 'Edit Learning Resource' : 'Add Learning Resource'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Title *</label>
            <Input
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">URL *</label>
            <Input
              type="url"
              value={draft.url}
              onChange={(e) => setDraft({ ...draft, url: e.target.value })}
              placeholder="https://..."
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Category</label>
            <Input
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Description
            </label>
            <Textarea
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Resource</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
