'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useOrgRole } from '@/lib/use-org-role';
import { Trash2 } from 'lucide-react';

type CommentRow = {
  id: string;
  author_id?: string | null;
  author_name: string;
  author_email?: string | null;
  content: string;
  created_at: string;
};

export default function CommentsSection({ entityType, entityId }: { entityType: 'test_case' | 'defect'; entityId: string }) {
  const { tx, locale } = useTranslation();
  const { canWrite } = useOrgRole();
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');
  const [commentToDelete, setCommentToDelete] = useState<CommentRow | null>(null);
  const [deletingComment, setDeletingComment] = useState(false);

  const load = useCallback(() => {
    fetch(`/api/comments?entity_type=${entityType}&entity_id=${entityId}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => { setComments(d.comments || []); setCurrentUserId(d.current_user_id || ''); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [entityType, entityId]);

  useEffect(() => { load(); }, [load]);

  const addComment = async () => {
    if (!canWrite || !text.trim() || saving) return;
    setError('');
    setSaving(true);
    const res = await fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity_type: entityType, entity_id: entityId, content: text.trim() }),
    });
    const d = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) { setError(d.error || 'Failed to add comment'); return; }
    setText('');
    load();
  };

  const deleteComment = async () => {
    if (!canWrite) return;
    if (!commentToDelete || deletingComment) return;
    setError('');
    setDeletingComment(true);
    const res = await fetch(`/api/comments?id=${commentToDelete.id}`, { method: 'DELETE' });
    const d = await res.json().catch(() => ({}));
    setDeletingComment(false);
    if (!res.ok) { setError(d.error || 'Failed to delete comment'); return; }
    setCommentToDelete(null);
    load();
  };

  return (
    <div className="mt-6 bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md p-4">
      <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">{tx('Comments (')}{comments.length})</h3>

      {loading ? (
        <p className="text-xs text-slate-500">{tx('Loading comments...')}</p>
      ) : comments.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">{(canWrite ? tx('No comments yet. Be the first to comment.') : tx('No comments yet.'))}</p>
      ) : (
        <div className="space-y-3 mb-4">
          {comments.map((c) => (
            <div key={c.id} className="border-b border-[#eef2f7] dark:border-[#28374d] pb-3 last:border-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{c.author_name}</span>
                <span className="text-xs text-slate-400">{new Date(c.created_at).toLocaleString(locale === 'fi' ? 'fi-FI' : 'en-US')}</span>
                {canWrite && (c.author_id && c.author_id === currentUserId) && (
                  <button type="button" aria-label={tx('Delete comment')} title={tx('Delete comment')} onClick={() => setCommentToDelete(c)} className="ml-auto inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 whitespace-pre-wrap">{c.content}</p>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-xs text-red-600 mb-2">{tx(error)}</p>}
      {canWrite && (
        <>
          <AutoGrowTextarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={tx('Add a comment...')}
        rows={3}
        className="w-full border border-[#d8dee4] dark:border-[#28374d] rounded font-normal px-3 py-2 text-sm bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-[#276fbf] resize-none"
      />
      <button
        type="button"
        onClick={addComment}
        disabled={!text.trim() || saving}
        className="mt-2 bg-[#667eea] hover:bg-[#5a6fd6] disabled:opacity-50 text-white text-xs font-semibold px-3 py-2 rounded lg:text-[0.8125rem] lg:leading-5 lg:tracking-normal lg:font-normal"
      >
        {saving ? tx('Posting...') : tx('Add Comment')}
          </button>
        </>
      )}
      <ConfirmDialog open={!!commentToDelete} title={tx('Delete this comment?')} message={tx('This will permanently delete your comment. This cannot be undone.')} confirmLabel={tx('Delete comment')} deleting={deletingComment} onConfirm={deleteComment} onCancel={() => setCommentToDelete(null)} />
    </div>
  );
}