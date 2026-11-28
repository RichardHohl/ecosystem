import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/supabaseClient';
// No design-system imports
import { useDarkMode } from "@/providers/AppProviders";
import { Button, ModuleCard } from "@ecosystem/design-system/components";
// import { ModuleCard } from "@ecosystem/design-system/components/ModuleCard"; // This import is no longer needed

interface ProductCatalogModuleProps {
  clientId: string;
}

function slugify(str: string) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default function ProductCatalogModule({ clientId }: ProductCatalogModuleProps) {
  const { darkMode } = useDarkMode();
  // No darkMode
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    id: '',
    name: '',
    description: '',
    price: '',
    image_url: '',
    available: true,
    category: '',
  });
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [catalogLink, setCatalogLink] = useState<string | null>(null);
  const [linkLoading, setLinkLoading] = useState(false);
  const [phone, setPhone] = useState('');
  const [phoneLoading, setPhoneLoading] = useState(false);
  const [phoneSuccess, setPhoneSuccess] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [showLink, setShowLink] = useState(false);
  const [customWpp, setCustomWpp] = useState('');

  const fetchProducts = async () => {
    setLoading(true);
    setError(null);
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token;
    if (!token) {
      setError('Not authenticated');
      setLoading(false);
      return;
    }
    const resp = await fetch('/api/products', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await resp.json();
    if (!resp.ok) {
      setError(data.error || 'Failed to load products');
      setLoading(false);
      return;
    }
    setProducts(data.products || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleGenerateLink = async () => {
    setLinkLoading(true);
    setCatalogLink(null);
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      setCatalogLink('Error: could not get user ID');
      setLinkLoading(false);
      return;
    }
    // Fetch client name
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .select('business_name')
      .eq('id', user.id)
      .single();
    if (clientError || !client) {
      setCatalogLink('Error: could not get client name');
      setLinkLoading(false);
      return;
    }
    const slug = slugify(client.business_name);
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    let link = `${baseUrl}/publiccatalog/${slug}`;
    if (customWpp) {
      link += `?wpp=${encodeURIComponent(customWpp)}`;
    }
    setCatalogLink(link);
    setLinkLoading(false);
  };

  const handleShowLink = async () => {
    setLinkLoading(true);
    setCatalogLink(null);
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      setCatalogLink('Error: could not get user ID');
      setLinkLoading(false);
      return;
    }
    // Fetch client name
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .select('business_name')
      .eq('id', user.id)
      .single();
    if (clientError || !client) {
      setCatalogLink('Error: could not get client name');
      setLinkLoading(false);
      return;
    }
    const slug = slugify(client.business_name);
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    setCatalogLink(`${baseUrl}/publiccatalog/${slug}`);
    setShowLink(true);
    setLinkLoading(false);
  };
  const handleCopyLink = () => {
    if (catalogLink) {
      navigator.clipboard.writeText(catalogLink);
    }
  };

  const handlePhoneSave = async () => {
    setPhoneLoading(true);
    setPhoneSuccess(null);
    setPhoneError(null);
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      setPhoneError('Error: could not get user ID');
      setPhoneLoading(false);
      return;
    }
    const resp = await fetch('/api/phone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.id}` },
      body: JSON.stringify({ phone }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      setPhoneError(data.error || 'Failed to save phone number');
      setPhoneLoading(false);
      return;
    }
    setPhoneSuccess('Phone number saved successfully!');
    setPhoneError(null);
    setPhoneLoading(false);
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setForm(f => ({ ...f, [name]: checked }));
    } else {
      setForm(f => ({ ...f, [name]: value }));
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError(null);
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token;
    if (!token) {
      setFormError('Not authenticated');
      setFormLoading(false);
      return;
    }
    const method = formMode === 'add' ? 'POST' : 'PATCH';
    const resp = await fetch('/api/products', {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        ...(formMode === 'edit' ? { id: form.id } : {}),
        name: form.name,
        description: form.description,
        price: parseFloat(form.price),
        image_url: form.image_url,
        available: form.available,
        category: form.category,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      setFormError(data.error || 'Failed to save product');
      setFormLoading(false);
      return;
    }
    setForm({ id: '', name: '', description: '', price: '', image_url: '', available: true, category: '' });
    setFormMode('add');
    setFormLoading(false);
    fetchProducts();
  };

  const handleEdit = (product: any) => {
    setForm({
      id: product.id,
      name: product.name,
      description: product.description || '',
      price: product.price.toString(),
      image_url: product.image_url || '',
      available: !!product.available,
      category: product.category || '',
    });
    setFormMode('edit');
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this product?')) return;
    setLoading(true);
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token;
    if (!token) {
      setError('Not authenticated');
      setLoading(false);
      return;
    }
    const resp = await fetch('/api/products', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      setError(data.error || 'Failed to delete product');
      setLoading(false);
      return;
    }
    fetchProducts();
  };

  return (
    <ModuleCard title="Product Catalog">
      {/* WhatsApp field */}
      <div style={{ padding: '0 clamp(8px, 3vw, 24px)', marginBottom: 16 }}>
        <form onSubmit={e => { e.preventDefault(); handlePhoneSave(); }} className="flex flex-col md:flex-row items-start md:items-end gap-2 mb-4">
          <label className="font-semibold text-base text-neutral-700 dark:text-neutral-200">WhatsApp do Cliente:</label>
          <input
            type="tel"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            placeholder="(99) 99999-9999"
            className="p-2 rounded border border-neutral-400 bg-white dark:bg-neutral-900 text-black dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
            style={{ minWidth: 180 }}
          />
          <Button type="submit" loading={phoneLoading} style={{ minWidth: 120 }}>Salvar</Button>
        </form>
        {phoneSuccess && <div className="text-green-500 text-sm mb-2">{phoneSuccess}</div>}
        {phoneError && <div className="text-red-500 text-sm mb-2">{phoneError}</div>}
      </div>
      {/* Share Order Link Section */}
      <div style={{ padding: '0 clamp(8px, 3vw, 24px)', marginBottom: 16 }}>
        <div className="flex flex-col md:flex-row items-end gap-2 mb-2">
          <div className="flex flex-col">
            <label className="font-semibold text-base text-neutral-700 dark:text-neutral-200 mb-1">WhatsApp para link público (opcional):</label>
            <input
              type="tel"
              value={customWpp}
              onChange={e => setCustomWpp(e.target.value)}
              placeholder="5511999999999"
              className="p-2 rounded border border-neutral-400 bg-white dark:bg-neutral-900 text-black dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
              style={{ minWidth: 180 }}
            />
          </div>
          <Button type="button" onClick={handleGenerateLink} loading={linkLoading} style={{ minWidth: 180 }}>
            Gerar Link Público
          </Button>
        </div>
        {catalogLink && (
          <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="text"
              value={catalogLink}
              readOnly
              style={{ flex: 1, padding: 8, borderRadius: 6, border: '1px solid var(--color-input-border)', background: 'var(--color-input-bg)', color: 'var(--color-input-text)' }}
            />
            <Button type="button" onClick={handleCopyLink} style={{ minWidth: 80 }}>
              Copiar
            </Button>
          </div>
        )}
      </div>
      {/* Header and styles unified in ModuleCard */}
      <div style={{ padding: '0 clamp(8px, 3vw, 24px)' }}>
          <form style={{ marginBottom: 24, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }} onSubmit={handleFormSubmit}>
            <input name="name" style={{ background: "var(--color-input-bg)", border: "1px solid var(--color-input-border)", color: "var(--color-input-text)", borderRadius: 8, padding: 8, fontSize: 15, outline: 'none' }} placeholder="Product name" value={form.name} onChange={handleFormChange} required />
            <input name="category" style={{ background: "var(--color-input-bg)", border: "1px solid var(--color-input-border)", color: "var(--color-input-text)", borderRadius: 8, padding: 8, fontSize: 15, outline: 'none' }} placeholder="Category" value={form.category} onChange={handleFormChange} required />
            <input name="price" style={{ background: "var(--color-input-bg)", border: "1px solid var(--color-input-border)", color: "var(--color-input-text)", borderRadius: 8, padding: 8, fontSize: 15, outline: 'none' }} placeholder="Price" type="number" min="0" step="0.01" value={form.price} onChange={handleFormChange} required />
            <input name="image_url" style={{ background: "var(--color-input-bg)", border: "1px solid var(--color-input-border)", color: "var(--color-input-text)", borderRadius: 8, padding: 8, fontSize: 15, outline: 'none' }} placeholder="Image URL (optional)" value={form.image_url} onChange={handleFormChange} />
            <textarea name="description" style={{ background: "var(--color-input-bg)", border: "1px solid var(--color-input-border)", color: "var(--color-input-text)", borderRadius: 8, padding: 8, fontSize: 15, outline: 'none' }} placeholder="Description" value={form.description} onChange={handleFormChange} />
            <label className="flex items-center gap-2 col-span-1 md:col-span-2" style={{ fontSize: 15 }}>
              <input name="available" type="checkbox" checked={form.available} onChange={handleFormChange} style={{ accentColor: 'var(--color-accent)', width: 18, height: 18, borderRadius: 4, border: '1px solid var(--color-input-border)' }} /> Available
            </label>
            <div className="col-span-1 md:col-span-2 flex gap-2">
              <Button type="submit" loading={formLoading} disabled={formLoading} className="w-full">
                {formMode === 'add' ? 'Add Product' : 'Save Changes'}
              </Button>
              {formMode === 'edit' && (
                <button type="button" style={{ background: 'var(--color-accent)', color: '#fff', border: '1px solid var(--color-accent)', borderRadius: 8, minWidth: 100 }} onClick={() => { setForm({ id: '', name: '', description: '', price: '', image_url: '', available: true, category: '' }); setFormMode('add'); }} className="w-full">Cancel</button>
              )}
            </div>
            {formError && <div className="col-span-1 md:col-span-2" style={{ color: 'var(--color-error-text)' }}>{formError}</div>}
          </form>
          <h3 className="font-semibold text-lg mb-2">Your Products</h3>
          {loading ? (
            <div>Loading products...</div>
          ) : error ? (
            <div style={{ color: 'var(--color-error-text)', marginBottom: 16 }}>{error}</div>
          ) : products.length === 0 ? (
            <div>No products registered yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className={
                `min-w-full border-separate border-spacing-y-2 transition-colors duration-200 ` +
                (darkMode ? "bg-[var(--color-background)] text-[var(--color-input-text)]" : "bg-[var(--color-background)] text-[var(--color-input-text)]")
              }>
                <thead>
                  <tr>
                    <th className="text-left px-4 py-2">Name</th>
                    <th className="text-left px-4 py-2">Category</th>
                    <th className="text-left px-4 py-2">Price</th>
                    <th className="text-left px-4 py-2">Available</th>
                    <th className="text-left px-4 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(product => (
                    <tr key={product.id} className={darkMode ? "bg-[var(--color-input-bg)] text-[var(--color-input-text)]" : "bg-[var(--color-input-bg)]"}>
                      <td className="px-4 py-2 font-medium">{product.name}</td>
                      <td className="px-4 py-2">{product.category}</td>
                      <td className="px-4 py-2">R$ {Number(product.price).toFixed(2)}</td>
                      <td className="px-4 py-2">{product.available ? 'Yes' : 'No'}</td>
                      <td className="px-4 py-2 flex gap-2">
                        <button type="button" style={{ background: 'var(--color-accent)', color: '#fff', border: '1px solid var(--color-accent)', borderRadius: 8, minWidth: 60, fontSize: 14 }} onClick={() => handleEdit(product)} className="w-full">Edit</button>
                        <button type="button" style={{ background: 'var(--color-accent)', color: '#fff', border: '1px solid var(--color-accent)', borderRadius: 8, minWidth: 60, fontSize: 14 }} onClick={() => handleDelete(product.id)} className="w-full">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
    </ModuleCard>
  );
} 