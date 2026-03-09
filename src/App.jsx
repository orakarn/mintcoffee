import { useState, useEffect, useRef } from "react";

const roastOptions = ["Light", "Medium-Light", "Medium", "Medium-Dark", "Dark"];
const processOptions = ["Washed", "Natural", "Honey", "Anaerobic", "Wet-Hulled", "Other"];
const flavorTagOptions = ["Floral", "Fruity", "Citrus", "Berry", "Chocolate", "Caramel", "Nutty", "Spicy", "Earthy", "Smoky", "Sweet", "Bright", "Clean", "Complex", "Winey"];

const emptyBeanForm = {
  name: "", origin: "", farm: "", roast: "Medium", process: "Washed",
  altitude: "", variety: "", flavorTags: [],
  aroma: 7, acidity: 7, flavor: 7, body: 7, aftertaste: 7, notes: "",
};

const defaultBeans = [
  {
    id: 101, name: "Chiang Mai Choco Raspberry", origin: "Chiang Mai, Thailand",
    farm: "Various Small Holders", roast: "Medium", process: "Natural",
    altitude: "1200\u20131500m", variety: "Arabica", flavorTags: ["Chocolate", "Berry", "Fruity"],
    aroma: 8.25, acidity: 8, flavor: 8.25, body: 7.5, aftertaste: 8,
    notes: "A vibrant, complex cup with notes of black tea, dark chocolate and fresh raspberry.",
  },
  {
    id: 102, name: "Ethiopia Yirgacheffe", origin: "Yirgacheffe, Ethiopia",
    farm: "Kochere Cooperative", roast: "Light", process: "Washed",
    altitude: "1800\u20132200m", variety: "Heirloom", flavorTags: ["Floral", "Citrus", "Bright"],
    aroma: 9, acidity: 8.5, flavor: 9, body: 6.5, aftertaste: 8.5,
    notes: "Delicate and tea-like with jasmine aroma, lemon zest and a clean, lingering finish.",
  },
];

const emptyForm = {
  name: "", grindSize: "Medium-fine", temperature: 93,
  totalWater: 250, coffeeAmount: 15, isIced: false, icePerCup: 70,
  reference: "", steps: [{ time: "", action: "", pour: "", note: "" }],
};

const defaultRecipes = [
  {
    id: 1, name: "Classic V60", tag: "Pour Over", grindSize: "Medium-fine",
    temperature: 93, totalWater: 250, coffeeAmount: 15, isIced: false, reference: "", isCustom: false,
    steps: (coffee, water) => [
      { time: "0:00", action: "Bloom", pour: Math.round(coffee * 2), note: "Gentle pour, wait 30s" },
      { time: "0:30", action: "1st Pour", pour: Math.round(water * 0.4), note: "Slow spiral" },
      { time: "1:30", action: "2nd Pour", pour: Math.round(water * 0.3), note: "Maintain level" },
      { time: "2:30", action: "3rd Pour", pour: Math.round(water - coffee * 2 - water * 0.4 - water * 0.3), note: "Final pour" },
    ],
  },
  {
    id: 2, name: "Kurasu Kyoto \u2014 Iced Pour-Over (V60)", tag: "Iced", grindSize: "Fine",
    temperature: 91, totalWater: 150, coffeeAmount: 16, isIced: true, icePerCup: 70,
    reference: "https://youtu.be/B0twDujnvpc", isCustom: false,
    steps: (coffee, water, ice) => [
      { time: "0:00", action: "1st Pour", pour: 40, note: "Start timer. Pour water for 10 seconds." },
      { time: "0:10", action: "Stir", pour: 0, note: "Stir 2\u20133 times with a spoon to ensure all grounds are wet." },
      { time: "0:40", action: "2nd Pour", pour: 60, note: "Pour for 10 seconds with more strength to extract sweetness." },
      { time: "1:10", action: "3rd Pour", pour: 50, note: "Pour gently and carefully for 10 seconds." },
      { time: "1:20", action: "Stir", pour: 0, note: "Stir the surface once in a circular motion with a spoon." },
      { time: "2:10", action: "Finish", pour: 0, note: "Target finish time. Remove the dripper." },
    ],
  },
  {
    id: 3, name: "Kalita Wave", tag: "Pour Over", grindSize: "Medium",
    temperature: 93, totalWater: 300, coffeeAmount: 18, isIced: false, reference: "", isCustom: false,
    steps: (coffee, water) => [
      { time: "0:00", action: "Bloom", pour: Math.round(coffee * 2), note: "Saturate grounds evenly, wait 45s" },
      { time: "0:45", action: "1st Pour", pour: Math.round(water * 0.3), note: "Slow circular pour from centre" },
      { time: "1:30", action: "2nd Pour", pour: Math.round(water * 0.3), note: "Maintain flat bed of grounds" },
      { time: "2:15", action: "3rd Pour", pour: Math.round(water - coffee * 2 - water * 0.3 - water * 0.3), note: "Final pour, allow to drain fully" },
    ],
  },
];

