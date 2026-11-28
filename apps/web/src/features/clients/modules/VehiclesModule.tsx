"use client";
import React, { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/supabaseClient";
import { ModuleCard } from "@ecosystem/design-system/components";

interface VehicleExpense {
  id: string;
  vehicle_id: string;
  description: string | null;
  amount: number;
  created_at: string;
}

interface Vehicle {
  id: string;
  client_id: string;
  name: string | null;
  plate: string | null;
  brand: string | null;
  model: string | null;
  model_year: number | null;
  fipe_code: string | null;
  fipe_price: number | null;
  photo_url: string | null;
  document_url: string | null;
  laudo_url: string | null;
  expenses: number | null;
  value: number | null;
  notes: string | null;
  created_at: string;
  vehicle_expenses?: VehicleExpense[];
}

interface FipeOption {
  code: string;
  name: string;
}

const inputStyle: React.CSSProperties = {
  background: "var(--color-input-bg)",
  border: "1px solid var(--color-input-border)",
  color: "var(--color-input-text)",
  borderRadius: 8,
  padding: "8px 10px",
  fontSize: 14,
  outline: "none",
  width: "100%",
};

const labelStyle: React.CSSProperties = {
  fontSize: 12,
  color: "var(--color-text-secondary)",
  display: "block",
  marginBottom: 4,
};

function parseFipePrice(price?: string): number | null {
  if (!price) return null;
  const digits = price.replace(/[^\d,]/g, "").replace(".", "").replace(",", ".");
  const n = parseFloat(digits);
  return Number.isNaN(n) ? null : n;
}

// Margem estimada: preço FIPE − valor pago − total de despesas itemizadas
function vehicleMargin(v: Vehicle): number | null {
  if (v.fipe_price == null || v.value == null) return null;
  const expenses = (v.vehicle_expenses || []).reduce((s, i) => s + (Number(i.amount) || 0), 0);
  return v.fipe_price - v.value - expenses;
}

function formatBRL(v?: number | null): string {
  if (v == null) return "—";
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Pontuação por sobreposição de tokens (ex.: "SANTANA CG" vs "Santana CS/CD/CG 1.8")
function matchScore(query: string, candidate: string): number {
  const qTokens = new Set(normalize(query).split(" ").filter(t => t.length > 1));
  const cTokens = new Set(normalize(candidate).split(" ").filter(t => t.length > 1));
  let score = 0;
  qTokens.forEach(t => { if (cTokens.has(t)) score += t.length; });
  const nq = normalize(query).replace(/ /g, "");
  const nc = normalize(candidate).replace(/ /g, "");
  if (nc.includes(nq)) score += 50;
  return score;
}

function bestMatch(options: FipeOption[], query: string): FipeOption | null {
  if (!query) return null;
  let best: FipeOption | null = null;
  let bestScore = 0;
  for (const opt of options) {
    const s = matchScore(query, opt.name);
    if (s > bestScore) { bestScore = s; best = opt; }
  }
  return bestScore > 0 ? best : null;
}

// Normaliza respostas da FIPE v2 (array direto ou {models:[...]}/{years:[...]})
function toOptions(data: any): FipeOption[] {
  const list = Array.isArray(data) ? data : data?.models || data?.years || data?.brands || [];
  return (list || [])
    .map((i: any) => ({ code: String(i.code ?? i.id ?? ""), name: String(i.name ?? "") }))
    .filter((o: FipeOption) => o.code && o.name);
}

export default function VehiclesModule({ module, onHide, className }: any) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formStep, setFormStep] = useState<"plate" | "files">("plate");

  const [form, setForm] = useState({
    name: "",
    plate: "",
    value: "",
    expenses: "",
    notes: "",
  });
  const [fipe, setFipe] = useState({
    type: "carros",
    brand: "",
    model: "",
    year: "",
    code: "",
    price: "",
  });
  const [fipeOptions, setFipeOptions] = useState<{ brands: FipeOption[]; models: FipeOption[]; years: FipeOption[] }>({ brands: [], models: [], years: [] });
  const [fipeLoading, setFipeLoading] = useState<string | null>(null);
  const [plateLookupLoading, setPlateLookupLoading] = useState(false);
  const [plateInfo, setPlateInfo] = useState<{
    brand?: string; model?: string; year?: string; color?: string; fuel?: string;
  } | null>(null);

  const [files, setFiles] = useState<{ photo?: File; document?: File; laudo?: File }>({});
  const [debtsResult, setDebtsResult] = useState<{ plate: string; data: any } | null>(null);
  const [debtsLoading, setDebtsLoading] = useState<string | null>(null);
  const [expenseForms, setExpenseForms] = useState<Record<string, { description: string; amount: string }>>({});
  const [expenseSaving, setExpenseSaving] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const getSessionToken = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const fetchVehicles = async () => {
    setLoading(true);
    setError(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("Not authenticated");
      setLoading(false);
      return;
    }
    const { data, error: fetchError } = await supabase
      .from("vehicles")
      .select("*, vehicle_expenses(*)")
      .eq("client_id", user.id)
      .order("created_at", { ascending: false });
    if (fetchError) {
      setError(fetchError.message);
      setVehicles([]);
    } else {
      const list = data || [];
      setVehicles(list);
      // Gera URLs assinadas para os arquivos (bucket privado)
      const paths = list
        .flatMap(v => [v.photo_url, v.document_url, v.laudo_url])
        .filter(Boolean) as string[];
      if (paths.length > 0) {
        const { data: signed } = await supabase.storage
          .from("vehicles")
          .createSignedUrls(paths, 3600);
        const map: Record<string, string> = {};
        (signed || []).forEach((s: any, i: number) => {
          if (s.signedUrl) map[paths[i]] = s.signedUrl;
        });
        setSignedUrls(map);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchVehicles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- FIPE ----------
  const loadBrands = async (type: string) => {
    setFipeLoading("brands");
    try {
      const res = await fetch(`/api/fipe/brands?type=${type}`);
      const data = await res.json();
      setFipeOptions(prev => ({ ...prev, brands: toOptions(data), models: [], years: [] }));
      setFipe(f => ({ ...f, brand: "", model: "", year: "", code: "", price: "" }));
    } catch {
      setError("Failed to load FIPE brands");
    } finally {
      setFipeLoading(null);
    }
  };

  const loadModels = async (brandCode: string) => {
    setFipeLoading("models");
    try {
      const res = await fetch(`/api/fipe/models?type=${fipe.type}&brand=${brandCode}`);
      const data = await res.json();
      setFipeOptions(prev => ({ ...prev, models: toOptions(data), years: [] }));
      setFipe(f => ({ ...f, model: "", year: "", code: "", price: "" }));
    } catch {
      setError("Failed to load FIPE models");
    } finally {
      setFipeLoading(null);
    }
  };

  const loadYears = async (modelCode: string) => {
    setFipeLoading("years");
    try {
      const res = await fetch(`/api/fipe/years?type=${fipe.type}&brand=${fipe.brand}&model=${modelCode}`);
      const data = await res.json();
      setFipeOptions(prev => ({ ...prev, years: toOptions(data) }));
      setFipe(f => ({ ...f, year: "", code: "", price: "" }));
    } catch {
      setError("Failed to load FIPE years");
    } finally {
      setFipeLoading(null);
    }
  };

  const loadPrice = async (yearCode: string, yearName: string) => {
    setFipeLoading("price");
    try {
      const res = await fetch(
        `/api/fipe/price?type=${fipe.type}&brand=${fipe.brand}&model=${fipe.model}&year=${encodeURIComponent(yearCode)}`
      );
      const data = await res.json();
      const price = parseFipePrice(data?.price);
      const brandName = fipeOptions.brands.find(b => b.code === fipe.brand)?.name || "";
      const modelName = fipeOptions.models.find(m => m.code === fipe.model)?.name || "";
      setFipe(f => ({
        ...f,
        code: data?.codeFipe || "",
        price: price != null ? String(price) : "",
      }));
      // preenche descrição legível
      if (!form.name) {
        const yearLabel = (yearName.match(/\d{4}/) || [""])[0];
        setForm(fm => ({ ...fm, name: `${brandName} ${modelName} ${yearLabel}`.trim() }));
      }
    } catch {
      setError("Failed to load FIPE price");
    } finally {
      setFipeLoading(null);
    }
  };

  // Busca foto automática via Google Custom Search (se configurado)
  // Tenta casar os dados da placa com os códigos do catálogo FIPE
  // e seleciona type/brand/model/year automaticamente
  const autoFillFipeCascade = async (data: any) => {
    try {
      const brandQuery = data.brand || "";
      const modelQuery = data.fipePrices?.[0]?.model || data.model || "";
      const yearQuery = data.year || "";
      if (!brandQuery || !modelQuery) return;

      // 1. marcas
      let brands = fipeOptions.brands;
      if (brands.length === 0) {
        const res = await fetch("/api/fipe/brands?type=carros");
        brands = toOptions(await res.json());
        setFipeOptions(prev => ({ ...prev, brands }));
      }
      const brand = bestMatch(brands, brandQuery);
      if (!brand) return;

      // 2. modelos
      const modelsRes = await fetch(`/api/fipe/models?type=carros&brand=${brand.code}`);
      const models = toOptions(await modelsRes.json());
      setFipeOptions(prev => ({ ...prev, models, years: [] }));
      const model = bestMatch(models, modelQuery);
      if (!model) {
        setFipe(f => ({ ...f, type: "carros", brand: brand.code }));
        return;
      }

      // 3. anos
      const yearsRes = await fetch(`/api/fipe/years?type=carros&brand=${brand.code}&model=${model.code}`);
      const years = toOptions(await yearsRes.json());
      setFipeOptions(prev => ({ ...prev, years }));

      const yearDigits = (yearQuery.match(/\d{4}/) || [""])[0];
      const year = years.find(y => y.name.includes(yearDigits)) || null;

      setFipe(f => ({
        ...f,
        type: "carros",
        brand: brand.code,
        model: model.code,
        year: year?.code || "",
      }));

      // 4. preço pelo código do ano (catálogo oficial)
      if (year) {
        const priceRes = await fetch(
          `/api/fipe/price?type=carros&brand=${brand.code}&model=${model.code}&year=${encodeURIComponent(year.code)}`
        );
        const priceData = await priceRes.json();
        const price = parseFipePrice(priceData?.price);
        setFipe(f => ({
          ...f,
          code: priceData?.codeFipe || f.code,
          price: price != null ? String(price) : f.price,
        }));
      }

      const brandName = brand.name;
      const modelName = model.name;
      if (!form.name) {
        setForm(fm => ({ ...fm, name: `${brandName} ${modelName} ${yearDigits}`.trim() }));
      }
    } catch {
      // se o casamento falhar, os campos manuais continuam disponíveis
    }
  };

  const handlePlateLookup = async () => {
    const plate = form.plate.trim().toUpperCase();
    if (!/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(plate.replace(/-/g, ""))) {
      setError("Invalid plate format");
      return;
    }
    setPlateLookupLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/fipe/plate/${plate}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Plate not found in FIPE");
      const price = parseFipePrice(data.fipePrices?.[0]?.price);
      const modelName = data.fipePrices?.[0]?.model || data.model || "";
      setFipe(f => ({
        ...f,
        code: data.fipePrices?.[0]?.codeFipe || "",
        price: price != null ? String(price) : f.price,
      }));
      setPlateInfo({
        brand: data.brand,
        model: modelName,
        year: data.year,
        color: data.color,
        fuel: data.fuel,
      });
      // Preenche a cascata FIPE automaticamente (tipo/marca/modelo/ano)
      setFipeLoading("cascade");
      await autoFillFipeCascade(data);
      setFipeLoading(null);
      setForm(fm => ({
        ...fm,
        name: fm.name || `${data.brand || ""} ${modelName} ${data.year || ""}`.trim(),
      }));
      if (!editingId) setFormStep("files");
    } catch (err: any) {
      setError(err.message || "Plate lookup failed — preencha a FIPE manualmente");
    } finally {
      setPlateLookupLoading(false);
    }
  };

  // ---------- STORAGE ----------
  const uploadVehicleFile = async (userId: string, vehicleId: string, kind: string, file: File) => {
    const ext = file.name.split(".").pop() || "bin";
    const path = `${userId}/${vehicleId}/${kind}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("vehicles").upload(path, file);
    if (upErr) throw upErr;
    return path;
  };

  const resetForm = () => {
    setEditingId(null);
    setFormStep("plate");
    setForm({ name: "", plate: "", value: "", expenses: "", notes: "" });
    setFipe({ type: "carros", brand: "", model: "", year: "", code: "", price: "" });
    setPlateInfo(null);
    setFiles({});
    setShowForm(false);
  };

  const openEdit = (v: Vehicle) => {
    setEditingId(v.id);
    setForm({
      name: v.name || "",
      plate: v.plate || "",
      value: v.value != null ? String(v.value) : "",
      expenses: v.expenses != null && v.expenses !== 0 ? String(v.expenses) : "",
      notes: v.notes || "",
    });
    setFipe({ type: "carros", brand: "", model: "", year: "", code: "", price: "" });
    setPlateInfo(null);
    setFiles({});
    setShowForm(true);
    if (fipeOptions.brands.length === 0) loadBrands("carros");
  };

  // ---------- CRUD ----------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("Not authenticated");
      setSaving(false);
      return;
    }
    try {
      const basePayload = {
        name: form.name || null,
        plate: form.plate || null,
        value: form.value ? parseFloat(form.value) : null,
        expenses: form.expenses ? parseFloat(form.expenses) : 0,
        notes: form.notes || null,
      };
      // Campos FIPE só são gravados se marca+modelo foram selecionados —
      // na edição, deixar vazio preserva os valores existentes.
      const fipePayload =
        fipe.brand && fipe.model
          ? {
              brand: fipeOptions.brands.find(b => b.code === fipe.brand)?.name || plateInfo?.brand || null,
              model: fipeOptions.models.find(m => m.code === fipe.model)?.name || plateInfo?.model || null,
              model_year:
                (fipe.year ? parseInt(fipe.year.match(/\d{4}/)?.[0] || "0") : null) ||
                (plateInfo?.year ? parseInt(plateInfo.year) : null),
              fipe_code: fipe.code || null,
              fipe_price: fipe.price ? parseFloat(fipe.price) : null,
            }
          : {};

      let vehicleId = editingId;
      if (editingId) {
        const { error: updErr } = await supabase
          .from("vehicles")
          .update({ ...basePayload, ...fipePayload })
          .eq("id", editingId);
        if (updErr) throw updErr;
      } else {
        const { data: inserted, error: insertError } = await supabase
          .from("vehicles")
          .insert({ client_id: user.id, ...basePayload, ...fipePayload })
          .select()
          .single();
        if (insertError) throw insertError;
        vehicleId = inserted.id;

        // Despesa inicial vira o primeiro item do log de despesas
        const initialExpenses = form.expenses ? parseFloat(form.expenses) : 0;
        if (initialExpenses) {
          const { error: initExpErr } = await supabase.from("vehicle_expenses").insert({
            vehicle_id: inserted.id,
            description: "Despesas iniciais",
            amount: initialExpenses,
          });
          if (initExpErr) throw initExpErr;
        }
      }

      // Upload dos arquivos (se houver) — substitui o arquivo anterior do mesmo tipo
      for (const [kind, file] of Object.entries(files)) {
        if (!file || !vehicleId) continue;
        const path = await uploadVehicleFile(user.id, vehicleId, kind, file);
        const { error: fileErr } = await supabase
          .from("vehicles")
          .update({ [`${kind}_url`]: path })
          .eq("id", vehicleId);
        if (fileErr) throw fileErr;
      }

      resetForm();
      fetchVehicles();
    } catch (err: any) {
      setError(err.message || "Failed to save vehicle");
    } finally {
      setSaving(false);
    }
  };

  const handleAddExpense = async (v: Vehicle) => {
    const f = expenseForms[v.id] || { description: "", amount: "" };
    const amount = parseFloat(f.amount);
    if (!f.description.trim() || Number.isNaN(amount)) {
      setError("Expense needs a description and a value");
      return;
    }
    setExpenseSaving(v.id);
    setError(null);
    const { error: expErr } = await supabase.from("vehicle_expenses").insert({
      vehicle_id: v.id,
      description: f.description.trim(),
      amount,
    });
    if (expErr) {
      setError(expErr.message);
    } else {
      setExpenseForms(prev => ({ ...prev, [v.id]: { description: "", amount: "" } }));
      fetchVehicles();
    }
    setExpenseSaving(null);
  };

  const handleDeleteExpense = async (expenseId: string) => {
    const { error: expErr } = await supabase.from("vehicle_expenses").delete().eq("id", expenseId);
    if (expErr) {
      setError(expErr.message);
    } else {
      fetchVehicles();
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this vehicle?")) return;
    const { error: delErr } = await supabase.from("vehicles").delete().eq("id", id);
    if (delErr) {
      setError(delErr.message);
    } else {
      fetchVehicles();
    }
  };

  const handleDebtsCheck = async (v: Vehicle) => {
    if (!v.plate) {
      setError("Vehicle has no plate registered");
      return;
    }
    setDebtsLoading(v.id);
    setError(null);
    try {
      const token = await getSessionToken();
      const res = await fetch(`/api/vehicle/debts?plate=${v.plate}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Debt lookup failed");
      setDebtsResult({ plate: v.plate, data });
    } catch (err: any) {
      setError(err.message || "Debt lookup failed");
    } finally {
      setDebtsLoading(null);
    }
  };

  const handleDownload = async (v: Vehicle, kind: "photo" | "document" | "laudo") => {
    const path = v[`${kind}_url`];
    if (!path) return;
    const { data, error: signErr } = await supabase.storage
      .from("vehicles")
      .createSignedUrl(path, 300);
    if (signErr || !data?.signedUrl) {
      setError("Could not generate download link");
      return;
    }
    window.open(data.signedUrl, "_blank");
  };

  const editingVehicle = vehicles.find(v => v.id === editingId);

  const openForm = () => {
    resetForm();
    setShowForm(true);
    if (fipeOptions.brands.length === 0) loadBrands(fipe.type);
  };

  return (
    <ModuleCard title="Manage Vehicles" description="Register vehicle purchases, FIPE data and documents">
      <div style={{ padding: "0 clamp(8px, 3vw, 24px) clamp(8px, 3vw, 24px)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <span style={{ color: "var(--color-text-secondary)", fontSize: 13 }}>
            {vehicles.length} vehicle{vehicles.length !== 1 ? "s" : ""}
          </span>
          <button
            type="button"
            onClick={openForm}
            style={{
              background: "var(--color-accent)",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "8px 16px",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            + Add Vehicle
          </button>
        </div>

        {error && (
          <div style={{ color: "var(--color-error-text)", marginBottom: 16, fontSize: 14 }}>{error}</div>
        )}

        {/* Form */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="vehicle-form"
            style={{
              border: "1px solid var(--color-input-border)",
              borderRadius: 12,
              padding: 16,
              marginBottom: 24,
              display: "grid",
              gap: 12,
            }}
          >
            {editingId && (
              <div style={{ fontSize: 12, color: "var(--color-text-secondary)", background: "var(--color-input-bg)", border: "1px solid var(--color-input-border)", borderRadius: 8, padding: "8px 12px" }}>
                Editing vehicle — leave FIPE fields empty to keep current values; attach new files to replace existing ones.
              </div>
            )}
            {editingId ? (
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr auto", gap: 12, alignItems: "end" }}>
                <div>
                  <label style={labelStyle}>Vehicle name / nickname</label>
                  <input style={inputStyle} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ex: Civic 2020" />
                </div>
                <div>
                  <label style={labelStyle}>Plate</label>
                  <input
                    style={inputStyle}
                    value={form.plate}
                    onChange={e => setForm(f => ({ ...f, plate: e.target.value.toUpperCase() }))}
                    onKeyDown={e => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (!plateLookupLoading) handlePlateLookup();
                      }
                    }}
                    placeholder="ABC1D23"
                    maxLength={8}
                  />
                </div>
                <button
                  type="button"
                  onClick={handlePlateLookup}
                  disabled={plateLookupLoading}
                  style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid var(--color-input-border)", background: "var(--color-card-bg)", color: "var(--color-text-primary)", fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}
                >
                  {plateLookupLoading ? "..." : "FIPE por placa"}
                </button>
              </div>
            ) : formStep === "plate" ? (
              <div>
                <label style={labelStyle}>Plate</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    style={{ ...inputStyle, flex: 1 }}
                    value={form.plate}
                    onChange={e => setForm(f => ({ ...f, plate: e.target.value.toUpperCase() }))}
                    onKeyDown={e => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (!plateLookupLoading) handlePlateLookup();
                      }
                    }}
                    placeholder="ABC1D23"
                    maxLength={8}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handlePlateLookup}
                    disabled={plateLookupLoading}
                    style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: "var(--color-accent)", color: "#fff", fontSize: 14, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", opacity: plateLookupLoading ? 0.6 : 1 }}
                  >
                    {plateLookupLoading ? "..." : "Buscar FIPE"}
                  </button>
                </div>
              </div>
            ) : null}

            {plateInfo && (
              <div style={{ fontSize: 13, color: "var(--color-text-secondary)", background: "var(--color-input-bg)", border: "1px solid var(--color-input-border)", borderRadius: 8, padding: "8px 12px" }}>
                Found: <strong>{[plateInfo.brand, plateInfo.model, plateInfo.year].filter(Boolean).join(" · ")}</strong>
                {plateInfo.color && <span> — {plateInfo.color}</span>}
                {plateInfo.fuel && <span> — {plateInfo.fuel}</span>}
                <span style={{ marginLeft: 8, opacity: 0.7 }}>(FIPE fields filled automatically)</span>
              </div>
            )}

            {/* FIPE manual cascade — só na edição (no cadastro novo é automático pela placa) */}
            {editingId && (
            <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr) auto", gap: 12, alignItems: "end" }}>
              <div>
                <label style={labelStyle}>Type {fipeLoading === "cascade" && "…"}</label>
                <select
                  style={inputStyle}
                  value={fipe.type}
                  onChange={e => { setFipe(f => ({ ...f, type: e.target.value })); loadBrands(e.target.value); }}
                >
                  <option value="carros">Cars</option>
                  <option value="motos">Motorcycles</option>
                  <option value="caminhoes">Trucks</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Brand {fipeLoading === "brands" && "…"}</label>
                <select style={inputStyle} value={fipe.brand} onChange={e => { setFipe(f => ({ ...f, brand: e.target.value })); loadModels(e.target.value); }} disabled={!fipeOptions.brands.length}>
                  <option value="">Select…</option>
                  {fipeOptions.brands.map(b => <option key={b.code} value={b.code}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Model {fipeLoading === "models" && "…"}</label>
                <select style={inputStyle} value={fipe.model} onChange={e => { setFipe(f => ({ ...f, model: e.target.value })); loadYears(e.target.value); }} disabled={!fipeOptions.models.length}>
                  <option value="">Select…</option>
                  {fipeOptions.models.map(m => <option key={m.code} value={m.code}>{m.name}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Year {fipeLoading === "years" && "…"}</label>
                <select style={inputStyle} value={fipe.year} onChange={e => { const opt = fipeOptions.years.find(y => y.code === e.target.value); setFipe(f => ({ ...f, year: e.target.value })); if (opt) loadPrice(opt.code, opt.name); }} disabled={!fipeOptions.years.length}>
                  <option value="">Select…</option>
                  {fipeOptions.years.map(y => <option key={y.code} value={y.code}>{y.name}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>FIPE price {fipeLoading === "price" && "…"}</label>
                <input style={inputStyle} value={fipe.price ? formatBRL(parseFloat(fipe.price)) : ""} readOnly placeholder="Auto" />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <div>
                <label style={labelStyle}>Purchase value (R$)</label>
                <input style={inputStyle} type="number" step="0.01" value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))} placeholder="0,00" />
              </div>
              <div>
                <label style={labelStyle}>Initial expenses (R$)</label>
                <input style={inputStyle} type="number" step="0.01" value={form.expenses} onChange={e => setForm(f => ({ ...f, expenses: e.target.value }))} placeholder="0,00" />
              </div>
              <div>
                <label style={labelStyle}>Notes</label>
                <input style={inputStyle} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional" />
              </div>
            </div>
            </>
            )}

            {/* Etapa 2 (ou edição): fotos do veículo */}
            {(editingId || formStep === "files") && (
            <>
            {!editingId && (
              <div>
                <label style={labelStyle}>FIPE price</label>
                <input style={inputStyle} value={fipe.price ? formatBRL(parseFloat(fipe.price)) : "—"} readOnly placeholder="Auto" />
              </div>
            )}
            {!editingId && (
              <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
                Vehicle found via FIPE — fill in the values and attach the photos (all optional, you can save without them).
              </div>
            )}
            {!editingId && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={labelStyle}>Purchase value (R$)</label>
                  <input style={inputStyle} type="number" step="0.01" value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))} placeholder="0,00" />
                </div>
                <div>
                  <label style={labelStyle}>Initial expenses (R$)</label>
                  <input style={inputStyle} type="number" step="0.01" value={form.expenses} onChange={e => setForm(f => ({ ...f, expenses: e.target.value }))} placeholder="0,00" />
                </div>
              </div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
              {(["photo", "document", "laudo"] as const).map(kind => (
                <div key={kind}>
                  <label style={labelStyle}>{kind === "laudo" ? "Laudo cautelar" : kind === "document" ? "Document" : "Photo"}</label>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={e => setFiles(f => ({ ...f, [kind]: e.target.files?.[0] }))}
                    style={{ ...inputStyle, padding: "6px", fontSize: 12 }}
                  />
                  {editingVehicle && (editingVehicle as any)[`${kind}_url`] && (
                    <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginTop: 4, wordBreak: "break-all" }}>
                      Current: {(editingVehicle as any)[`${kind}_url`].split("/").pop()}
                    </div>
                  )}
                </div>
              ))}
            </div>
            </>
            )}

            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button type="button" onClick={resetForm} style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid var(--color-input-border)", background: "transparent", color: "var(--color-text-primary)", cursor: "pointer" }}>
                Cancel
              </button>
              {!editingId && formStep === "plate" && (
                <button type="button" onClick={() => setFormStep("files")} style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid var(--color-input-border)", background: "transparent", color: "var(--color-text-primary)", cursor: "pointer" }}>
                  Continue
                </button>
              )}
              {!editingId && formStep === "files" && (
                <button type="button" onClick={() => setFormStep("plate")} style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid var(--color-input-border)", background: "transparent", color: "var(--color-text-primary)", cursor: "pointer" }}>
                  Back
                </button>
              )}
              {(editingId || formStep === "files") && (
                <button type="submit" disabled={saving} style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: "var(--color-accent)", color: "#fff", fontWeight: 600, cursor: "pointer", opacity: saving ? 0.6 : 1 }}>
                  {saving ? "Saving..." : editingId ? "Update vehicle" : "Save vehicle"}
                </button>
              )}
            </div>
          </form>
        )}

        {/* List — escondida enquanto o formulário está aberto */}
        {!showForm && (loading ? (
          <div style={{ color: "var(--color-text-secondary)" }}>Loading vehicles...</div>
        ) : vehicles.length === 0 ? (
          <div style={{ color: "var(--color-text-secondary)" }}>No vehicles registered yet.</div>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 12 }}>
            {vehicles.map(v => (
              <li
                key={v.id}
                className="vehicle-card"
                style={{
                  background: "var(--color-input-bg)",
                  border: "1px solid var(--color-input-border)",
                  borderRadius: 12,
                  padding: 14,
                  display: "flex",
                  gap: 14,
                  alignItems: "flex-start",
                }}
              >
                {v.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    className="vehicle-photo"
                    src={signedUrls[v.photo_url] || ""}
                    alt={v.name || "vehicle"}
                    style={{ width: 96, height: 64, objectFit: "cover", borderRadius: 8, background: "#0003", flexShrink: 0 }}
                  />
                ) : (
                  <div className="vehicle-photo vehicle-photo-placeholder" style={{ width: 96, height: 64, borderRadius: 8, background: "#0002", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-text-secondary)", fontSize: 11, flexShrink: 0 }}>
                    No photo
                  </div>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <div style={{ fontWeight: 600, color: "var(--color-input-text)" }}>
                      {v.name || `${v.brand || ""} ${v.model || ""}`.trim() || "Vehicle"}
                      {v.plate && <span style={{ marginLeft: 8, fontSize: 12, fontWeight: 400, color: "var(--color-text-secondary)" }}>{v.plate}</span>}
                    </div>
                    <div style={{ fontWeight: 600, color: "var(--color-input-text)" }}>
                      {vehicleMargin(v) != null ? (
                        <span title="FIPE price − purchase value − expenses" style={{ color: vehicleMargin(v)! >= 0 ? "#38a169" : "#e53e3e" }}>
                          {formatBRL(vehicleMargin(v))}
                        </span>
                      ) : (
                        formatBRL(v.value)
                      )}
                    </div>
                  </div>
                  <div style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 4 }}>
                    {[v.brand, v.model, v.model_year].filter(Boolean).join(" · ") || "—"}
                  </div>
                  <div style={{ fontSize: 13, marginTop: 6, display: "flex", gap: 16, flexWrap: "wrap" }}>
                    <span>FIPE: <strong>{formatBRL(v.fipe_price)}</strong></span>
                    <span>Paid: <strong>{formatBRL(v.value)}</strong></span>
                    {v.fipe_code && <span style={{ color: "var(--color-text-secondary)" }}>Code {v.fipe_code}</span>}
                  </div>
                  <div style={{ display: "flex", gap: 10, marginTop: 8, fontSize: 12, flexWrap: "wrap" }}>
                    {([
                      ["photo", "📷 photo"],
                      ["document", "📄 document"],
                      ["laudo", "⚖️ laudo"],
                    ] as const).map(([kind, label]) =>
                      (v as any)[`${kind}_url`] ? (
                        <button
                          key={kind}
                          type="button"
                          onClick={() => handleDownload(v, kind)}
                          title={`Download ${kind}`}
                          style={{ background: "none", border: "none", padding: 0, color: "var(--color-accent)", cursor: "pointer", fontSize: 12, textDecoration: "underline" }}
                        >
                          {label}
                        </button>
                      ) : null
                    )}
                    {v.notes && <span style={{ color: "var(--color-text-secondary)" }}>{v.notes}</span>}
                  </div>

                  {/* Expense log */}
                  {(() => {
                    const items = [...(v.vehicle_expenses || [])].sort(
                      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
                    );
                    const total = items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
                    const ef = expenseForms[v.id] || { description: "", amount: "" };
                    return (
                      <div style={{ marginTop: 10, borderTop: "1px solid var(--color-input-border)", paddingTop: 8 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 600, color: "var(--color-text-secondary)" }}>Expenses</span>
                          <span style={{ fontSize: 12, fontWeight: 600, color: "var(--color-input-text)" }}>{formatBRL(total)}</span>
                        </div>
                        {items.length > 0 && (
                          <ul style={{ listStyle: "none", padding: 0, margin: "0 0 8px", display: "grid", gap: 4 }}>
                            {items.map(item => (
                              <li key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, fontSize: 12 }}>
                                <span style={{ color: "var(--color-input-text)", flex: 1, minWidth: 0 }}>
                                  {item.description || "—"}
                                  <span style={{ color: "var(--color-text-secondary)", marginLeft: 6 }}>
                                    {new Date(item.created_at).toLocaleDateString("pt-BR")}
                                  </span>
                                </span>
                                <span style={{ color: "var(--color-input-text)", fontWeight: 600 }}>{formatBRL(Number(item.amount))}</span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteExpense(item.id)}
                                  title="Remove expense"
                                  style={{ background: "none", border: "none", color: "var(--color-error-text, #e53e3e)", cursor: "pointer", fontSize: 13, padding: "0 2px" }}
                                >
                                  ✕
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr auto", gap: 8 }}>
                          <input
                            style={{ ...inputStyle, padding: "6px 8px", fontSize: 12 }}
                            placeholder="What was it? (ex: IPVA, insurance)"
                            value={ef.description}
                            onChange={e => setExpenseForms(prev => ({ ...prev, [v.id]: { ...ef, description: e.target.value } }))}
                          />
                          <input
                            style={{ ...inputStyle, padding: "6px 8px", fontSize: 12 }}
                            type="number"
                            step="0.01"
                            placeholder="R$"
                            value={ef.amount}
                            onChange={e => setExpenseForms(prev => ({ ...prev, [v.id]: { ...ef, amount: e.target.value } }))}
                          />
                          <button
                            type="button"
                            onClick={() => handleAddExpense(v)}
                            disabled={expenseSaving === v.id}
                            style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid var(--color-input-border)", background: "transparent", color: "var(--color-text-primary)", fontSize: 12, cursor: "pointer", whiteSpace: "nowrap" }}
                          >
                            {expenseSaving === v.id ? "..." : "+ Add"}
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
                <div className="vehicle-actions" style={{ display: "flex", flexDirection: "column", gap: 6, flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => openEdit(v)}
                    style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid var(--color-input-border)", background: "transparent", color: "var(--color-text-primary)", fontSize: 12, cursor: "pointer" }}
                  >
                    Edit
                  </button>
                  {v.plate && (
                    <button
                      type="button"
                      onClick={() => handleDebtsCheck(v)}
                      disabled={debtsLoading === v.id}
                      style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid var(--color-input-border)", background: "transparent", color: "var(--color-text-primary)", fontSize: 12, cursor: "pointer" }}
                    >
                      {debtsLoading === v.id ? "..." : "Check debts"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(v.id)}
                    style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid var(--color-error-text, #e53e3e)", background: "transparent", color: "var(--color-error-text, #e53e3e)", fontSize: 12, cursor: "pointer" }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ))}

        {/* Debts result modal */}
        {debtsResult && (
          <div
            style={{
              position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)",
              display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 16,
            }}
            onClick={() => setDebtsResult(null)}
          >
            <div
              style={{
                background: "var(--color-card-bg)",
                border: "1px solid var(--color-input-border)",
                borderRadius: 12,
                padding: 20,
                maxWidth: 560,
                width: "100%",
                maxHeight: "80vh",
                overflow: "auto",
              }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                <h3 style={{ color: "var(--color-text-primary)", margin: 0 }}>Debts — {debtsResult.plate}</h3>
                <button onClick={() => setDebtsResult(null)} style={{ background: "none", border: "none", color: "var(--color-text-secondary)", cursor: "pointer", fontSize: 18 }}>✕</button>
              </div>
              <pre style={{ fontSize: 12, color: "var(--color-text-secondary)", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                {JSON.stringify(debtsResult.data, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </ModuleCard>
  );
}
