import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/supabaseClient';
import { useDarkMode } from "@/providers/AppProviders";
import { Button, ModuleCard } from "@ecosystem/design-system/components";

interface PortfolioItem {
  id: string;
  client_id: string;
  title: string;
  description: string;
  image_url?: string;
  video_url?: string;
  link?: string;
  public?: boolean;
  created_at?: string;
  updated_at?: string;
}

interface PortfolioModuleProps {
  module?: any;
  onHide?: () => void;
}

export default function PortfolioModule({ module, onHide }: PortfolioModuleProps) {
  const { darkMode } = useDarkMode();
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<PortfolioItem>>({ public: true });
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [portfolioLink, setPortfolioLink] = useState<string | null>(null);
  const [linkLoading, setLinkLoading] = useState(false);

  // Fetch portfolio items from database
  const fetchPortfolioItems = async () => {
    setLoading(true);
    setError(null);
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      setError('Not authenticated');
      setLoading(false);
      return;
    }

    const { data: items, error: itemsError } = await supabase
      .from('portfolio_items')
      .select('*')
      .eq('client_id', user.id)
      .order('created_at', { ascending: false });

    if (itemsError) {
      setError('Failed to load portfolio items');
      setLoading(false);
      return;
    }

    setItems(items || []);
    setLoading(false);
  };

  // Check access and fetch items
  useEffect(() => {
    const checkAccess = async () => {
      setLoading(true);
      setError(null);
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        setError('Not authenticated');
        setHasAccess(false);
        setLoading(false);
        return;
      }
      const { data: modules, error: modulesError } = await supabase
        .from('client_modules')
        .select('module_id, enabled')
        .eq('client_id', user.id)
        .eq('module_id', '83078d2e-6d2e-4991-93d0-d534365b7b4d')
        .eq('enabled', true)
        .maybeSingle();
      if (modulesError) {
        setError('Failed to check module access');
        setHasAccess(false);
        setLoading(false);
        return;
      }
      setHasAccess(!!modules);
      if (modules) {
        await fetchPortfolioItems();
      } else {
        setLoading(false);
      }
    };
    checkAccess();
  }, []);

  const handleGenerateLink = async () => {
    setLinkLoading(true);
    setPortfolioLink(null);
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      setPortfolioLink('Error: could not get user ID');
      setLinkLoading(false);
      return;
    }

    try {
      // Get client info to use business name or user name
      const { data: client, error: clientError } = await supabase
        .from('clients')
        .select('business_name, users(full_name)')
        .eq('id', user.id)
        .single();

      if (clientError) {
        setPortfolioLink('Error: could not get client info');
        setLinkLoading(false);
        return;
      }

      // Use business name if available, otherwise use full name, fallback to user ID
      const displayName = client.business_name || 
                         client.users?.[0]?.full_name || 
                         user.id;
      
      // Create URL-friendly slug
      const slug = displayName
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
        .replace(/\s+/g, '-') // Replace spaces with hyphens
        .replace(/-+/g, '-') // Replace multiple hyphens with single
        .trim();

      // Use window.location.origin for base URL
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      setPortfolioLink(`${baseUrl}/portfolio/${slug}`);
      setLinkLoading(false);
    } catch (error) {
      setPortfolioLink('Error: could not generate link');
      setLinkLoading(false);
    }
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fileExt = file.name.split('.').pop();
    const bucket = file.type.startsWith('image/') ? 'photos' : file.type.startsWith('video/') ? 'videos' : null;
    if (!bucket) {
      setFormError('Unsupported file type.');
      return;
    }
    const filePath = `portfolio/${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const { data, error } = await supabase.storage.from(bucket).upload(filePath, file);
    if (error) {
      setFormError('Failed to upload file.');
      return;
    }
    const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(filePath);
    const url = publicData.publicUrl;
    if (file.type.startsWith('image/')) {
      setForm(f => ({ ...f, image_url: url, video_url: undefined }));
    } else if (file.type.startsWith('video/')) {
      setForm(f => ({ ...f, video_url: url, image_url: undefined }));
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError(null);
    
    if (!form.title || !form.description) {
      setFormError('Title and description are required.');
      setFormLoading(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setFormError('Not authenticated.');
      setFormLoading(false);
      return;
    }

    try {
      if (formMode === 'add') {
        const { data, error } = await supabase
          .from('portfolio_items')
          .insert({
            client_id: user.id,
            title: form.title,
            description: form.description,
            image_url: form.image_url,
            video_url: form.video_url,
            link: form.link,
            public: form.public
          })
          .select()
          .single();

        if (error) {
          setFormError(error.message);
          setFormLoading(false);
          return;
        }

        setItems(prev => [data, ...prev]);
      } else if (formMode === 'edit' && form.id) {
        const { data, error } = await supabase
          .from('portfolio_items')
          .update({
            title: form.title,
            description: form.description,
            image_url: form.image_url,
            video_url: form.video_url,
            link: form.link,
            public: form.public,
            updated_at: new Date().toISOString()
          })
          .eq('id', form.id)
          .eq('client_id', user.id)
          .select()
          .single();

        if (error) {
          setFormError(error.message);
          setFormLoading(false);
          return;
        }

        setItems(prev => prev.map(item => item.id === form.id ? data : item));
      }

      setForm({ public: true });
      setFormMode('add');
      setFormLoading(false);
    } catch (error) {
      setFormError('Failed to save portfolio item.');
      setFormLoading(false);
    }
  };

  const handleEdit = (item: PortfolioItem) => {
    setForm(item);
    setFormMode('edit');
  };

  const handleDelete = async (id: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('portfolio_items')
      .delete()
      .eq('id', id)
      .eq('client_id', user.id);

    if (!error) {
      setItems(prev => prev.filter(item => item.id !== id));
      if (form.id === id) {
        setForm({ public: true });
        setFormMode('add');
      }
    }
  };

  if (loading) return <div>Loading...</div>;
  if (hasAccess === false) return <div className="text-red-500 font-semibold">You do not have access to the Portfolio module.</div>;

  return (
    <ModuleCard title="Portfolio">
      {/* Header and styles unified in ModuleCard */}
      <div style={{ marginBottom: 24, padding: 16, background: 'var(--color-input-bg)', borderRadius: 8, border: '1px solid var(--color-input-border)' }}>
        <h3 className="font-semibold text-lg mb-2">Share Your Portfolio</h3>
        <p className="text-sm opacity-80 mb-3">Generate a link to share your portfolio with others.</p>
        <div className="flex flex-col gap-3">
          <Button onClick={handleGenerateLink} loading={linkLoading} disabled={linkLoading} className="w-full">
            Generate Portfolio Link
          </Button>
          {portfolioLink && (
            <div className="flex gap-2 items-center">
              <input 
                type="text" 
                value={portfolioLink} 
                readOnly 
                style={{ 
                  background: 'var(--color-card-bg)', 
                  border: '1px solid var(--color-input-border)', 
                  color: 'var(--color-input-text)', 
                  borderRadius: 8, 
                  padding: 8, 
                  fontSize: 14,
                  flex: 1
                }} 
              />
              <Button 
                onClick={() => navigator.clipboard.writeText(portfolioLink)}
                style={{ background: 'var(--color-accent)', color: '#fff', border: '1px solid var(--color-accent)', borderRadius: 8, minWidth: 80, fontSize: 14 }}
              >
                Copy
              </Button>
            </div>
          )}
        </div>
      </div>

      <form style={{ marginBottom: 24, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }} onSubmit={handleFormSubmit}>
        <input name="title" style={{ background: 'var(--color-input-bg)', border: '1px solid var(--color-input-border)', color: 'var(--color-input-text)', borderRadius: 8, padding: 8, fontSize: 15, outline: 'none' }} placeholder="Title" value={form.title || ''} onChange={handleFormChange} required />
        <input type="file" accept="image/*,video/*" onChange={handleFileChange} style={{ gridColumn: '1/3' }} />
        {form.image_url && <img src={form.image_url} alt="Preview" style={{ maxWidth: 120, maxHeight: 80, borderRadius: 8, marginBottom: 8 }} />}
        {form.video_url && <video src={form.video_url} controls style={{ maxWidth: 120, maxHeight: 80, borderRadius: 8, marginBottom: 8 }} />}
        <input name="link" style={{ background: 'var(--color-input-bg)', border: '1px solid var(--color-input-border)', color: 'var(--color-input-text)', borderRadius: 8, padding: 8, fontSize: 15, outline: 'none' }} placeholder="Link (optional)" value={form.link || ''} onChange={handleFormChange} />
        <textarea name="description" style={{ background: 'var(--color-input-bg)', border: '1px solid var(--color-input-border)', color: 'var(--color-input-text)', borderRadius: 8, padding: 8, fontSize: 15, outline: 'none', gridColumn: '1/3' }} placeholder="Description" value={form.description || ''} onChange={handleFormChange} required />
        <label className="flex items-center gap-2 col-span-2" style={{ fontSize: 15 }}>
          <input name="public" type="checkbox" checked={form.public ?? true} onChange={handleFormChange} style={{ accentColor: 'var(--color-accent)', width: 18, height: 18, borderRadius: 4, border: '1px solid var(--color-input-border)' }} />
          Make public
        </label>
        <div className="col-span-2 flex gap-2">
          <Button type="submit" loading={formLoading} disabled={formLoading} className="w-full">
            {formMode === 'add' ? 'Add Portfolio Item' : 'Save Changes'}
          </Button>
          {formMode === 'edit' && (
            <button type="button" style={{ background: 'var(--color-accent)', color: '#fff', border: '1px solid var(--color-accent)', borderRadius: 8, minWidth: 100 }} onClick={() => { setForm({ public: true }); setFormMode('add'); }} className="w-full">Cancel</button>
          )}
        </div>
        {formError && <div className="col-span-2" style={{ color: 'var(--color-error-text)' }}>{formError}</div>}
      </form>
      <h3 className="font-semibold text-lg mb-2">Your Portfolio</h3>
      {loading ? (
        <div>Loading portfolio...</div>
      ) : error ? (
        <div style={{ color: 'var(--color-error-text)', marginBottom: 16 }}>{error}</div>
      ) : items.length === 0 ? (
        <div>No portfolio items yet.</div>
      ) : (
        <div className="grid gap-4">
          {items.map(item => (
            <div key={item.id} className="flex flex-wrap gap-4 items-start bg-[var(--color-input-bg)] p-4 rounded-lg border border-[var(--color-input-border)]">
              {item.image_url && <img src={item.image_url} alt={item.title} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }} />}
              {item.video_url && <video src={item.video_url} controls style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }} />}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-md">{item.title}</h4>
                  {item.public ? (
                    <span className="text-green-500 text-xs font-semibold">Public</span>
                  ) : (
                    <span className="text-gray-400 text-xs font-semibold">Private</span>
                  )}
                  {item.link && <a href={item.link} target="_blank" rel="noopener noreferrer" className="text-blue-500 underline text-xs">Visit</a>}
                </div>
                <p className="text-sm opacity-80 mb-1">{item.description}</p>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <button type="button" style={{ background: 'var(--color-accent)', color: '#fff', border: '1px solid var(--color-accent)', borderRadius: 8, minWidth: 60, fontSize: 14 }} onClick={() => handleEdit(item)} className="w-full">Edit</button>
                  <button type="button" style={{ background: 'var(--color-accent)', color: '#fff', border: '1px solid var(--color-accent)', borderRadius: 8, minWidth: 60, fontSize: 14 }} onClick={() => handleDelete(item.id)} className="w-full">Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </ModuleCard>
  );
} 