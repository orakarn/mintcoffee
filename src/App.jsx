import { useState, useEffect, useRef } from "react";

const grindOptions = ["Extra-coarse", "Coarse", "Medium-coarse", "Medium", "Medium-fine", "Fine", "Extra-fine"];

const emptyForm = {
  name: "",
  grindSize: "Medium-fine",
  temperature: 93,
  totalWater: 250,
  coffeeAmount: 15,
  isIced: false,
  icePerCup: 70,
  reference: "",
  steps: [{ time: "", action: "", pour: "", note: "" }],
};

const defaultRecipes = [
  {
    id: 1,
    name: "Classic V60",
    tag: "Pour Over",
    grindSize: "Medium-fine",
    temperature: 93,
    totalWater: 250,
    coffeeAmount: 15,
    isIced: false,
    reference: "",
    isCustom: false,
    steps: (coffee, water) => [
      { time: "0:00", action: "Bloom", pour: Math.round(coffee * 2), note: "Gentle pour, wait 30s" },
      { time: "0:30", action: "1st Pour", pour: Math.round(water * 0.4), note: "Slow spiral" },
      { time: "1:30", action: "2nd Pour", pour: Math.round(water * 0.3), note: "Maintain level" },
      { time: "2:30", action: "3rd Pour", pour: Math.round(water - coffee * 2 - water * 0.4 - water * 0.3), note: "Final pour" },
    ],
  },
  {
    id: 2,
    name: "Kurasu Kyoto \u2014 Iced Pour-Over (V60)",
    tag: "Iced",
    grindSize: "Fine",
    temperature: 91,
    totalWater: 150,
    coffeeAmount: 16,
    isIced: true,
    icePerCup: 70,
    reference: "https://youtu.be/B0twDujnvpc",
    isCustom: false,
    steps: (coffee, water, ice) => [
      { time: "0:00", action: "1st Pour", pour: 40, note: "Start timer. Pour water for 10 seconds." },
      { time: "0:10", action: "Stir", pour: 0, note: "Stir 2–3 times with a spoon to ensure all grounds are wet." },
      { time: "0:40", action: "2nd Pour", pour: 60, note: "Pour for 10 seconds with more strength to extract sweetness." },
      { time: "1:10", action: "3rd Pour", pour: 50, note: "Pour gently and carefully for 10 seconds." },
      { time: "1:20", action: "Stir", pour: 0, note: "Stir the surface once in a circular motion with a spoon." },
      { time: "2:10", action: "Finish", pour: 0, note: "Target finish time. Remove the dripper." },
    ],
  },
  {
    id: 3,
    name: "Kalita Wave",
    tag: "Pour Over",
    grindSize: "Medium",
    temperature: 93,
    totalWater: 300,
    coffeeAmount: 18,
    isIced: false,
    reference: "",
    isCustom: false,
    steps: (coffee, water) => [
      { time: "0:00", action: "Bloom", pour: Math.round(coffee * 2), note: "Saturate grounds evenly, wait 45s" },
      { time: "0:45", action: "1st Pour", pour: Math.round(water * 0.3), note: "Slow circular pour from centre" },
      { time: "1:30", action: "2nd Pour", pour: Math.round(water * 0.3), note: "Maintain flat bed of grounds" },
      { time: "2:15", action: "3rd Pour", pour: Math.round(water - coffee * 2 - water * 0.3 - water * 0.3), note: "Final pour, allow to drain fully" },
    ],
  },
];

const palette = {
  bg: "#FBF6EE",
  card: "#F0EAE0",
  border: "#C8B89A",
  brown: "#8B6320",
  brownDark: "#5C3D0A",
  teal: "#2E7A8C",
  sky: "#4AACE0",
  text: "#3D2B0A",
  muted: "#7A6245",
  white: "#FAF6F0",
};

