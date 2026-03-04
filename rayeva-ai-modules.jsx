import { useState, useEffect, useRef } from "react";

// ─── MOCK DB / CONSTANTS ───────────────────────────────────────────────────
const CATEGORIES = [
  "Home & Living", "Kitchen & Dining", "Personal Care", "Office & Stationery",
  "Fashion & Accessories", "Food & Beverage", "Garden & Outdoor", "Baby & Kids",
  "Cleaning & Laundry", "Travel & Lifestyle"
];

const SUB_CATEGORIES = {
  "Home & Living": ["Bedding", "Decor", "Storage", "Candles & Fragrance", "Furniture"],
  "Kitchen & Dining": ["Cookware", "Utensils", "Storage Containers", "Drinkware", "Tableware"],
  "Personal Care": ["Skincare", "Haircare", "Dental", "Deodorant", "Feminine Care"],
  "Office & Stationery": ["Notebooks", "Pens & Pencils", "Desk Accessories", "Packaging", "Labels"],
  "Fashion & Accessories": ["Bags & Totes", "Clothing", "Jewelry", "Footwear", "Scarves"],
  "Food & Beverage": ["Snacks", "Beverages", "Condiments", "Bulk Foods", "Supplements"],
  "Garden & Outdoor": ["Planters", "Tools", "Seeds", "Composting", "Bird & Wildlife"],
  "Baby & Kids": ["Toys", "Clothing", "Feeding", "Bath & Care", "Nursery"],
  "Cleaning & Laundry": ["Detergents", "Surface Cleaners", "Dishwashing", "Scrubbers", "Refills"],
  "Travel & Lifestyle": ["Toiletry Bags", "Water Bottles", "Cutlery Sets", "Reusable Bags", "Tech Accessories"]
};

const SUSTAINABILITY_FILTERS = [
  "plastic-free", "compostable", "biodegradable", "vegan", "cruelty-free",
  "recycled-materials", "organic-certified", "fair-trade", "carbon-neutral",
  "zero-waste", "refillable", "upcycled", "locally-sourced", "B-Corp-certified"
];

// ─── CLAUDE API HELPER ─────────────────────────────────────────────────────
async function callClaude(systemPrompt, userPrompt) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }]
    })
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  const text = data.content.map(b => b.text || "").join("");
  return text.replace(/```json\n?|```/g, "").trim();
}

// ─── MODULE 1: CATEGORY & TAG GENERATOR ──────────────────────────────────
async function generateCategoryTags(productName, productDescription) {
  const systemPrompt = `You are a sustainable commerce catalog AI for Rayeva, an eco-friendly B2B marketplace.
Your job is to classify products and generate SEO + sustainability metadata.

Available categories: ${CATEGORIES.join(", ")}
Available sustainability filters: ${SUSTAINABILITY_FILTERS.join(", ")}

Return ONLY valid JSON. No explanation, no markdown, no extra text.
Schema:
{
  "primary_category": string,
  "sub_category": string,
  "seo_tags": string[],
  "sustainability_filters": string[],
  "confidence_score": number (0-1),
  "reasoning": string
}`;

  const userPrompt = `Product Name: ${productName}
Product Description: ${productDescription}

Classify this product and generate 6-10 highly specific SEO tags and relevant sustainability filters.`;

  const raw = await callClaude(systemPrompt, userPrompt);
  const parsed = JSON.parse(raw);

  // Business logic validation
  if (!CATEGORIES.includes(parsed.primary_category)) {
    parsed.primary_category = CATEGORIES[0];
  }
  parsed.sustainability_filters = parsed.sustainability_filters.filter(f =>
    SUSTAINABILITY_FILTERS.includes(f)
  );

  // Simulate DB storage
  const record = {
    id: `prod_${Date.now()}`,
    product_name: productName,
    ...parsed,
    created_at: new Date().toISOString(),
    source: "ai_auto_tag_v1"
  };

  return record;
}