const palette = {
  bg: "#FBF6EE", card: "#F0EAE0", border: "#C8B89A",
  brown: "#8B6320", brownDark: "#5C3D0A", teal: "#2E7A8C",
  sky: "#4AACE0", text: "#3D2B0A", muted: "#7A6245", white: "#FAF6F0",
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

function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    let videoId = null;
    if (u.hostname.includes("youtu.be")) videoId = u.pathname.slice(1);
    else if (u.hostname.includes("youtube.com")) videoId = u.searchParams.get("v");
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  } catch (e) { return null; }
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

function ScoreBar({ label, value, max = 10 }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase", color: palette.muted, fontWeight: "bold" }}>{label}</span>
        <span style={{ fontSize: 12, color: palette.brownDark, fontWeight: 600 }}>{value}</span>
      </div>
      <div style={{ background: "#DDD5C4", borderRadius: 99, height: 8, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: `linear-gradient(90deg, ${palette.teal}, #5BBCD0)`, borderRadius: 99, transition: "width 0.5s ease" }} />
      </div>
    </div>
  );
}

function RadarChart({ bean }) {
  const size = 160;
  const cx = size / 2, cy = size / 2, r = 60;
  const keys = ["aroma", "acidity", "flavor", "body", "aftertaste"];
  const labels = ["Aroma", "Acidity", "Flavor", "Body", "Aftertaste"];
  const points = keys.map((k, i) => {
    const angle = (i / keys.length) * 2 * Math.PI - Math.PI / 2;
    const val = (bean[k] / 10) * r;
    return { x: cx + val * Math.cos(angle), y: cy + val * Math.sin(angle) };
  });
  const bgPoints = keys.map((_, i) => {
    const angle = (i / keys.length) * 2 * Math.PI - Math.PI / 2;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  });
  const toPath = (pts) => pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ") + "Z";
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {[0.25, 0.5, 0.75, 1].map((scale) => (
        <polygon key={scale}
          points={bgPoints.map((p) => `${(cx + (p.x - cx) * scale).toFixed(1)},${(cy + (p.y - cy) * scale).toFixed(1)}`).join(" ")}
          fill="none" stroke="#C8B89A" strokeWidth="0.8" />
      ))}
      {bgPoints.map((p, i) => (
        <line key={i} x1={cx} y1={cy} x2={p.x.toFixed(1)} y2={p.y.toFixed(1)} stroke="#C8B89A" strokeWidth="0.8" />
      ))}
      <path d={toPath(points)} fill={`${palette.teal}33`} stroke={palette.teal} strokeWidth="1.5" />
      {bgPoints.map((p, i) => {
        const angle = (i / keys.length) * 2 * Math.PI - Math.PI / 2;
        const lx = cx + (r + 18) * Math.cos(angle);
        const ly = cy + (r + 18) * Math.sin(angle);
        return <text key={i} x={lx.toFixed(1)} y={ly.toFixed(1)} textAnchor="middle" dominantBaseline="middle" fontSize="7" fill={palette.muted} fontFamily="Georgia, serif">{labels[i]}</text>;
      })}
    </svg>
  );
}

const roastColor = (roast) => {
  const map = { "Light": "#D4A96A", "Medium-Light": "#C08A3E", "Medium": "#9B6A28", "Medium-Dark": "#7A4A15", "Dark": "#4A2800" };
  return map[roast] || palette.brown;
};

