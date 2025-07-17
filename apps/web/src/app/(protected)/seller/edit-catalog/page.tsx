"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase/supabaseClient";
import { PageContainer } from "@ecosystem/design-system/components";
import { useDarkMode } from "@/providers/AppProviders";

function themed(light: any, dark: any, darkMode: boolean) {
  return darkMode ? dark : light;
}

export default function EditCatalogPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const clientId = searchParams.get("client");
  const { darkMode } = useDarkMode();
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

  useEffect(() => {
    if (!clientId) {
      setError("No client specified");
      setLoading(false);
      return;
    }
    const fetchProducts = async () => {
      setLoading(true);
      setError(null);
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("client_id", clientId);
      if (error) {
        setError("Failed to load products");
        setLoading(false);
        return;
      }
      setProducts(data || []);
      setLoading(false);
    };
    fetchProducts();
  }, [clientId]);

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
    if (!clientId) {
      setFormError("No client specified");
      setFormLoading(false);
      return;
    }
    const method = formMode === 'add' ? 'insert' : 'update';
    let resp, data, error;
    if (method === 'insert') {
      ({ data, error } = await supabase
        .from("products")
        .insert({
          client_id: clientId,
          name: form.name,
          description: form.description,
          price: parseFloat(form.price),
          image_url: form.image_url,
          available: form.available,
          category: form.category,
        })
        .select()
        .single());
    } else {
      ({ data, error } = await supabase
        .from("products")
        .update({
          name: form.name,
          description: form.description,
          price: parseFloat(form.price),
          image_url: form.image_url,
          available: form.available,
          category: form.category,
        })
        .eq("id", form.id)
        .eq("client_id", clientId)
        .select()
        .single());
    }
    if (error) {
      setFormError(error.message || 'Failed to save product');
      setFormLoading(false);
      return;
    }
    setForm({ id: '', name: '', description: '', price: '', image_url: '', available: true, category: '' });
    setFormMode('add');
    setFormLoading(false);
    // Refresh products
    const { data: newProducts } = await supabase
      .from("products")
      .select("*")
      .eq("client_id", clientId);
    setProducts(newProducts || []);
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
    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id)
      .eq("client_id", clientId);
    if (error) {
      setError(error.message || 'Failed to delete product');
      setLoading(false);
      return;
    }
    // Refresh products
    const { data: newProducts } = await supabase
      .from("products")
      .select("*")
      .eq("client_id", clientId);
    setProducts(newProducts || []);
    setLoading(false);
  };

  return (
    <PageContainer darkMode={darkMode}>
      <div className="w-full max-w-2xl shadow-lg p-8 mb-8 transition-colors duration-300 "
        style={{
          background: themed('#fff', '#23272f', darkMode),
          border: themed('1px solid #e5e7eb', '1px solid #374151', darkMode),
          borderRadius: 'var(--radius-xl)',
        }}>
        <button
          style={{
            background: themed('var(--color-secondary)', 'var(--color-secondary)', darkMode),
            color: '#fff',
            borderRadius: 'var(--radius-md)',
          }}
          className={"mb-4 px-4 py-2 font-semibold transition"}
          onClick={() => router.push('/seller/manageclients')}
        >
          Back to Clients
        </button>
        <h2 className="font-semibold text-xl mb-2">Edit Client Catalog</h2>
        <form className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleFormSubmit}>
          <input name="name" style={{
            background: "var(--color-login-input-bg)",
            borderColor: "var(--color-login-input-border)",
            color: "var(--color-login-input-text)",
            borderRadius: "var(--radius-md)",
          }} className={"px-3 py-2 border transition-colors duration-200"} placeholder="Product name" value={form.name} onChange={handleFormChange} required />
          <input name="category" style={{
            background: "var(--color-login-input-bg)",
            borderColor: "var(--color-login-input-border)",
            color: "var(--color-login-input-text)",
            borderRadius: "var(--radius-md)",
          }} className={"px-3 py-2 border transition-colors duration-200"} placeholder="Category" value={form.category} onChange={handleFormChange} required />
          <input name="price" style={{
            background: "var(--color-login-input-bg)",
            borderColor: "var(--color-login-input-border)",
            color: "var(--color-login-input-text)",
            borderRadius: "var(--radius-md)",
          }} className={"px-3 py-2 border transition-colors duration-200"} placeholder="Price" type="number" min="0" step="0.01" value={form.price} onChange={handleFormChange} required />
          <input name="image_url" style={{
            background: themed('var(--color-input-bg-light)', 'var(--color-input-bg-dark)', darkMode),
            borderColor: themed('var(--color-input-border-light)', 'var(--color-input-border-dark)', darkMode),
            color: themed('var(--color-input-text-light)', 'var(--color-input-text-dark)', darkMode),
            borderRadius: 'var(--radius-md)',
          }} className={"px-3 py-2 border transition-colors duration-200"} placeholder="Image URL (optional)" value={form.image_url} onChange={handleFormChange} />
          <textarea name="description" style={{
            background: themed('var(--color-input-bg-light)', 'var(--color-input-bg-dark)', darkMode),
            borderColor: themed('var(--color-input-border-light)', 'var(--color-input-border-dark)', darkMode),
            color: themed('var(--color-input-text-light)', 'var(--color-input-text-dark)', darkMode),
            borderRadius: 'var(--radius-md)',
          }} className={"px-3 py-2 border col-span-1 md:col-span-2 transition-colors duration-200"} placeholder="Description" value={form.description} onChange={handleFormChange} />
          <label className="flex items-center gap-2 col-span-1 md:col-span-2">
            <input name="available" type="checkbox" checked={form.available} onChange={handleFormChange} /> Available
          </label>
          <div className="col-span-1 md:col-span-2 flex gap-2">
            <button type="submit" style={{
              background: 'var(--color-primary)',
              color: '#fff',
              borderRadius: 'var(--radius-md)',
            }} className={"px-4 py-2 font-semibold transition"} disabled={formLoading}>{formMode === 'add' ? 'Add Product' : 'Save Changes'}</button>
            {formMode === 'edit' && (
              <button type="button" style={{
                background: themed('var(--color-secondary)', 'var(--color-secondary)', darkMode),
                color: '#fff',
                borderRadius: 'var(--radius-md)',
              }} className={"px-4 py-2 transition"} onClick={() => { setForm({ id: '', name: '', description: '', price: '', image_url: '', available: true, category: '' }); setFormMode('add'); }}>Cancel</button>
            )}
          </div>
          {formError && <div style={{ color: 'var(--color-error-text)' }} className="col-span-1 md:col-span-2">{formError}</div>}
        </form>
        <h3 className="font-semibold text-lg mb-2">Products</h3>
        {loading ? (
          <div>Loading products...</div>
        ) : error ? (
          <div className="text-red-500 mb-4">{error}</div>
        ) : products.length === 0 ? (
          <div>No products registered yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-y-2">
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
                  <tr key={product.id} className={darkMode ? "bg-gray-800" : "bg-gray-50"}>
                    <td className="px-4 py-2 font-medium">{product.name}</td>
                    <td className="px-4 py-2">{product.category}</td>
                    <td className="px-4 py-2">R$ {Number(product.price).toFixed(2)}</td>
                    <td className="px-4 py-2">{product.available ? 'Yes' : 'No'}</td>
                    <td className="px-4 py-2 flex gap-2">
                      <button className={
                        `px-3 py-1 rounded text-sm transition ` +
                        (darkMode ? "bg-blue-500 text-white hover:bg-blue-600" : "bg-blue-500 text-white hover:bg-blue-600")
                      } onClick={() => handleEdit(product)}>Edit</button>
                      <button className={
                        `px-3 py-1 rounded text-sm transition ` +
                        (darkMode ? "bg-red-600 text-white hover:bg-red-700" : "bg-red-500 text-white hover:bg-red-600")
                      } onClick={() => handleDelete(product.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageContainer>
  );
} 