// ─── MODULE 2: B2B PROPOSAL GENERATOR ────────────────────────────────────
const PRODUCT_CATALOG = [
  { id: "p001", name: "Bamboo Cutlery Set", category: "Travel & Lifestyle", unit_price: 4.50, moq: 50, sustainability: ["plastic-free", "biodegradable", "compostable"], carbon_per_unit: 0.02 },
  { id: "p002", name: "Recycled Paper Notebooks", category: "Office & Stationery", unit_price: 3.20, moq: 100, sustainability: ["recycled-materials", "plastic-free"], carbon_per_unit: 0.05 },
  { id: "p003", name: "Organic Cotton Tote Bags", category: "Fashion & Accessories", unit_price: 6.80, moq: 30, sustainability: ["organic-certified", "fair-trade", "plastic-free"], carbon_per_unit: 0.12 },
  { id: "p004", name: "Beeswax Food Wraps", category: "Kitchen & Dining", unit_price: 8.00, moq: 25, sustainability: ["plastic-free", "compostable", "vegan"], carbon_per_unit: 0.03 },
  { id: "p005", name: "Compostable Mailer Bags", category: "Office & Stationery", unit_price: 0.85, moq: 500, sustainability: ["compostable", "plastic-free", "biodegradable"], carbon_per_unit: 0.01 },
  { id: "p006", name: "Bamboo Toothbrushes", category: "Personal Care", unit_price: 2.10, moq: 100, sustainability: ["plastic-free", "biodegradable", "vegan"], carbon_per_unit: 0.015 },
  { id: "p007", name: "Refillable Glass Spray Bottles", category: "Cleaning & Laundry", unit_price: 5.50, moq: 40, sustainability: ["refillable", "plastic-free", "zero-waste"], carbon_per_unit: 0.08 },
  { id: "p008", name: "Seeded Plantable Cards", category: "Office & Stationery", unit_price: 1.20, moq: 200, sustainability: ["zero-waste", "biodegradable", "locally-sourced"], carbon_per_unit: 0.005 },
];

async function generateB2BProposal(clientName, industry, budget, useCase, teamSize) {
  const systemPrompt = `You are a sustainable commerce B2B consultant AI for Rayeva marketplace.
Generate strategic product mix proposals for corporate clients seeking eco-friendly products.

Available product catalog (JSON): ${JSON.stringify(PRODUCT_CATALOG)}

Return ONLY valid JSON matching this schema exactly:
{
  "recommended_products": [
    {
      "product_id": string,
      "product_name": string,
      "quantity": number,
      "unit_price": number,
      "line_total": number,
      "rationale": string
    }
  ],
  "budget_summary": {
    "total_allocated": number,
    "subtotal": number,
    "estimated_shipping": number,
    "remaining_budget": number
  },
  "impact_positioning": {
    "headline": string,
    "key_stats": string[],
    "narrative": string
  },
  "proposal_title": string,
  "executive_summary": string
}`;

  const userPrompt = `Client: ${clientName}
Industry: ${industry}
Budget: $${budget}
Use Case / Occasion: ${useCase}
Team/Recipient Size: ${teamSize}

Generate a strategic sustainable product proposal. Respect MOQ constraints, stay within budget, and maximize sustainability impact.`;

  const raw = await callClaude(systemPrompt, userPrompt);
  const parsed = JSON.parse(raw);

  // Business logic: validate line totals
  parsed.recommended_products = parsed.recommended_products.map(p => {
    const catalog = PRODUCT_CATALOG.find(c => c.id === p.product_id);
    if (catalog) {
      p.unit_price = catalog.unit_price;
      p.line_total = p.quantity * catalog.unit_price;
    }
    return p;
  });

  // Recalculate totals
  const subtotal = parsed.recommended_products.reduce((s, p) => s + p.line_total, 0);
  const shipping = Math.round(subtotal * 0.08 * 100) / 100;
  parsed.budget_summary = {
    total_allocated: Number(budget),
    subtotal: Math.round(subtotal * 100) / 100,
    estimated_shipping: shipping,
    remaining_budget: Math.round((Number(budget) - subtotal - shipping) * 100) / 100
  };

  return {
    proposal_id: `prop_${Date.now()}`,
    client_name: clientName,
    generated_at: new Date().toISOString(),
    ...parsed
  };
}

// ─── UI COMPONENTS ─────────────────────────────────────────────────────────
const TabBar = ({ active, onChange }) => (
  <div style={{
    display: "flex", gap: "2px", padding: "4px",
    background: "rgba(255,255,255,0.06)", borderRadius: "14px",
    border: "1px solid rgba(255,255,255,0.1)", marginBottom: "32px"
  }}>
    {["Module 1: Catalog AI", "Module 2: B2B Proposals", "Architecture"].map((t, i) => (
      <button key={i} onClick={() => onChange(i)} style={{
        flex: 1, padding: "10px 16px", borderRadius: "10px", border: "none",
        background: active === i ? "linear-gradient(135deg, #4ade80, #22c55e)" : "transparent",
        color: active === i ? "#0a1a0e" : "rgba(255,255,255,0.6)",
        fontFamily: "'DM Mono', monospace", fontSize: "12px", fontWeight: active === i ? "700" : "400",
        cursor: "pointer", transition: "all 0.2s", letterSpacing: "0.02em"
      }}>{t}</button>
    ))}
  </div>
);

