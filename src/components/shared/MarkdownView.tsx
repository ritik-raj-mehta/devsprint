import { useMemo } from 'react';
import DOMPurify from 'dompurify';
import { marked } from 'marked';

export function MarkdownView({ content }: { content: string }) {
  const safeHtml = useMemo(() => {
    if (!content.trim()) return '<p class="text-text-muted italic">No content yet.</p>';
    const raw = marked.parse(content, { async: false }) as string;
    return DOMPurify.sanitize(raw, {
      ALLOWED_TAGS: [
        'h1',
        'h2',
        'h3',
        'h4',
        'p',
        'ul',
        'ol',
        'li',
        'strong',
        'em',
        'code',
        'pre',
        'blockquote',
        'a',
        'br',
        'hr',
      ],
      ALLOWED_ATTR: ['href', 'target', 'rel'],
    });
  }, [content]);

  return (
    <div
      className="markdown-body text-sm"
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