function getDynamicGreeting() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 9) return "\uD83C\uDF05 Rise & Grind";
  if (hour >= 9 && hour < 12) return "\u2615 Morning Coffee Time";
  if (hour >= 12 && hour < 14) return "\uD83C\uDF43 Afternoon Pick-Me-Up";
  if (hour >= 14 && hour < 17) return "\u2615 Still Going?";
  if (hour >= 17 && hour < 20) return "\uD83C\uDF07 Evening Brew";
  return "\uD83C\uDF19 Late Night Brew";
}

function RatioDisplay({ water, coffee, ice, isIced }) {
  if (!coffee || coffee === 0) return <span>\u2014</span>;
  const ratio = (water / coffee).toFixed(1);
  if (isIced && ice) {
    const iceRatio = (ice / coffee).toFixed(1);
    return <span>1 : {ratio} water + {iceRatio} ice</span>;
  }
  return <span>1 : {ratio}</span>;
}

export default function FilterCoffeeCalculator() {
  const [recipes, setRecipes] = useState(() => {
    try {
      const saved = localStorage.getItem("mintcoffee_recipes");
      if (saved) {
        const parsed = JSON.parse(saved);
        return [
          ...defaultRecipes,
          ...parsed.filter((r) => r.isCustom),
        ];
      }
    } catch (e) {}
    return defaultRecipes;
  });
  const [selectedId, setSelectedId] = useState(1);
  const [portion, setPortion] = useState(1);
  const [activeTab, setActiveTab] = useState("brew");
  const [showForm, setShowForm] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const customOnly = recipes.filter((r) => r.isCustom);
    localStorage.setItem("mintcoffee_recipes", JSON.stringify(customOnly));
  }, [recipes]);

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));
  const setStep = (i, key, val) => setForm((f) => {
    const steps = [...f.steps];
    steps[i] = { ...steps[i], [key]: val };
    return { ...f, steps };
  });
  const addStep = () => setForm((f) => ({ ...f, steps: [...f.steps, { time: "", action: "", pour: "", note: "" }] }));
  const removeStep = (i) => setForm((f) => ({ ...f, steps: f.steps.filter((_, idx) => idx !== i) }));

  const saveRecipe = () => {
    if (!form.name.trim()) return;
    if (editingRecipe) {
      setRecipes((r) => r.map((rec) => rec.id === editingRecipe ? { ...form, id: editingRecipe, isCustom: true } : rec));
      setEditingRecipe(null);
    } else {
      const newRecipe = { ...form, id: Date.now(), isCustom: true };
      setRecipes((r) => [...r, newRecipe]);
      setSelectedId(newRecipe.id);
    }
    setShowForm(false);
    setForm({ ...emptyForm });
  };

  const deleteRecipe = (id) => {
    setRecipes((r) => r.filter((rec) => rec.id !== id));
    if (selectedId === id) {
      const remaining = recipes.filter((r) => r.id !== id);
      setSelectedId(remaining[0]?.id ?? defaultRecipes[0].id);
    }
  };

  const selectedRecipe = recipes.find((r) => r.id === selectedId);
  const water = selectedRecipe ? Math.round(selectedRecipe.totalWater * portion) : 0;
  const coffee = selectedRecipe ? Math.round(selectedRecipe.coffeeAmount * portion) : 0;
  const ice = selectedRecipe && selectedRecipe.isIced ? Math.round(selectedRecipe.icePerCup * portion) : 0;

  const steps = selectedRecipe
    ? selectedRecipe.isCustom
      ? selectedRecipe.steps.map((s) => ({ ...s, pour: s.pour ? Math.round(Number(s.pour) * portion) : 0 }))
      : selectedRecipe.isIced
        ? selectedRecipe.steps(coffee, water, ice)
        : selectedRecipe.steps(coffee, water)
    : [];

  const customRecipes = recipes.filter((r) => r.isCustom);

  const tabStyle = (tab) => ({
    padding: "10px 24px",
    fontSize: 13,
    fontWeight: 500,
    fontFamily: "Georgia, serif",
    border: "none",
    borderBottom: activeTab === tab ? `2px solid ${palette.brown}` : "2px solid transparent",
    background: "transparent",
    color: activeTab === tab ? palette.brownDark : palette.muted,
    cursor: "pointer",
  });

  const inputStyle = {
    width: "100%",
    minWidth: 0,
    border: `1px solid ${palette.border}`,
    borderRadius: 12,
    padding: "10px 14px",
    fontSize: 13,
    background: palette.bg,
    color: palette.text,
    fontFamily: "Georgia, serif",
    boxSizing: "border-box",
    outline: "none",
  };

  return (
    <div style={{ minHeight: "100vh", backgroundColor: palette.bg, fontFamily: "Georgia, serif" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "40px 20px" }}>

        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 28, fontWeight: 300, color: palette.brownDark, letterSpacing: 1, margin: 0 }}>{getDynamicGreeting()}</h1>
          <p style={{ color: palette.muted, fontSize: 13, marginTop: 4 }}>Filter Coffee Calculator</p>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", borderBottom: `1px solid ${palette.border}`, marginBottom: 24 }}>
          <button style={tabStyle("brew")} onClick={() => setActiveTab("brew")}>Brew Calculator</button>
          <button style={tabStyle("myrecipes")} onClick={() => setActiveTab("myrecipes")}>
            My Recipes
            {customRecipes.length > 0 && (
              <span style={{ marginLeft: 6, background: palette.brown, color: palette.white, borderRadius: 10, fontSize: 10, padding: "1px 7px" }}>
                {customRecipes.length}
              </span>
            )}
          </button>
        </div>

        {/* BREW TAB */}
        {activeTab === "brew" && (
          <>
            <div style={{ background: palette.card, border: `1px solid ${palette.border}`, borderRadius: 16, padding: 24, marginBottom: 24 }}>
              <p style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: palette.muted, fontWeight: "bold", marginBottom: 16 }}>Brew Settings</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>

                {/* Custom Dropdown */}
                <div ref={dropdownRef} style={{ flex: 1, minWidth: 200, position: "relative" }}>
                  <p style={{ fontSize: 11, color: palette.muted, marginBottom: 8 }}>Brew Method</p>
                  <div
                    onClick={() => setDropdownOpen((o) => !o)}
                    style={{
                      padding: "10px 14px",
                      borderRadius: 12,
                      border: `1px solid ${palette.border}`,
                      background: palette.white,
                      color: palette.brownDark,
                      fontSize: 13,
                      fontFamily: "Georgia, serif",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      userSelect: "none",
                    }}
                  >
                    <span>{selectedRecipe?.name}{selectedRecipe?.isCustom ? " \u2746" : ""}</span>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ flexShrink: 0, transition: "transform 0.2s", transform: dropdownOpen ? "rotate(180deg)" : "rotate(0deg)" }}>
                      <path d="M2 4l4 4 4-4" stroke={palette.muted} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  {dropdownOpen && (
                    <div style={{
                      position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0,
                      background: palette.white, border: `1px solid ${palette.border}`,
                      borderRadius: 12, boxShadow: "0 4px 16px rgba(61,43,10,0.12)", zIndex: 20, overflow: "hidden",
                    }}>
                      {recipes.map((r) => (
                        <div
                          key={r.id}
                          onClick={() => { setSelectedId(r.id); setDropdownOpen(false); }}
                          style={{
                            padding: "10px 14px", fontSize: 13, fontFamily: "Georgia, serif",
                            color: r.id === selectedId ? palette.brown : palette.brownDark,
                            background: r.id === selectedId ? palette.card : "transparent",
                            cursor: "pointer",
                            fontWeight: r.id === selectedId ? 500 : 400,
                          }}
                        >
                          {r.name}{r.isCustom ? " \u2746" : ""}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Cups */}
                <div style={{ minWidth: 180 }}>
                  <p style={{ fontSize: 11, color: palette.muted, marginBottom: 8 }}>Number of Cups</p>
                  <div style={{ display: "flex", gap: 8 }}>
                    {[1, 2, 3, 4].map((n) => (
                      <button key={n} onClick={() => setPortion(n)} style={{
                        flex: 1, padding: "10px 0", borderRadius: 12, fontSize: 13,
                        fontWeight: 500, border: "none", cursor: "pointer", fontFamily: "Georgia, serif",
                        background: portion === n ? palette.teal : "#D9CEBC",
                        color: portion === n ? palette.white : palette.brownDark,
                      }}>{n}</button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {selectedRecipe && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                {/* Overview */}
                <div style={{ background: palette.card, border: `1px solid ${palette.border}`, borderRadius: 16, padding: 24 }}>
                  <p style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: palette.muted, fontWeight: "bold", marginBottom: 16 }}>Recipe Overview</p>
                  <h2 style={{ fontSize: 20, fontWeight: 300, color: palette.brownDark, marginBottom: 16 }}>{selectedRecipe.name}</h2>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {[
                      ["Grind Size", selectedRecipe.grindSize],
                      ["Temperature", `${selectedRecipe.temperature}\u00b0C`],
                      ["Water", `${water}g`],
                      ["Coffee", `${coffee}g`],
                      ...(selectedRecipe.isIced ? [["Ice", `${ice}g`]] : []),
                      ["Ratio", null],
                    ].map(([label, value], i) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                        <span style={{ color: palette.muted }}>{label}</span>
                        <span style={{ color: palette.brownDark, fontWeight: 500 }}>
                          {value ?? <RatioDisplay water={selectedRecipe.totalWater} coffee={selectedRecipe.coffeeAmount} ice={selectedRecipe.icePerCup} isIced={selectedRecipe.isIced} />}
                        </span>
                      </div>
                    ))}
                  </div>
                  {selectedRecipe.reference && (
                    <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${palette.border}` }}>
                      <a
                        href={selectedRecipe.reference}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontSize: 12, color: palette.teal, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}
                      >
                        <span style={{ fontSize: 14 }}>▶</span> Watch Reference Video
                      </a>
                    </div>
                  )}
                </div>

                {/* Steps */}
                <div style={{ background: palette.card, border: `1px solid ${palette.border}`, borderRadius: 16, padding: 24 }}>
                  <p style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: palette.muted, fontWeight: "bold", marginBottom: 16 }}>Step-by-Step Guide</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {steps.map((step, i) => {
                      const cumulative = steps.slice(0, i + 1).reduce((sum, s) => sum + (Number(s.pour) || 0), 0);
                      return (
                        <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                          <div style={{ width: 44, flexShrink: 0, fontSize: 11, color: palette.teal, fontFamily: "monospace", paddingTop: 2 }}>{step.time}</div>
                          <div style={{ flex: 1 }}>
                            <p style={{ fontSize: 13, fontWeight: 500, color: palette.brownDark, margin: 0 }}>
                              {step.action}{step.pour ? <span style={{ color: palette.sky }}> — {step.pour}g</span> : ""}
                            </p>
                            {step.note && <p style={{ fontSize: 11, color: palette.muted, marginTop: 2 }}>{step.note}</p>}
                          </div>
                          {step.pour ? (
                            <div style={{ textAlign: "right", flexShrink: 0 }}>
                              <p style={{ fontSize: 10, color: palette.muted, margin: 0 }}>total</p>
                              <p style={{ fontSize: 13, fontWeight: 600, color: palette.teal, margin: 0 }}>{cumulative}g</p>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* MY RECIPES TAB */}
        {activeTab === "myrecipes" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <p style={{ fontSize: 16, color: palette.brownDark, fontWeight: 300, margin: 0 }}>Your custom recipes</p>
                <p style={{ fontSize: 12, color: palette.muted, marginTop: 4 }}>Create, manage and brew your own recipes.</p>
              </div>
              <button onClick={() => setShowForm(true)} style={{
                padding: "10px 20px", borderRadius: 12, fontSize: 13, fontWeight: 500,
                background: palette.teal, color: palette.white, border: "none", cursor: "pointer", fontFamily: "Georgia, serif",
              }}>+ New Recipe</button>
            </div>

            {customRecipes.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 20px", background: palette.card, borderRadius: 16, border: `1px solid ${palette.border}` }}>
                <p style={{ fontSize: 32, marginBottom: 12 }}>📋</p>
                <p style={{ fontSize: 15, color: palette.brownDark, fontWeight: 300 }}>No custom recipes yet</p>
                <p style={{ fontSize: 13, color: palette.muted, marginTop: 4 }}>Hit "+ New Recipe" to create your first one.</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {customRecipes.map((r) => (
                  <div key={r.id} style={{ background: palette.card, border: `1px solid ${palette.border}`, borderRadius: 16, padding: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <p style={{ fontSize: 16, fontWeight: 400, color: palette.brownDark, margin: 0 }}>{r.name}</p>
                      <p style={{ fontSize: 12, color: palette.muted, marginTop: 4 }}>
                        {r.grindSize} · {r.temperature}°C · {r.coffeeAmount}g coffee · {r.totalWater}g water{r.isIced ? ` · ${r.icePerCup}g ice` : ""}
                      </p>
                      {r.reference && (
                        <a href={r.reference} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, color: palette.teal, textDecoration: "none" }}>
                          ▶ Reference
                        </a>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 10 }}>
                      <button onClick={() => { setForm({ name: r.name, grindSize: r.grindSize, temperature: r.temperature, totalWater: r.totalWater, coffeeAmount: r.coffeeAmount, isIced: r.isIced, icePerCup: r.icePerCup || 70, reference: r.reference || "", steps: r.steps.length ? r.steps : [{ time: "", action: "", pour: "", note: "" }] }); setEditingRecipe(r.id); setShowForm(true); }} style={{ padding: "8px 16px", borderRadius: 10, fontSize: 12, background: palette.teal, color: palette.white, border: "none", cursor: "pointer", fontFamily: "Georgia, serif" }}>Edit</button>
                      <button onClick={() => deleteRecipe(r.id)} style={{
                        padding: "8px 14px", borderRadius: 10, fontSize: 12,
                        background: "#f5e0e0", color: "#c0392b", border: "none", cursor: "pointer", fontFamily: "Georgia, serif",
                      }}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* NEW RECIPE MODAL */}
        {showForm && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(61,43,10,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 16 }}>
            <div style={{ background: palette.white, borderRadius: 20, boxShadow: "0 8px 40px rgba(61,43,10,0.2)", width: "100%", maxWidth: 860, height: "80vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>

              <div style={{ padding: "20px 32px", borderBottom: `1px solid ${palette.border}`, flexShrink: 0, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ fontSize: 20, fontWeight: 300, color: palette.brownDark, margin: 0 }}>{editingRecipe ? "Edit Recipe" : "New Recipe"}</h2>
                <button onClick={() => { setShowForm(false); setForm({ ...emptyForm }); setEditingRecipe(null); }} style={{ fontSize: 24, background: "none", border: "none", cursor: "pointer", color: palette.muted, lineHeight: 1 }}>&times;</button>
              </div>

              <div style={{ flex: 1, overflowY: "auto", padding: 32, display: "flex", flexDirection: "column", gap: 20 }}>
                <div>
                  <label style={{ fontSize: 11, color: palette.muted, display: "block", marginBottom: 6 }}>Recipe Name</label>
                  <input style={inputStyle} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. My V60" />
                </div>

                <div>
                  <label style={{ fontSize: 11, color: palette.muted, display: "block", marginBottom: 6 }}>Reference Link <span style={{ fontStyle: "italic" }}>(optional)</span></label>
                  <input style={inputStyle} value={form.reference} onChange={(e) => set("reference", e.target.value)} placeholder="e.g. https://youtu.be/..." />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontSize: 11, color: palette.muted, display: "block", marginBottom: 6 }}>Grind Size</label>
                    <select style={inputStyle} value={form.grindSize} onChange={(e) => set("grindSize", e.target.value)}>
                      {grindOptions.map((g) => <option key={g}>{g}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: palette.muted, display: "block", marginBottom: 6 }}>Temperature (\u00b0C)</label>
                    <input type="number" style={inputStyle} value={form.temperature} onChange={(e) => set("temperature", Number(e.target.value))} />
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input type="checkbox" id="iced" checked={form.isIced} onChange={(e) => set("isIced", e.target.checked)} style={{ width: 16, height: 16, accentColor: palette.teal }} />
                  <label htmlFor="iced" style={{ fontSize: 13, color: palette.text }}>Iced Recipe</label>
                </div>

                <div>
                  <p style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: palette.muted, fontWeight: "bold", marginBottom: 12 }}>Quantities (per cup)</p>
                  <div style={{ display: "grid", gridTemplateColumns: form.isIced ? "1fr 1fr 1fr" : "1fr 1fr", gap: 16 }}>
                    <div>
                      <label style={{ fontSize: 11, color: palette.muted, display: "block", marginBottom: 6 }}>Total Water (g)</label>
                      <input type="number" style={inputStyle} value={form.totalWater} onChange={(e) => set("totalWater", Number(e.target.value))} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, color: palette.muted, display: "block", marginBottom: 6 }}>Coffee (g)</label>
                      <input type="number" style={inputStyle} value={form.coffeeAmount} onChange={(e) => set("coffeeAmount", Number(e.target.value))} />
                    </div>
                    {form.isIced && (
                      <div>
                        <label style={{ fontSize: 11, color: palette.muted, display: "block", marginBottom: 6 }}>Ice (g)</label>
                        <input type="number" style={inputStyle} value={form.icePerCup} onChange={(e) => set("icePerCup", Number(e.target.value))} />
                      </div>
                    )}
                  </div>
                  <div style={{ marginTop: 12, background: "#D6E8EC", border: `1px solid ${palette.teal}`, borderRadius: 12, padding: "10px 16px", textAlign: "center" }}>
                    <p style={{ fontSize: 11, color: palette.teal, fontWeight: "bold", margin: 0 }}>Ratio Preview</p>
                    <p style={{ fontSize: 18, fontWeight: 300, color: palette.brownDark, marginTop: 4 }}>
                      <RatioDisplay water={form.totalWater} coffee={form.coffeeAmount} ice={form.icePerCup} isIced={form.isIced} />
                    </p>
                  </div>
                </div>

                <div>
                  <p style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: palette.muted, fontWeight: "bold", marginBottom: 12 }}>Brew Steps</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {form.steps.map((step, i) => (
                      <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr auto", gap: 8, alignItems: "center" }}>
                        <input style={inputStyle} placeholder="Time" value={step.time} onChange={(e) => setStep(i, "time", e.target.value)} />
                        <input style={inputStyle} placeholder="Action" value={step.action} onChange={(e) => setStep(i, "action", e.target.value)} />
                        <input type="number" style={inputStyle} placeholder="Pour (g)" value={step.pour} onChange={(e) => setStep(i, "pour", e.target.value)} />
                        <input style={inputStyle} placeholder="Note" value={step.note} onChange={(e) => setStep(i, "note", e.target.value)} />
                        <button onClick={() => removeStep(i)} style={{ background: "none", border: "none", cursor: "pointer", color: "#c0392b", fontSize: 18 }}>\u00d7</button>
                      </div>
                    ))}
                    <button onClick={addStep} style={{ fontSize: 12, color: palette.teal, background: "none", border: "none", cursor: "pointer", textAlign: "left", padding: 0 }}>+ Add Step</button>
                  </div>
                </div>
              </div>

              <div style={{ padding: "16px 32px", borderTop: `1px solid ${palette.border}`, flexShrink: 0, display: "flex", gap: 12 }}>
                <button onClick={saveRecipe} style={{ flex: 1, background: palette.teal, color: palette.white, border: "none", borderRadius: 12, padding: "12px 0", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "Georgia, serif" }}>{editingRecipe ? "Save Changes" : "Save Recipe"}</button>
                <button onClick={() => { setShowForm(false); setForm({ ...emptyForm }); setEditingRecipe(null); }} style={{ flex: 1, background: "#D9CEBC", color: palette.brownDark, border: "none", borderRadius: 12, padding: "12px 0", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "Georgia, serif" }}>Cancel</button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}