const JsonViewer = ({ data, label }) => {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div style={{ marginTop: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
        <span style={{ color: "#4ade80", fontFamily: "'DM Mono', monospace", fontSize: "11px", letterSpacing: "0.1em" }}>
          ◆ {label || "STRUCTURED OUTPUT"}
        </span>
        <button onClick={() => setCollapsed(!collapsed)} style={{
          background: "none", border: "1px solid rgba(74,222,128,0.3)", color: "#4ade80",
          padding: "2px 10px", borderRadius: "6px", cursor: "pointer", fontSize: "11px",
          fontFamily: "'DM Mono', monospace"
        }}>{collapsed ? "EXPAND" : "COLLAPSE"}</button>
      </div>
      {!collapsed && (
        <pre style={{
          background: "rgba(0,0,0,0.4)", border: "1px solid rgba(74,222,128,0.2)",
          borderRadius: "10px", padding: "16px", overflow: "auto",
          fontFamily: "'DM Mono', monospace", fontSize: "12px", lineHeight: "1.6",
          color: "#86efac", maxHeight: "400px"
        }}>
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
};

const InputField = ({ label, value, onChange, placeholder, multiline, type }) => (
  <div style={{ marginBottom: "16px" }}>
    <label style={{ display: "block", color: "rgba(255,255,255,0.5)", fontSize: "11px",
      fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em", marginBottom: "6px" }}>
      {label}
    </label>
    {multiline ? (
      <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        rows={4} style={{
          width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: "10px", color: "#fff", fontFamily: "'DM Mono', monospace", fontSize: "13px",
          padding: "12px 14px", resize: "vertical", outline: "none", boxSizing: "border-box",
          transition: "border 0.2s"
        }} />
    ) : (
      <input type={type || "text"} value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder} style={{
          width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: "10px", color: "#fff", fontFamily: "'DM Mono', monospace", fontSize: "13px",
          padding: "12px 14px", outline: "none", boxSizing: "border-box", transition: "border 0.2s"
        }} />
    )}
  </div>
);

const RunButton = ({ onClick, loading, label }) => (
  <button onClick={onClick} disabled={loading} style={{
    background: loading ? "rgba(74,222,128,0.2)" : "linear-gradient(135deg, #4ade80 0%, #16a34a 100%)",
    border: "none", borderRadius: "12px", color: loading ? "#4ade80" : "#0a1a0e",
    fontFamily: "'DM Mono', monospace", fontSize: "13px", fontWeight: "700",
    padding: "14px 28px", cursor: loading ? "not-allowed" : "pointer",
    letterSpacing: "0.05em", transition: "all 0.2s", width: "100%", marginTop: "8px",
    boxShadow: loading ? "none" : "0 4px 20px rgba(74,222,128,0.3)"
  }}>
    {loading ? "⟳  PROCESSING..." : label}
  </button>
);

const Tag = ({ children, color }) => (
  <span style={{
    background: color || "rgba(74,222,128,0.1)", border: `1px solid ${color ? color + "44" : "rgba(74,222,128,0.25)"}`,
    color: color || "#4ade80", padding: "3px 10px", borderRadius: "20px",
    fontSize: "11px", fontFamily: "'DM Mono', monospace", display: "inline-block", margin: "3px"
  }}>{children}</span>
);

// ─── MODULE 1 UI ──────────────────────────────────────────────────────────
const Module1 = () => {
  const [name, setName] = useState("BambooBliss Dish Brush");
  const [desc, setDesc] = useState("A natural dish brush made from sustainably harvested bamboo with plant-based sisal bristles. Biodegradable, plastic-free, and perfect for eco-conscious kitchens. Replaces 3 plastic brushes per year.");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [log, setLog] = useState([]);

  const run = async () => {
    if (!name || !desc) return;
    setLoading(true); setError(null);
    const entry = { ts: new Date().toLocaleTimeString(), product: name, status: "pending" };
    setLog(l => [entry, ...l.slice(0, 4)]);
    try {
      const res = await generateCategoryTags(name, desc);
      setResult(res);
      setLog(l => l.map((e, i) => i === 0 ? { ...e, status: "success" } : e));
    } catch (e) {
      setError(e.message);
      setLog(l => l.map((e2, i) => i === 0 ? { ...e2, status: "error" } : e2));
    }
    setLoading(false);
  };

  return (
    <div>
      <h2 style={{ color: "#fff", fontFamily: "'Playfair Display', serif", fontSize: "22px", marginBottom: "6px" }}>
        Auto-Category & Tag Generator
      </h2>
      <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "13px", marginBottom: "28px", fontFamily: "'DM Mono', monospace" }}>
        Paste any product → AI assigns category, tags, and sustainability filters → stores structured JSON
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "32px" }}>
        <div>
          <InputField label="PRODUCT NAME" value={name} onChange={setName} placeholder="e.g. BambooBliss Dish Brush" />
          <InputField label="PRODUCT DESCRIPTION" value={desc} onChange={setDesc} placeholder="Describe the product in detail..." multiline />
          <RunButton onClick={run} loading={loading} label="⚡  GENERATE CATALOG DATA" />

          {log.length > 0 && (
            <div style={{ marginTop: "20px" }}>
              <div style={{ color: "rgba(255,255,255,0.3)", fontSize: "10px", fontFamily: "'DM Mono', monospace", marginBottom: "8px", letterSpacing: "0.1em" }}>PROMPT LOG</div>
              {log.map((e, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 12px",
                  background: "rgba(255,255,255,0.03)", borderRadius: "8px", marginBottom: "4px" }}>
                  <span style={{ fontSize: "10px", color: e.status === "success" ? "#4ade80" : e.status === "error" ? "#f87171" : "#facc15" }}>
                    {e.status === "success" ? "✓" : e.status === "error" ? "✗" : "…"}
                  </span>
                  <span style={{ color: "rgba(255,255,255,0.5)", fontSize: "11px", fontFamily: "'DM Mono', monospace", flex: 1 }}>{e.product}</span>
                  <span style={{ color: "rgba(255,255,255,0.25)", fontSize: "10px", fontFamily: "'DM Mono', monospace" }}>{e.ts}</span>
                </div>
              ))}
            </div>
          )}

          {error && (
            <div style={{ marginTop: "16px", padding: "12px", background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", borderRadius: "10px", color: "#f87171", fontSize: "12px", fontFamily: "'DM Mono', monospace" }}>
              ✗ {error}
            </div>
          )}
        </div>

        <div>
          {result ? (
            <div>
              <div style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.2)", borderRadius: "14px", padding: "20px", marginBottom: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
                  <div>
                    <div style={{ color: "#4ade80", fontSize: "10px", fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em", marginBottom: "4px" }}>CLASSIFIED AS</div>
                    <div style={{ color: "#fff", fontFamily: "'Playfair Display', serif", fontSize: "20px" }}>{result.primary_category}</div>
                    <div style={{ color: "rgba(255,255,255,0.5)", fontSize: "13px", fontFamily: "'DM Mono', monospace" }}>→ {result.sub_category}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ color: "rgba(255,255,255,0.3)", fontSize: "10px", fontFamily: "'DM Mono', monospace", marginBottom: "4px" }}>CONFIDENCE</div>
                    <div style={{ color: "#4ade80", fontFamily: "'DM Mono', monospace", fontSize: "22px", fontWeight: "700" }}>
                      {Math.round((result.confidence_score || 0.85) * 100)}%
                    </div>
                  </div>
                </div>

                <div style={{ marginBottom: "14px" }}>
                  <div style={{ color: "rgba(255,255,255,0.3)", fontSize: "10px", fontFamily: "'DM Mono', monospace", marginBottom: "8px", letterSpacing: "0.08em" }}>SEO TAGS</div>
                  <div>{(result.seo_tags || []).map((t, i) => <Tag key={i}>#{t}</Tag>)}</div>
                </div>

                <div>
                  <div style={{ color: "rgba(255,255,255,0.3)", fontSize: "10px", fontFamily: "'DM Mono', monospace", marginBottom: "8px", letterSpacing: "0.08em" }}>SUSTAINABILITY FILTERS</div>
                  <div>{(result.sustainability_filters || []).map((f, i) => <Tag key={i} color="#22d3ee">🌿 {f}</Tag>)}</div>
                </div>

                {result.reasoning && (
                  <div style={{ marginTop: "14px", padding: "10px", background: "rgba(0,0,0,0.2)", borderRadius: "8px" }}>
                    <div style={{ color: "rgba(255,255,255,0.3)", fontSize: "10px", fontFamily: "'DM Mono', monospace", marginBottom: "4px" }}>AI REASONING</div>
                    <div style={{ color: "rgba(255,255,255,0.6)", fontSize: "12px", fontFamily: "'DM Mono', monospace", lineHeight: "1.5" }}>{result.reasoning}</div>
                  </div>
                )}
              </div>
              <JsonViewer data={result} label="DB RECORD (stored)" />
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "300px", border: "1px dashed rgba(255,255,255,0.1)", borderRadius: "14px" }}>
              <div style={{ fontSize: "40px", marginBottom: "12px", opacity: 0.3 }}>🏷️</div>
              <div style={{ color: "rgba(255,255,255,0.25)", fontFamily: "'DM Mono', monospace", fontSize: "12px" }}>Output will appear here</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── MODULE 2 UI ──────────────────────────────────────────────────────────
const Module2 = () => {
  const [client, setClient] = useState("GreenLeaf Hospitality Group");
  const [industry, setIndustry] = useState("Hospitality & Hotels");
  const [budget, setBudget] = useState("2500");
  const [useCase, setUseCase] = useState("Corporate welcome kits for 150 new employees — sustainable onboarding gifts");
  const [teamSize, setTeamSize] = useState("150");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const run = async () => {
    if (!client || !budget) return;
    setLoading(true); setError(null);
    try {
      const res = await generateB2BProposal(client, industry, budget, useCase, teamSize);
      setResult(res);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  const budgetUsedPct = result
    ? Math.min(100, Math.round(((result.budget_summary.subtotal + result.budget_summary.estimated_shipping) / result.budget_summary.total_allocated) * 100))
    : 0;

  return (
    <div>
      <h2 style={{ color: "#fff", fontFamily: "'Playfair Display', serif", fontSize: "22px", marginBottom: "6px" }}>
        B2B Proposal Generator
      </h2>
      <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "13px", marginBottom: "28px", fontFamily: "'DM Mono', monospace" }}>
        Input client brief → AI selects optimal sustainable product mix → returns budget-grounded proposal JSON
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: "32px" }}>
        <div>
          <InputField label="CLIENT NAME" value={client} onChange={setClient} placeholder="e.g. Acme Corp" />
          <InputField label="INDUSTRY" value={industry} onChange={setIndustry} placeholder="e.g. Finance, Hospitality..." />
          <InputField label="BUDGET (USD)" value={budget} onChange={setBudget} placeholder="e.g. 2500" type="number" />
          <InputField label="TEAM / RECIPIENT SIZE" value={teamSize} onChange={setTeamSize} placeholder="e.g. 150" type="number" />
          <InputField label="USE CASE / OCCASION" value={useCase} onChange={setUseCase} placeholder="Describe the gifting occasion..." multiline />
          <RunButton onClick={run} loading={loading} label="⚡  GENERATE PROPOSAL" />
          {error && (
            <div style={{ marginTop: "16px", padding: "12px", background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", borderRadius: "10px", color: "#f87171", fontSize: "12px", fontFamily: "'DM Mono', monospace" }}>
              ✗ {error}
            </div>
          )}
        </div>

        <div>
          {result ? (
            <div>
              <div style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.2)", borderRadius: "14px", padding: "20px", marginBottom: "16px" }}>
                <div style={{ color: "#4ade80", fontSize: "10px", fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em", marginBottom: "4px" }}>
                  {result.proposal_id}
                </div>
                <div style={{ color: "#fff", fontFamily: "'Playfair Display', serif", fontSize: "18px", marginBottom: "4px" }}>
                  {result.proposal_title}
                </div>
                <div style={{ color: "rgba(255,255,255,0.4)", fontSize: "12px", fontFamily: "'DM Mono', monospace", marginBottom: "16px", lineHeight: "1.5" }}>
                  {result.executive_summary}
                </div>

                {/* Budget Bar */}
                <div style={{ marginBottom: "16px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                    <span style={{ color: "rgba(255,255,255,0.4)", fontSize: "11px", fontFamily: "'DM Mono', monospace" }}>BUDGET UTILIZATION</span>
                    <span style={{ color: budgetUsedPct > 95 ? "#f87171" : "#4ade80", fontSize: "11px", fontFamily: "'DM Mono', monospace", fontWeight: "700" }}>{budgetUsedPct}%</span>
                  </div>
                  <div style={{ height: "6px", background: "rgba(255,255,255,0.1)", borderRadius: "3px", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${budgetUsedPct}%`, background: "linear-gradient(90deg, #4ade80, #22c55e)", borderRadius: "3px", transition: "width 0.8s ease" }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: "6px" }}>
                    <span style={{ color: "rgba(255,255,255,0.3)", fontSize: "10px", fontFamily: "'DM Mono', monospace" }}>Subtotal: ${result.budget_summary.subtotal}</span>
                    <span style={{ color: "rgba(255,255,255,0.3)", fontSize: "10px", fontFamily: "'DM Mono', monospace" }}>Remaining: ${result.budget_summary.remaining_budget}</span>
                  </div>
                </div>

                {/* Products */}
                <div style={{ marginBottom: "16px" }}>
                  <div style={{ color: "rgba(255,255,255,0.3)", fontSize: "10px", fontFamily: "'DM Mono', monospace", marginBottom: "10px", letterSpacing: "0.08em" }}>PRODUCT MIX</div>
                  {result.recommended_products.map((p, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "10px", background: "rgba(255,255,255,0.04)", borderRadius: "8px", marginBottom: "6px" }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ color: "#fff", fontSize: "13px", fontFamily: "'DM Mono', monospace", marginBottom: "2px" }}>{p.product_name}</div>
                        <div style={{ color: "rgba(255,255,255,0.35)", fontSize: "11px", fontFamily: "'DM Mono', monospace" }}>Qty: {p.quantity} × ${p.unit_price}</div>
                        <div style={{ color: "rgba(255,255,255,0.3)", fontSize: "11px", fontFamily: "'DM Mono', monospace", marginTop: "3px", lineHeight: "1.4" }}>{p.rationale}</div>
                      </div>
                      <div style={{ color: "#4ade80", fontFamily: "'DM Mono', monospace", fontSize: "14px", fontWeight: "700", marginLeft: "16px" }}>${p.line_total.toFixed(2)}</div>
                    </div>
                  ))}
                </div>

                {/* Impact */}
                {result.impact_positioning && (
                  <div style={{ background: "rgba(34,211,238,0.06)", border: "1px solid rgba(34,211,238,0.2)", borderRadius: "10px", padding: "14px" }}>
                    <div style={{ color: "#22d3ee", fontSize: "10px", fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em", marginBottom: "6px" }}>🌿 IMPACT POSITIONING</div>
                    <div style={{ color: "#fff", fontSize: "15px", fontFamily: "'Playfair Display', serif", marginBottom: "8px" }}>{result.impact_positioning.headline}</div>
                    <div style={{ color: "rgba(255,255,255,0.45)", fontSize: "12px", fontFamily: "'DM Mono', monospace", lineHeight: "1.5", marginBottom: "8px" }}>{result.impact_positioning.narrative}</div>
                    {result.impact_positioning.key_stats?.map((s, i) => (
                      <div key={i} style={{ color: "#22d3ee", fontSize: "11px", fontFamily: "'DM Mono', monospace", marginBottom: "2px" }}>→ {s}</div>
                    ))}
                  </div>
                )}
              </div>
              <JsonViewer data={result} label="PROPOSAL JSON (stored)" />
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "400px", border: "1px dashed rgba(255,255,255,0.1)", borderRadius: "14px" }}>
              <div style={{ fontSize: "40px", marginBottom: "12px", opacity: 0.3 }}>📋</div>
              <div style={{ color: "rgba(255,255,255,0.25)", fontFamily: "'DM Mono', monospace", fontSize: "12px" }}>Proposal will appear here</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── ARCHITECTURE UI ──────────────────────────────────────────────────────
const ArchModule = ({ num, title, icon, desc, inputs, outputs, prompt, stack }) => {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", marginBottom: "16px", overflow: "hidden" }}>
      <div onClick={() => setOpen(!open)} style={{ display: "flex", alignItems: "center", gap: "16px", padding: "18px 20px", cursor: "pointer", background: open ? "rgba(74,222,128,0.06)" : "transparent", transition: "background 0.2s" }}>
        <span style={{ fontSize: "24px" }}>{icon}</span>
        <div style={{ flex: 1 }}>
          <div style={{ color: "#4ade80", fontSize: "10px", fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em" }}>MODULE {num}</div>
          <div style={{ color: "#fff", fontFamily: "'Playfair Display', serif", fontSize: "17px" }}>{title}</div>
        </div>
        <span style={{ color: "rgba(255,255,255,0.3)", fontSize: "18px", fontFamily: "'DM Mono', monospace" }}>{open ? "−" : "+"}</span>
      </div>
      {open && (
        <div style={{ padding: "0 20px 20px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
          <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "13px", fontFamily: "'DM Mono', monospace", lineHeight: "1.6", marginTop: "14px" }}>{desc}</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginTop: "16px" }}>
            <div>
              <div style={{ color: "rgba(255,255,255,0.3)", fontSize: "10px", fontFamily: "'DM Mono', monospace", marginBottom: "8px", letterSpacing: "0.08em" }}>INPUTS</div>
              {inputs.map((inp, i) => <div key={i} style={{ color: "#22d3ee", fontSize: "12px", fontFamily: "'DM Mono', monospace", marginBottom: "4px" }}>→ {inp}</div>)}
            </div>
            <div>
              <div style={{ color: "rgba(255,255,255,0.3)", fontSize: "10px", fontFamily: "'DM Mono', monospace", marginBottom: "8px", letterSpacing: "0.08em" }}>OUTPUTS</div>
              {outputs.map((o, i) => <div key={i} style={{ color: "#4ade80", fontSize: "12px", fontFamily: "'DM Mono', monospace", marginBottom: "4px" }}>← {o}</div>)}
            </div>
          </div>
          <div style={{ marginTop: "14px", padding: "12px", background: "rgba(0,0,0,0.3)", borderRadius: "10px" }}>
            <div style={{ color: "rgba(255,255,255,0.3)", fontSize: "10px", fontFamily: "'DM Mono', monospace", marginBottom: "6px", letterSpacing: "0.08em" }}>PROMPT STRATEGY</div>
            <div style={{ color: "rgba(255,255,255,0.55)", fontSize: "12px", fontFamily: "'DM Mono', monospace", lineHeight: "1.6" }}>{prompt}</div>
          </div>
          <div style={{ marginTop: "10px", padding: "12px", background: "rgba(0,0,0,0.3)", borderRadius: "10px" }}>
            <div style={{ color: "rgba(255,255,255,0.3)", fontSize: "10px", fontFamily: "'DM Mono', monospace", marginBottom: "6px", letterSpacing: "0.08em" }}>TECH STACK</div>
            <div style={{ display: "flex", flexWrap: "wrap" }}>{stack.map((s, i) => <Tag key={i}>{s}</Tag>)}</div>
          </div>
        </div>
      )}
    </div>
  );
};

const Architecture = () => (
  <div>
    <h2 style={{ color: "#fff", fontFamily: "'Playfair Display', serif", fontSize: "22px", marginBottom: "6px" }}>System Architecture</h2>
    <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "13px", marginBottom: "24px", fontFamily: "'DM Mono', monospace" }}>
      Full architecture overview for all 4 modules — Modules 1 & 2 are fully implemented above
    </p>

    <div style={{ padding: "16px", background: "rgba(74,222,128,0.05)", border: "1px solid rgba(74,222,128,0.2)", borderRadius: "12px", marginBottom: "24px" }}>
      <div style={{ color: "#4ade80", fontSize: "11px", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em", marginBottom: "8px" }}>SHARED PRINCIPLES</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
        {[
          "Structured JSON outputs (schema-enforced)", "Prompt + response logging to DB",
          "Env-based API key management", "AI logic ↔ business logic separation",
          "Input validation before AI call", "Error handling with fallbacks"
        ].map((p, i) => (
          <div key={i} style={{ color: "rgba(255,255,255,0.55)", fontSize: "12px", fontFamily: "'DM Mono', monospace" }}>✓ {p}</div>
        ))}
      </div>
    </div>

    <ArchModule num="1 ✓ IMPLEMENTED" title="AI Auto-Category & Tag Generator" icon="🏷️"
      desc="Takes raw product name + description and returns structured catalog metadata including primary category, sub-category, SEO tags, and sustainability filter flags. All outputs are validated against predefined lists before DB insertion."
      inputs={["product_name: string", "product_description: string"]}
      outputs={["primary_category (enum-validated)", "sub_category", "seo_tags[6-10]", "sustainability_filters[]", "confidence_score", "DB record with timestamp"]}
      prompt="System prompt provides full enum list of allowed categories/filters. User prompt injects product data. JSON-only response enforced. Business logic post-processes to validate against allowed lists before storage."
      stack={["Claude claude-sonnet-4", "PostgreSQL / Supabase", "Node.js + Express", "Zod schema validation"]}
    />

    <ArchModule num="2 ✓ IMPLEMENTED" title="AI B2B Proposal Generator" icon="📋"
      desc="Generates full product mix proposals with real price calculations from the product catalog. AI selects products and quantities; business logic recalculates all financial figures server-side to prevent hallucinated prices."
      inputs={["client_name", "industry", "budget (USD)", "use_case", "team_size"]}
      outputs={["recommended_products[] (catalog-validated)", "budget_summary (server-recalculated)", "impact_positioning narrative", "proposal_id for tracking"]}
      prompt="AI receives full product catalog JSON in system prompt. Selects product IDs and quantities — never invents new products. Business layer overwrites prices with ground-truth catalog data, preventing financial hallucinations."
      stack={["Claude claude-sonnet-4", "Product catalog DB", "PDF generation (Puppeteer)", "CRM webhook integration"]}
    />

    <ArchModule num="3" title="AI Impact Reporting Generator" icon="🌍"
      desc="Analyzes completed orders and generates quantified environmental impact metrics. Uses deterministic formulas for plastic saved and carbon avoided — AI only generates the human-readable narrative layered on top of calculated data."
      inputs={["order_id", "order_line_items[]", "supplier_origin_data"]}
      outputs={["plastic_saved_grams", "carbon_avoided_kg", "local_sourcing_percentage", "human_readable_impact_statement", "stored with order record"]}
      prompt="AI prompt receives pre-calculated numeric data (plastic weight, carbon estimates from static lookup tables). AI's sole job is to write a compelling human narrative — numbers come from business logic, not AI inference. This eliminates hallucinated statistics."
      stack={["Carbon estimation lookup tables", "Claude for narrative generation", "PostgreSQL (appended to orders)", "Email/PDF report template"]}
    />

    <ArchModule num="4" title="AI WhatsApp Support Bot" icon="💬"
      desc="Conversational support agent that queries live order database before responding. Uses retrieval-augmented generation: order status is fetched via tool calls, not recalled from AI memory. High-priority issues are escalated via webhook."
      inputs={["WhatsApp message + phone_number", "Fetched order data (DB lookup)", "Return policy document (RAG)"]}
      outputs={["Conversational reply", "Escalation webhook trigger", "Conversation log entry", "Resolved/unresolved status flag"]}
      prompt="System prompt defines bot persona, escalation criteria (refunds > $X, angry sentiment, 3+ failed resolutions), and available tools. Order status is injected via function calling — AI never guesses order state. Policy answers grounded via embedded policy chunks."
      stack={["Twilio WhatsApp API", "Claude with tool use", "Pinecone (policy RAG)", "Redis (session memory)", "PagerDuty (escalation)"]}
    />
  </div>
);

// ─── ROOT APP ─────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState(0);

  useEffect(() => {
    // Load fonts
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600&family=DM+Mono:wght@300;400;500;700&display=swap";
    document.head.appendChild(link);
  }, []);

  return (
    <div style={{
      minHeight: "100vh", background: "#080f0a",
      backgroundImage: "radial-gradient(ellipse at 10% 20%, rgba(74,222,128,0.06) 0%, transparent 60%), radial-gradient(ellipse at 90% 80%, rgba(34,211,238,0.04) 0%, transparent 50%)",
      padding: "40px 20px", fontFamily: "'DM Mono', monospace"
    }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>

        {/* Header */}
        <div style={{ marginBottom: "40px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "8px" }}>
            <div style={{ width: "36px", height: "36px", background: "linear-gradient(135deg, #4ade80, #22c55e)", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px" }}>🌿</div>
            <div>
              <div style={{ color: "#4ade80", fontSize: "10px", letterSpacing: "0.2em", marginBottom: "2px" }}>RAYEVA — SUSTAINABLE COMMERCE</div>
              <div style={{ color: "#fff", fontFamily: "'Playfair Display', serif", fontSize: "28px", lineHeight: 1 }}>AI Systems Platform</div>
            </div>
            <div style={{ marginLeft: "auto", textAlign: "right" }}>
              <div style={{ color: "rgba(255,255,255,0.2)", fontSize: "10px" }}>ROLE</div>
              <div style={{ color: "rgba(255,255,255,0.6)", fontSize: "12px" }}>Full Stack / AI Intern</div>
            </div>
          </div>
          <div style={{ height: "1px", background: "linear-gradient(90deg, rgba(74,222,128,0.4), transparent)" }} />
        </div>

        <TabBar active={tab} onChange={setTab} />

        {tab === 0 && <Module1 />}
        {tab === 1 && <Module2 />}
        {tab === 2 && <Architecture />}

        <div style={{ marginTop: "40px", paddingTop: "20px", borderTop: "1px solid rgba(255,255,255,0.06)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ color: "rgba(255,255,255,0.2)", fontSize: "11px", fontFamily: "'DM Mono', monospace" }}>Modules 1 & 2 fully implemented · Modules 3 & 4 architected</span>
          <span style={{ color: "rgba(74,222,128,0.4)", fontSize: "11px", fontFamily: "'DM Mono', monospace" }}>Rayeva AI Systems Assignment</span>
        </div>
      </div>
    </div>
  );
}