function SharedDropdown({ dropRef, open, setOpen, value, options, onChange, label }) {
  return (
    <div ref={dropRef} style={{ position: "relative" }}>
      <label style={{ fontSize: 11, color: palette.muted, display: "block", marginBottom: 8 }}>{label}</label>
      <div onClick={() => setOpen((o) => !o)} style={{ padding: "10px 14px", borderRadius: 12, border: `1px solid ${palette.border}`, background: palette.white, color: palette.brownDark, fontSize: 13, fontFamily: "Georgia, serif", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", userSelect: "none", boxSizing: "border-box", width: "100%" }}>
        <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ flexShrink: 0, marginLeft: 8, transition: "transform 0.2s", transform: open ? "rotate(180deg)" : "rotate(0deg)" }}>
          <path d="M2 4l4 4 4-4" stroke={palette.muted} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, background: palette.white, border: `1px solid ${palette.border}`, borderRadius: 12, boxShadow: "0 4px 16px rgba(61,43,10,0.12)", zIndex: 200, overflow: "hidden" }}>
          {options.map((opt) => (
            <div key={opt} onClick={() => { onChange(opt); setOpen(false); }} style={{ padding: "10px 14px", fontSize: 13, fontFamily: "Georgia, serif", cursor: "pointer", color: opt === value ? palette.brown : palette.brownDark, background: opt === value ? palette.card : "transparent", fontWeight: opt === value ? 500 : 400 }}>
              {opt}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function IconList() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="1" y="3" width="14" height="2" rx="1" fill="currentColor"/>
      <rect x="1" y="7" width="14" height="2" rx="1" fill="currentColor"/>
      <rect x="1" y="11" width="14" height="2" rx="1" fill="currentColor"/>
    </svg>
  );
}

function IconGrid() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="1" y="1" width="6" height="6" rx="1.5" fill="currentColor"/>
      <rect x="9" y="1" width="6" height="6" rx="1.5" fill="currentColor"/>
      <rect x="1" y="9" width="6" height="6" rx="1.5" fill="currentColor"/>
      <rect x="9" y="9" width="6" height="6" rx="1.5" fill="currentColor"/>
    </svg>
  );
}

