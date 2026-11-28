import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/supabaseClient';
import { Button, ModuleCard } from "@ecosystem/design-system/components";

interface NotesModuleProps {
  module?: any;
  onHide?: () => void;
  className?: string;
}

export default function NotesModule({ module, onHide, className }: NotesModuleProps) {
  const [notes, setNotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', content: '' });
  const [saving, setSaving] = useState(false);

  const fetchNotes = async () => {
    setLoading(true);
    setError(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError('Not authenticated');
      setLoading(false);
      return;
    }
    const { data, error: fetchError } = await supabase
      .from('notes')
      .select('*')
      .eq('client_id', user.id)
      .order('created_at', { ascending: false });
    if (fetchError) {
      setError(fetchError.message);
    } else {
      setNotes(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError('Not authenticated');
      setSaving(false);
      return;
    }
    const { error: insertError } = await supabase
      .from('notes')
      .insert({ client_id: user.id, title: form.title, content: form.content });
    if (insertError) {
      setError(insertError.message);
    } else {
      setForm({ title: '', content: '' });
      fetchNotes();
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this note?')) return;
    const { error: deleteError } = await supabase.from('notes').delete().eq('id', id);
    if (deleteError) {
      setError(deleteError.message);
    } else {
      fetchNotes();
    }
  };

  return (
    <ModuleCard title="Notes">
      <div style={{ padding: '0 clamp(8px, 3vw, 24px)' }}>
        <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 24, alignItems: 'end' }}>
          <input
            placeholder="Title"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            required
            style={{ background: "var(--color-input-bg)", border: "1px solid var(--color-input-border)", color: "var(--color-input-text)", borderRadius: 8, padding: 8, fontSize: 15, outline: 'none' }}
          />
          <input
            placeholder="Content"
            value={form.content}
            onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
            style={{ background: "var(--color-input-bg)", border: "1px solid var(--color-input-border)", color: "var(--color-input-text)", borderRadius: 8, padding: 8, fontSize: 15, outline: 'none' }}
          />
          <Button type="submit" loading={saving} disabled={saving}>Add Note</Button>
        </form>
        {error && <div style={{ color: 'var(--color-error-text)', marginBottom: 16 }}>{error}</div>}
        {loading ? (
          <div>Loading notes...</div>
        ) : notes.length === 0 ? (
          <div>No notes yet.</div>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>
            {notes.map(note => (
              <li key={note.id} style={{ background: 'var(--color-input-bg)', border: '1px solid var(--color-input-border)', borderRadius: 8, padding: 12, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--color-input-text)' }}>{note.title}</div>
                  {note.content && <div style={{ color: 'var(--color-text-secondary, #888)', fontSize: 14 }}>{note.content}</div>}
                  <div style={{ color: 'var(--color-text-secondary, #888)', fontSize: 12 }}>{new Date(note.created_at).toLocaleString()}</div>
                </div>
                <button type="button" onClick={() => handleDelete(note.id)} style={{ background: 'var(--color-accent)', color: '#fff', border: '1px solid var(--color-accent)', borderRadius: 8, minWidth: 70, fontSize: 14 }}>Delete</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </ModuleCard>
  );
}