export default function FilterCoffeeCalculator() {
  const [recipes, setRecipes] = useState(() => {
    try {
      const saved = localStorage.getItem("mintcoffee_recipes");
      if (saved) {
        const parsed = JSON.parse(saved);
        return [...defaultRecipes, ...parsed.filter((r) => r.isCustom)];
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

  const [beans, setBeans] = useState(() => {
    try {
      const saved = localStorage.getItem("mintcoffee_beans");
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return defaultBeans;
  });
  const [showBeanForm, setShowBeanForm] = useState(false);
  const [editingBeanId, setEditingBeanId] = useState(null);
  const [beanForm, setBeanForm] = useState({ ...emptyBeanForm });
  const [selectedBeanId, setSelectedBeanId] = useState(null);
  const [beanView, setBeanView] = useState("grid");
  const [roastOpen, setRoastOpen] = useState(false);
  const [processOpen, setProcessOpen] = useState(false);
  const roastDropRef = useRef(null);
  const processDropRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false);
      if (roastDropRef.current && !roastDropRef.current.contains(e.target)) setRoastOpen(false);
      if (processDropRef.current && !processDropRef.current.contains(e.target)) setProcessOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const customOnly = recipes.filter((r) => r.isCustom);
    localStorage.setItem("mintcoffee_recipes", JSON.stringify(customOnly));
  }, [recipes]);

  useEffect(() => {
    localStorage.setItem("mintcoffee_beans", JSON.stringify(beans));
  }, [beans]);

  const setF = (key, val) => setForm((f) => ({ ...f, [key]: val }));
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

  const toggleFlavorTag = (tag) => {
    setBeanForm((f) => {
      const has = f.flavorTags.includes(tag);
      return { ...f, flavorTags: has ? f.flavorTags.filter((t) => t !== tag) : [...f.flavorTags, tag] };
    });
  };

  const saveBeanProfile = () => {
    if (!beanForm.name.trim()) return;
    if (editingBeanId) {
      setBeans((b) => b.map((bean) => bean.id === editingBeanId ? { ...beanForm, id: editingBeanId } : bean));
      setEditingBeanId(null);
    } else {
      const newBean = { ...beanForm, id: Date.now(), isCustom: true };
      setBeans((b) => [...b, newBean]);
    }
    setShowBeanForm(false);
    setBeanForm({ ...emptyBeanForm });
  };

  const deleteBeanProfile = (id) => {
    setBeans((b) => b.filter((bean) => bean.id !== id));
    if (selectedBeanId === id) setSelectedBeanId(null);
  };

  const openEditBean = (bean) => {
    setBeanForm({
      name: bean.name, origin: bean.origin, farm: bean.farm || "",
      roast: bean.roast, process: bean.process, altitude: bean.altitude || "",
      variety: bean.variety || "", flavorTags: bean.flavorTags || [],
      aroma: bean.aroma, acidity: bean.acidity, flavor: bean.flavor,
      body: bean.body, aftertaste: bean.aftertaste, notes: bean.notes || "",
    });
    setEditingBeanId(bean.id);
    setShowBeanForm(true);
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
    padding: "10px 24px", fontSize: 13, fontWeight: 500, fontFamily: "Georgia, serif",
    border: "none", borderBottom: activeTab === tab ? `2px solid ${palette.brown}` : "2px solid transparent",
    background: "transparent", color: activeTab === tab ? palette.brownDark : palette.muted, cursor: "pointer",
  });

  const inputStyle = {
    width: "100%", minWidth: 0, border: `1px solid ${palette.border}`, borderRadius: 12,
    padding: "10px 14px", fontSize: 13, background: palette.bg, color: palette.text,
    fontFamily: "Georgia, serif", boxSizing: "border-box", outline: "none",
  };

  const embedUrl = selectedRecipe?.reference ? getYouTubeEmbedUrl(selectedRecipe.reference) : null;

  return (
    <div style={{ minHeight: "100vh", backgroundColor: palette.bg, fontFamily: "Georgia, serif" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "40px 20px" }}>

        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 28, fontWeight: 300, color: palette.brownDark, letterSpacing: 1, margin: 0 }}>{getDynamicGreeting()}</h1>
          <p style={{ color: palette.muted, fontSize: 13, marginTop: 4 }}>Filter Coffee Calculator</p>
        </div>

        <div style={{ display: "flex", borderBottom: `1px solid ${palette.border}`, marginBottom: 24 }}>
          <button style={tabStyle("brew")} onClick={() => setActiveTab("brew")}>Brew Calculator</button>
          <button style={tabStyle("beans")} onClick={() => setActiveTab("beans")}>Bean Directory</button>
          <button style={tabStyle("myrecipes")} onClick={() => setActiveTab("myrecipes")}>
            My Recipes
            {customRecipes.length > 0 && (
              <span style={{ marginLeft: 6, background: palette.brown, color: palette.white, borderRadius: 10, fontSize: 10, padding: "1px 7px" }}>
                {customRecipes.length}
              </span>
            )}
          </button>
        </div>

        {activeTab === "brew" && (
          <>
            <div style={{ background: palette.card, border: `1px solid ${palette.border}`, borderRadius: 16, padding: 24, marginBottom: 24 }}>
              <p style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: palette.muted, fontWeight: "bold", marginBottom: 16 }}>Brew Settings</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
                <div ref={dropdownRef} style={{ flex: 1, minWidth: 200, position: "relative" }}>
                  <p style={{ fontSize: 11, color: palette.muted, marginBottom: 8 }}>Brew Method</p>
                  <div onClick={() => setDropdownOpen((o) => !o)} style={{ padding: "10px 14px", borderRadius: 12, border: `1px solid ${palette.border}`, background: palette.white, color: palette.brownDark, fontSize: 13, fontFamily: "Georgia, serif", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", userSelect: "none" }}>
                    <span>{selectedRecipe?.name}{selectedRecipe?.isCustom ? " \u2726" : ""}</span>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ flexShrink: 0, transition: "transform 0.2s", transform: dropdownOpen ? "rotate(180deg)" : "rotate(0deg)" }}>
                      <path d="M2 4l4 4 4-4" stroke={palette.muted} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  {dropdownOpen && (
                    <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, background: palette.white, border: `1px solid ${palette.border}`, borderRadius: 12, boxShadow: "0 4px 16px rgba(61,43,10,0.12)", zIndex: 20, overflow: "hidden" }}>
                      {recipes.map((r) => (
                        <div key={r.id} onClick={() => { setSelectedId(r.id); setDropdownOpen(false); }} style={{ padding: "10px 14px", fontSize: 13, fontFamily: "Georgia, serif", color: r.id === selectedId ? palette.brown : palette.brownDark, background: r.id === selectedId ? palette.card : "transparent", cursor: "pointer", fontWeight: r.id === selectedId ? 500 : 400 }}>
                          {r.name}{r.isCustom ? " \u2726" : ""}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div style={{ minWidth: 180 }}>
                  <p style={{ fontSize: 11, color: palette.muted, marginBottom: 8 }}>Number of Cups</p>
                  <div style={{ display: "flex", gap: 8 }}>
                    {[1, 2, 3, 4].map((n) => (
                      <button key={n} onClick={() => setPortion(n)} style={{ flex: 1, padding: "10px 0", borderRadius: 12, fontSize: 13, fontWeight: 500, border: "none", cursor: "pointer", fontFamily: "Georgia, serif", background: portion === n ? palette.teal : "#D9CEBC", color: portion === n ? palette.white : palette.brownDark }}>
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {selectedRecipe && (
              <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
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
                      ].map(([label, value], i) => (
                        <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                          <span style={{ color: palette.muted }}>{label}</span>
                          <span style={{ color: palette.brownDark, fontWeight: 500 }}>{value}</span>
                        </div>
                      ))}
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, paddingTop: 8, borderTop: `1px solid ${palette.border}` }}>
                        <span style={{ color: palette.muted }}>Ratio</span>
                        <span style={{ color: palette.brownDark, fontWeight: 500 }}>
                          <RatioDisplay water={water} coffee={coffee} ice={ice} isIced={selectedRecipe.isIced} />
                        </span>
                      </div>
                    </div>
                  </div>

                  <div style={{ background: palette.card, border: `1px solid ${palette.border}`, borderRadius: 16, padding: 24 }}>
                    <p style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: palette.muted, fontWeight: "bold", marginBottom: 16 }}>Pour Steps</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {steps.map((step, i) => (
                        <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                          <span style={{ minWidth: 36, fontSize: 11, color: palette.muted, paddingTop: 2 }}>{step.time}</span>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <span style={{ fontSize: 13, color: palette.brownDark, fontWeight: 500 }}>{step.action}</span>
                              {step.pour > 0 && <span style={{ fontSize: 12, color: palette.teal, fontWeight: 600 }}>{step.pour}g</span>}
                            </div>
                            {step.note && <p style={{ fontSize: 11, color: palette.muted, margin: "2px 0 0 0" }}>{step.note}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {embedUrl && (
                  <div style={{ background: palette.card, border: `1px solid ${palette.border}`, borderRadius: 16, overflow: "hidden" }}>
                    <p style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: palette.muted, fontWeight: "bold", padding: "20px 24px 12px" }}>Reference Video</p>
                    <div style={{ position: "relative", paddingBottom: "56.25%", height: 0 }}>
                      <iframe src={embedUrl} title="Reference" style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: "none" }} allowFullScreen />
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {activeTab === "beans" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <p style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: palette.muted, fontWeight: "bold", margin: 0 }}>Bean Directory</p>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ display: "flex", border: `1px solid ${palette.border}`, borderRadius: 10, overflow: "hidden" }}>
                  <button onClick={() => setBeanView("list")} title="List View" style={{ padding: "6px 10px", border: "none", background: beanView === "list" ? palette.teal : "transparent", color: beanView === "list" ? palette.white : palette.muted, cursor: "pointer", display: "flex", alignItems: "center" }}><IconList /></button>
                  <button onClick={() => setBeanView("grid")} title="Grid View" style={{ padding: "6px 10px", border: "none", borderLeft: `1px solid ${palette.border}`, background: beanView === "grid" ? palette.teal : "transparent", color: beanView === "grid" ? palette.white : palette.muted, cursor: "pointer", display: "flex", alignItems: "center" }}><IconGrid /></button>
                </div>
                <button onClick={() => { setBeanForm({ ...emptyBeanForm }); setEditingBeanId(null); setShowBeanForm(true); }} style={{ padding: "8px 18px", borderRadius: 12, border: "none", background: palette.teal, color: palette.white, fontSize: 12, fontFamily: "Georgia, serif", cursor: "pointer" }}>+ Add Bean</button>
              </div>
            </div>

            {showBeanForm && (
              <div style={{ background: palette.card, border: `1px solid ${palette.border}`, borderRadius: 16, padding: 24, marginBottom: 24 }}>
                <p style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: palette.muted, fontWeight: "bold", marginBottom: 20 }}>{editingBeanId ? "Edit Bean" : "New Bean Profile"}</p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                  {[["Bean Name", "name"], ["Origin", "origin"], ["Farm / Producer", "farm"], ["Altitude", "altitude"], ["Variety", "variety"]].map(([lbl, key]) => (
                    <div key={key}>
                      <label style={{ fontSize: 11, color: palette.muted, display: "block", marginBottom: 8 }}>{lbl}</label>
                      <input value={beanForm[key]} onChange={(e) => setBeanForm((f) => ({ ...f, [key]: e.target.value }))} style={inputStyle} />
                    </div>
                  ))}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                  <SharedDropdown dropRef={roastDropRef} open={roastOpen} setOpen={setRoastOpen} value={beanForm.roast} options={roastOptions} onChange={(v) => setBeanForm((f) => ({ ...f, roast: v }))} label="Roast Level" />
                  <SharedDropdown dropRef={processDropRef} open={processOpen} setOpen={setProcessOpen} value={beanForm.process} options={processOptions} onChange={(v) => setBeanForm((f) => ({ ...f, process: v }))} label="Process" />
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 11, color: palette.muted, display: "block", marginBottom: 8 }}>Flavor Tags</label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {flavorTagOptions.map((tag) => (
                      <button key={tag} onClick={() => toggleFlavorTag(tag)} style={{ padding: "5px 12px", borderRadius: 20, fontSize: 11, fontFamily: "Georgia, serif", border: `1px solid ${beanForm.flavorTags.includes(tag) ? palette.teal : palette.border}`, background: beanForm.flavorTags.includes(tag) ? `${palette.teal}22` : "transparent", color: beanForm.flavorTags.includes(tag) ? palette.teal : palette.muted, cursor: "pointer" }}>
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 12, marginBottom: 16 }}>
                  {["aroma", "acidity", "flavor", "body", "aftertaste"].map((attr) => (
                    <div key={attr}>
                      <label style={{ fontSize: 11, color: palette.muted, display: "block", marginBottom: 6, textTransform: "capitalize" }}>{attr} ({beanForm[attr]})</label>
                      <input type="range" min={1} max={10} step={0.25} value={beanForm[attr]} onChange={(e) => setBeanForm((f) => ({ ...f, [attr]: parseFloat(e.target.value) }))} style={{ width: "100%" }} />
                    </div>
                  ))}
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 11, color: palette.muted, display: "block", marginBottom: 8 }}>Tasting Notes</label>
                  <textarea value={beanForm.notes} onChange={(e) => setBeanForm((f) => ({ ...f, notes: e.target.value }))} rows={3} style={{ ...inputStyle, resize: "vertical" }} />
                </div>
                <div style={{ display: "flex", gap: 12 }}>
                  <button onClick={saveBeanProfile} style={{ padding: "10px 24px", borderRadius: 12, border: "none", background: palette.teal, color: palette.white, fontSize: 13, fontFamily: "Georgia, serif", cursor: "pointer" }}>{editingBeanId ? "Update Bean" : "Save Bean"}</button>
                  <button onClick={() => { setShowBeanForm(false); setEditingBeanId(null); setBeanForm({ ...emptyBeanForm }); }} style={{ padding: "10px 24px", borderRadius: 12, border: `1px solid ${palette.border}`, background: "transparent", color: palette.muted, fontSize: 13, fontFamily: "Georgia, serif", cursor: "pointer" }}>Cancel</button>
                </div>
              </div>
            )}

            {beans.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 0", color: palette.muted }}>
                <p style={{ fontSize: 32, marginBottom: 12 }}>🫘</p>
                <p style={{ fontSize: 14, color: palette.brownDark, fontWeight: 500, marginBottom: 6 }}>No beans added yet.</p>
                <p style={{ fontSize: 12 }}>Click "+ Add Bean" to start your bean directory.</p>
              </div>
            ) : beanView === "list" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {beans.map((bean) => (
                  <div key={bean.id} style={{ background: palette.card, border: `1px solid ${palette.border}`, borderRadius: 14, padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 500, color: palette.brownDark, margin: "0 0 3px 0" }}>{bean.name}</h3>
                      <p style={{ fontSize: 11, color: palette.muted, margin: 0 }}>{bean.origin}</p>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <span style={{ fontSize: 10, padding: "3px 10px", borderRadius: 8, background: roastColor(bean.roast), color: "#fff", fontWeight: 500, whiteSpace: "nowrap" }}>{bean.roast}</span>
                      <button onClick={() => openEditBean(bean)} style={{ padding: "5px 14px", borderRadius: 8, border: `1px solid ${palette.border}`, background: "transparent", color: palette.brownDark, fontSize: 11, fontFamily: "Georgia, serif", cursor: "pointer" }}>Edit</button>
                      <button onClick={() => deleteBeanProfile(bean.id)} style={{ padding: "5px 14px", borderRadius: 8, border: "1px solid #E8C4C4", background: "#FDF0F0", color: "#A04040", fontSize: 11, fontFamily: "Georgia, serif", cursor: "pointer" }}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 20 }}>
                {beans.map((bean) => (
                  <div key={bean.id} style={{ background: palette.card, border: `1px solid ${palette.teal}55`, borderRadius: 16, padding: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                      <div style={{ flex: 1 }}>
                        <h3 style={{ fontSize: 15, fontWeight: 500, color: palette.brownDark, margin: "0 0 4px 0" }}>{bean.name}</h3>
                        <p style={{ fontSize: 11, color: palette.muted, margin: 0 }}>{bean.origin}</p>
                      </div>
                      <span style={{ fontSize: 10, padding: "3px 8px", borderRadius: 8, background: roastColor(bean.roast), color: "#fff", fontWeight: 500, marginLeft: 8, whiteSpace: "nowrap" }}>{bean.roast}</span>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 14 }}>
                      {(bean.flavorTags || []).map((tag) => (
                        <span key={tag} style={{ fontSize: 10, padding: "2px 8px", borderRadius: 10, background: `${palette.teal}22`, color: palette.teal, border: `1px solid ${palette.teal}44` }}>{tag}</span>
                      ))}
                    </div>
                    <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}>
                      <RadarChart bean={bean} />
                    </div>
                    {["aroma", "acidity", "flavor", "body", "aftertaste"].map((k) => (
                      <ScoreBar key={k} label={k} value={bean[k]} />
                    ))}
                    {bean.notes && <p style={{ fontSize: 12, color: palette.muted, fontStyle: "italic", marginTop: 12, lineHeight: 1.6 }}>{bean.notes}</p>}
                    <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                      <button onClick={() => openEditBean(bean)} style={{ flex: 1, padding: "8px 0", borderRadius: 10, border: `1px solid ${palette.border}`, background: "transparent", color: palette.brownDark, fontSize: 12, fontFamily: "Georgia, serif", cursor: "pointer" }}>Edit</button>
                      <button onClick={() => deleteBeanProfile(bean.id)} style={{ flex: 1, padding: "8px 0", borderRadius: 10, border: "1px solid #E8C4C4", background: "#FDF0F0", color: "#A04040", fontSize: 12, fontFamily: "Georgia, serif", cursor: "pointer" }}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === "myrecipes" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <p style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: palette.muted, fontWeight: "bold", margin: 0 }}>My Recipes</p>
              <button onClick={() => { setForm({ ...emptyForm }); setEditingRecipe(null); setShowForm(true); }} style={{ padding: "8px 18px", borderRadius: 12, border: "none", background: palette.teal, color: palette.white, fontSize: 12, fontFamily: "Georgia, serif", cursor: "pointer" }}>+ New Recipe</button>
            </div>

            {showForm && (
              <div style={{ background: palette.card, border: `1px solid ${palette.border}`, borderRadius: 16, padding: 24, marginBottom: 24 }}>
                <p style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: palette.muted, fontWeight: "bold", marginBottom: 20 }}>{editingRecipe ? "Edit Recipe" : "New Recipe"}</p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                  {[["Recipe Name", "name", "text"], ["Grind Size", "grindSize", "text"], ["Temperature (\u00b0C)", "temperature", "number"], ["Total Water (g)", "totalWater", "number"], ["Coffee Amount (g)", "coffeeAmount", "number"], ["Reference URL", "reference", "text"]].map(([lbl, key, type]) => (
                    <div key={key}>
                      <label style={{ fontSize: 11, color: palette.muted, display: "block", marginBottom: 8 }}>{lbl}</label>
                      <input type={type} value={form[key]} onChange={(e) => setF(key, type === "number" ? Number(e.target.value) : e.target.value)} style={inputStyle} />
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                  <input type="checkbox" id="isIced" checked={form.isIced} onChange={(e) => setF("isIced", e.target.checked)} />
                  <label htmlFor="isIced" style={{ fontSize: 13, color: palette.brownDark, fontFamily: "Georgia, serif" }}>Iced Recipe</label>
                  {form.isIced && (
                    <div style={{ marginLeft: 16, display: "flex", alignItems: "center", gap: 8 }}>
                      <label style={{ fontSize: 11, color: palette.muted }}>Ice per cup (g)</label>
                      <input type="number" value={form.icePerCup} onChange={(e) => setF("icePerCup", Number(e.target.value))} style={{ ...inputStyle, width: 80 }} />
                    </div>
                  )}
                </div>
                <p style={{ fontSize: 11, color: palette.muted, marginBottom: 10 }}>Pour Steps</p>
                {form.steps.map((step, i) => (
                  <div key={i} style={{ display: "grid", gridTemplateColumns: "80px 1fr 80px 1fr auto", gap: 8, marginBottom: 8, alignItems: "center" }}>
                    <input placeholder="Time" value={step.time} onChange={(e) => setStep(i, "time", e.target.value)} style={inputStyle} />
                    <input placeholder="Action" value={step.action} onChange={(e) => setStep(i, "action", e.target.value)} style={inputStyle} />
                    <input placeholder="Pour (g)" type="number" value={step.pour} onChange={(e) => setStep(i, "pour", e.target.value)} style={inputStyle} />
                    <input placeholder="Note" value={step.note} onChange={(e) => setStep(i, "note", e.target.value)} style={inputStyle} />
                    <button onClick={() => removeStep(i)} style={{ padding: "8px 12px", borderRadius: 8, border: "none", background: "#F0DADA", color: "#A04040", cursor: "pointer", fontSize: 13 }}>\u2715</button>
                  </div>
                ))}
                <button onClick={addStep} style={{ marginBottom: 16, padding: "8px 16px", borderRadius: 10, border: `1px dashed ${palette.border}`, background: "transparent", color: palette.muted, fontSize: 12, fontFamily: "Georgia, serif", cursor: "pointer" }}>+ Add Step</button>
                <div style={{ display: "flex", gap: 12 }}>
                  <button onClick={saveRecipe} style={{ padding: "10px 24px", borderRadius: 12, border: "none", background: palette.teal, color: palette.white, fontSize: 13, fontFamily: "Georgia, serif", cursor: "pointer" }}>{editingRecipe ? "Update Recipe" : "Save Recipe"}</button>
                  <button onClick={() => { setShowForm(false); setEditingRecipe(null); setForm({ ...emptyForm }); }} style={{ padding: "10px 24px", borderRadius: 12, border: `1px solid ${palette.border}`, background: "transparent", color: palette.muted, fontSize: 13, fontFamily: "Georgia, serif", cursor: "pointer" }}>Cancel</button>
                </div>
              </div>
            )}

            {customRecipes.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 0", color: palette.muted }}>
                <p style={{ fontSize: 32, marginBottom: 12 }}>✦</p>
                <p style={{ fontSize: 14 }}>No custom recipes yet.</p>
                <p style={{ fontSize: 12 }}>Click "+ New Recipe" to create one.</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {customRecipes.map((rec) => (
                  <div key={rec.id} style={{ background: palette.card, border: `1px solid ${palette.border}`, borderRadius: 16, padding: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <h3 style={{ fontSize: 16, fontWeight: 500, color: palette.brownDark, margin: "0 0 4px 0" }}>{rec.name}</h3>
                        <p style={{ fontSize: 12, color: palette.muted, margin: 0 }}>{rec.grindSize} &middot; {rec.temperature}&deg;C &middot; {rec.totalWater}g water &middot; {rec.coffeeAmount}g coffee</p>
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button onClick={() => { setForm({ name: rec.name, grindSize: rec.grindSize, temperature: rec.temperature, totalWater: rec.totalWater, coffeeAmount: rec.coffeeAmount, isIced: rec.isIced, icePerCup: rec.icePerCup || 70, reference: rec.reference || "", steps: rec.steps || [{ time: "", action: "", pour: "", note: "" }] }); setEditingRecipe(rec.id); setShowForm(true); }} style={{ padding: "6px 14px", borderRadius: 10, border: `1px solid ${palette.border}`, background: "transparent", color: palette.brownDark, fontSize: 12, fontFamily: "Georgia, serif", cursor: "pointer" }}>Edit</button>
                        <button onClick={() => deleteRecipe(rec.id)} style={{ padding: "6px 14px", borderRadius: 10, border: "1px solid #E8C4C4", background: "#FDF0F0", color: "#A04040", fontSize: 12, fontFamily: "Georgia, serif", cursor: "pointer" }}>Delete</button>
                      </div>
                    </div>
                    {rec.steps && rec.steps.length > 0 && (
                      <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 6 }}>
                        {rec.steps.map((s, i) => (
                          <div key={i} style={{ display: "flex", gap: 12, fontSize: 12 }}>
                            <span style={{ color: palette.muted, minWidth: 36 }}>{s.time}</span>
                            <span style={{ color: palette.brownDark, fontWeight: 500 }}>{s.action}</span>
                            {s.pour > 0 && <span style={{ color: palette.teal }}>{s.pour}g</span>}
                            {s.note && <span style={{ color: palette.muted, fontStyle: "italic" }}>{s.note}</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
}