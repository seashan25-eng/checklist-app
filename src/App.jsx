import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Plus, Trash2, X, GripVertical, ListChecks, Pencil, Check, Search,
  ChevronDown, ChevronRight, Sparkles, Share2, Copy, Flag, Calendar,
  Repeat, Trophy, Download, ShieldCheck, Wand2, Loader2, CornerDownRight, Bell,
} from "lucide-react";

const STORAGE_KEY = "checklist-manifest-data-v2";
const uid = () => Math.random().toString(36).slice(2, 10);
const today = () => new Date().toISOString().slice(0, 10);
const dowToday = () => new Date().getDay();

const PRIORITIES = {
  none: { label: "No priority", color: "var(--text-dim)" },
  low: { label: "Low", color: "#5B9DD9" },
  med: { label: "Medium", color: "var(--amber)" },
  high: { label: "High", color: "var(--red)" },
};

const TEMPLATES = [
  { key: "travel", icon: "✈️", name: "Travel / Trip Packing", match: ["travel", "trip", "vacation", "packing", "flight", "goa", "holiday"], sections: [
    { name: "Documents", items: ["Passport / ID", "Tickets / boarding pass", "Hotel booking confirmation", "Travel insurance"] },
    { name: "Clothing", items: ["Shirts", "Pants / shorts", "Underwear & socks", "Swimwear", "Jacket"] },
    { name: "Electronics", items: ["Phone charger", "Power bank", "Earphones", "Camera"] },
    { name: "Before leaving", items: ["Check weather", "Download offline maps", "Check flight status", "Set out-of-office reply"] },
  ]},
  { key: "moving", icon: "🏠", name: "Moving / Hostel Move-in", match: ["moving", "move", "hostel", "dorm", "apartment"], sections: [
    { name: "Documents", items: ["ID / admission documents", "Passport photos", "Lease agreement"] },
    { name: "Clothes", items: ["T-shirts", "Pants", "Underwear", "Socks"] },
    { name: "Electronics", items: ["Laptop", "Charger", "Earphones", "Power bank"] },
    { name: "Room", items: ["Bedsheet", "Pillow", "Towels", "Hangers"] },
    { name: "To buy", items: ["Bucket", "Laundry detergent", "Toiletries"] },
  ]},
  { key: "college", icon: "🎓", name: "College Prep", match: ["college", "university"], sections: [
    { name: "Enrollment", items: ["Submit admission forms", "Pay tuition", "Register for classes"] },
    { name: "Supplies", items: ["Notebooks", "Laptop", "Backpack", "Stationery"] },
  ]},
  { key: "grocery", icon: "🛒", name: "Grocery Shopping", match: ["grocery", "groceries"], sections: [
    { name: "Produce", items: ["Vegetables", "Fruits"] },
    { name: "Pantry", items: ["Rice", "Pasta", "Oil", "Spices"] },
    { name: "Dairy", items: ["Milk", "Eggs", "Cheese"] },
  ]},
  { key: "gym", icon: "🏋️", name: "Gym / Workout", match: ["gym", "workout", "fitness"], sections: [
    { name: "Warm-up", items: ["5 min cardio", "Dynamic stretches"] },
    { name: "Main workout", items: ["Squats 3x10", "Bench press 3x10", "Deadlift 3x8"] },
    { name: "Cool-down", items: ["Static stretches", "Hydrate"] },
  ]},
  { key: "exam", icon: "📚", name: "Exam Preparation", match: ["exam", "study"], sections: [
    { name: "Review", items: ["Review class notes", "Practice past papers", "Make summary sheets"] },
    { name: "Logistics", items: ["Check exam time & room", "Pack ID & stationery"] },
  ]},
  { key: "wedding", icon: "💍", name: "Wedding Planning", match: ["wedding"], sections: [
    { name: "Venue", items: ["Book venue", "Confirm catering"] },
    { name: "Guests", items: ["Finalize guest list", "Send invitations"] },
  ]},
  { key: "birthday", icon: "🎂", name: "Birthday Party", match: ["birthday", "party"], sections: [
    { name: "Planning", items: ["Pick date & venue", "Send invites", "Order cake"] },
    { name: "Day-of", items: ["Decorations", "Music playlist", "Camera ready"] },
  ]},
  { key: "jobhunt", icon: "💼", name: "Job Application", match: ["job", "interview"], sections: [
    { name: "Preparation", items: ["Update resume", "Write cover letter", "Research company"] },
    { name: "Application", items: ["Submit application", "Send follow-up email"] },
  ]},
  { key: "roadtrip", icon: "🚗", name: "Road Trip", match: ["road trip", "driving trip"], sections: [
    { name: "Vehicle", items: ["Check tire pressure", "Oil change", "Fuel up"] },
    { name: "Packing", items: ["Snacks & water", "Playlist", "Emergency kit"] },
  ]},
  { key: "newpc", icon: "💻", name: "New Laptop Setup", match: ["laptop setup", "new pc", "new laptop"], sections: [
    { name: "System", items: ["Install OS updates", "Install antivirus", "Set up backup"] },
    { name: "Apps", items: ["Browser", "Email client", "Productivity apps"] },
  ]},
  { key: "gaming", icon: "🎮", name: "Gaming PC Setup", match: ["gaming pc", "gaming setup"], sections: [
    { name: "Hardware", items: ["Install GPU drivers", "Cable management"] },
    { name: "Software", items: ["Install Steam", "Install Discord", "Optimize settings"] },
  ]},
];

function findTemplateMatch(name) {
  const n = name.toLowerCase();
  return TEMPLATES.find((t) => t.match.some((m) => n.includes(m)));
}

function buildFromTemplate(tpl, overrideName) {
  const listId = uid();
  const sections = [];
  const items = [];
  tpl.sections.forEach((s, si) => {
    const sectionId = uid();
    sections.push({ id: sectionId, listId, name: s.name, order: si, collapsed: false });
    s.items.forEach((text, ii) => {
      items.push({ id: uid(), listId, sectionId, parentId: null, text, done: false, order: ii, priority: "none", dueDate: null, dueTime: null, tag: null, notified: false });
    });
  });
  const list = { id: listId, name: overrideName || tpl.name, icon: tpl.icon, tags: [], recurrence: { type: "none", dow: 1 }, lastReset: today(), createdAt: Date.now() };
  return { list, sections, items };
}

function seedData() {
  const { list, sections, items } = buildFromTemplate(TEMPLATES[0], "Morning Launch");
  // simplify seed to something friendlier than full travel template
  const listId = list.id;
  const sec1 = uid();
  const seedSections = [{ id: sec1, listId, name: "Before I go", order: 0, collapsed: false }];
  const seedItems = [
    { id: uid(), listId, sectionId: sec1, parentId: null, text: "Check weather + air quality", done: true, order: 0, priority: "none", dueDate: null, dueTime: null, tag: null, notified: false },
    { id: uid(), listId, sectionId: sec1, parentId: null, text: "Fill water bottle", done: true, order: 1, priority: "none", dueDate: null, dueTime: null, tag: null, notified: false },
    { id: uid(), listId, sectionId: sec1, parentId: null, text: "Pack laptop + charger", done: false, order: 2, priority: "high", dueDate: null, dueTime: null, tag: "work", notified: false },
    { id: uid(), listId, sectionId: sec1, parentId: null, text: "Review calendar for the day", done: false, order: 3, priority: "none", dueDate: null, dueTime: null, tag: null, notified: false },
    { id: uid(), listId, sectionId: sec1, parentId: null, text: "Lock the door", done: false, order: 4, priority: "none", dueDate: null, dueTime: null, tag: null, notified: false },
  ];
  return {
    lists: [{ id: listId, name: "Morning Launch", icon: "🌅", tags: [], recurrence: { type: "daily", dow: 1 }, lastReset: today(), createdAt: Date.now() }],
    sections: seedSections,
    items: seedItems,
    activeListId: listId,
    stats: { totalCompleted: 2, listsFinished: 0, streak: 1, lastActiveDate: today(), badges: [] },
  };
}

async function callClaude(userText) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      messages: [{ role: "user", content: userText }],
    }),
  });
  const data = await response.json();
  const text = (data.content || []).map((b) => (b.type === "text" ? b.text : "")).join("\n");
  const cleaned = text.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned);
}

function jsonToListPayload(json, existingListId) {
  const listId = existingListId || uid();
  const sections = [];
  const items = [];
  (json.sections || []).forEach((s, si) => {
    const sectionId = uid();
    sections.push({ id: sectionId, listId, name: s.name || `Section ${si + 1}`, order: si, collapsed: false });
    (s.items || []).forEach((it, ii) => {
      const text = typeof it === "string" ? it : it.text;
      const priority = typeof it === "object" && it.priority in PRIORITIES ? it.priority : "none";
      items.push({ id: uid(), listId, sectionId, parentId: null, text, done: false, order: ii, priority, dueDate: null, dueTime: null, tag: null, notified: false });
    });
  });
  return { listId, name: json.name || "New checklist", icon: json.icon || "✨", sections, items };
}

const QUICK_ADD_EXAMPLES = [
  "Study physics", "Buy groceries", "Pack charger", "Call the bank", "Book dentist appointment",
  "Reply to emails", "Water the plants", "Renew ID card", "Clean the kitchen", "Submit assignment",
];

const AI_PLACEHOLDER_EXAMPLES = [
  "I'm moving into my hostel next week...",
  "I'm going to Goa for 5 days...",
  "I have a physics exam on Friday...",
  "I'm setting up a new gaming PC...",
  "I'm hosting a birthday party for my sister...",
];

function pickRandom(arr, n) {
  const copy = [...arr];
  const out = [];
  while (out.length < n && copy.length) {
    out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  }
  return out;
}

function withTimeout(promise, ms, label) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`${label || "operation"} timed out`)), ms);
    promise.then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => { clearTimeout(t); reject(e); }
    );
  });
}

export default function ChecklistApp() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState("idle");
  const [toast, setToast] = useState(null);

  const [newItemText, setNewItemText] = useState("");
  const [sectionInputs, setSectionInputs] = useState({});
  const [addingList, setAddingList] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [editingListId, setEditingListId] = useState(null);
  const [editingListName, setEditingListName] = useState("");
  const [editingItemId, setEditingItemId] = useState(null);
  const [editingItemText, setEditingItemText] = useState("");
  const [focusedItemId, setFocusedItemId] = useState(null);
  const [expandedItems, setExpandedItems] = useState({});
  const [addingSubtaskFor, setAddingSubtaskFor] = useState(null);
  const [subtaskText, setSubtaskText] = useState("");
  const [addingSection, setAddingSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState("all");

  const [showTemplates, setShowTemplates] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [showAIEdit, setShowAIEdit] = useState(false);
  const [aiEditPrompt, setAiEditPrompt] = useState("");
  const [aiEditLoading, setAiEditLoading] = useState(false);

  const [showShare, setShowShare] = useState(false);
  const [shareCode, setShareCode] = useState("");
  const [shareBusy, setShareBusy] = useState(false);
  const [importCode, setImportCode] = useState("");
  const [importBusy, setImportBusy] = useState(false);

  const [showStats, setShowStats] = useState(false);
  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickAddText, setQuickAddText] = useState("");
  const [quickAddExamples, setQuickAddExamples] = useState([]);
  const [aiPlaceholderIndex, setAiPlaceholderIndex] = useState(0);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [importError, setImportError] = useState("");

  const sessionCount = useRef(0);
  const dragInfo = useRef(null);
  const saveTimer = useRef(null);
  const newItemInputRef = useRef(null);
  const searchInputRef = useRef(null);
  const undoSnapshot = useRef(null);
  const toastTimer = useRef(null);
  const swipeState = useRef({});
  const sectionInputRefs = useRef({});
  const quickAddInputRef = useRef(null);
  const importFileRef = useRef(null);

  // ---------- Load ----------
  useEffect(() => {
    (async () => {
      if (typeof window === "undefined" || !window.storage) {
        setStorageUnavailable(true);
        setData(seedData());
        setLoading(false);
        return;
      }
      let loaded = null;
      try {
        const res = await withTimeout(window.storage.get(STORAGE_KEY, false), 8000, "Load");
        if (res && res.value) loaded = JSON.parse(res.value);
      } catch (e) { /* not found, or a real failure — either way fall back to a fresh list below */ }
      if (!loaded) {
        loaded = seedData();
      }
      loaded = applyRecurrenceResets(loaded);
      setData(loaded);
      setLoading(false);
      try {
        await withTimeout(window.storage.set(STORAGE_KEY, JSON.stringify(loaded), false), 8000, "Save");
      } catch (e) {
        setStorageUnavailable(true);
      }
    })();
  }, []);

  function applyRecurrenceResets(d) {
    const t = today();
    const dow = dowToday();
    let changed = false;
    const listsNeedingReset = new Set();
    d.lists.forEach((l) => {
      if (!l.recurrence || l.recurrence.type === "none") return;
      if (l.lastReset === t) return;
      if (l.recurrence.type === "daily") { listsNeedingReset.add(l.id); changed = true; }
      if (l.recurrence.type === "weekly" && l.recurrence.dow === dow) { listsNeedingReset.add(l.id); changed = true; }
    });
    if (!changed) return d;
    return {
      ...d,
      lists: d.lists.map((l) => (listsNeedingReset.has(l.id) ? { ...l, lastReset: t } : l)),
      items: d.items.map((i) => (listsNeedingReset.has(i.listId) ? { ...i, done: false } : i)),
    };
  }

  const pendingDataRef = useRef(null);

  const doSave = useCallback(async (next) => {
    if (typeof window === "undefined" || !window.storage) {
      setStorageUnavailable(true);
      setSaveState("error");
      return;
    }
    try {
      await withTimeout(window.storage.set(STORAGE_KEY, JSON.stringify(next), false), 8000, "Save");
      pendingDataRef.current = null;
      setStorageUnavailable(false);
      setSaveState("saved");
      setTimeout(() => setSaveState((s) => (s === "saved" ? "idle" : s)), 900);
    } catch (e) {
      setSaveState("error");
    }
  }, []);

  const persist = useCallback((next) => {
    setSaveState("saving");
    pendingDataRef.current = next;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => doSave(next), 300);
  }, [doSave]);

  // Flush any pending save immediately if the tab is hidden/closed, so a
  // debounced write in flight never gets lost when you close the laptop.
  useEffect(() => {
    const flush = () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (pendingDataRef.current) {
        // fire-and-forget; browsers won't reliably await async work on unload
        doSave(pendingDataRef.current);
      }
    };
    const onVisibility = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("beforeunload", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("beforeunload", flush);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [doSave]);

  const retrySave = () => {
    if (pendingDataRef.current) doSave(pendingDataRef.current);
    else if (data) doSave(data);
  };

  const update = (fn, snapshotForUndo) => {
    setData((prev) => {
      if (snapshotForUndo) undoSnapshot.current = prev;
      const next = fn(prev);
      persist(next);
      return next;
    });
  };

  const showToast = (message, undoable) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, undoable });
    toastTimer.current = setTimeout(() => setToast(null), 6000);
  };

  const doUndo = () => {
    if (undoSnapshot.current) {
      setData(undoSnapshot.current);
      persist(undoSnapshot.current);
      undoSnapshot.current = null;
    }
    setToast(null);
  };

  // ---------- Keyboard shortcuts ----------
  useEffect(() => {
    const handler = (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      const typing = tag === "INPUT" || tag === "TEXTAREA";
      if (e.key === "/" && !typing) {
        e.preventDefault();
        setQuickAddExamples(pickRandom(QUICK_ADD_EXAMPLES, 3));
        setQuickAddText("");
        setShowQuickAdd(true);
        return;
      }
      if (typing) return;
      if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        newItemInputRef.current?.focus();
      } else if (e.key === " " && focusedItemId) {
        e.preventDefault();
        toggleItem(focusedItemId);
      } else if (e.key.toLowerCase() === "e" && focusedItemId) {
        const it = data?.items.find((i) => i.id === focusedItemId);
        if (it) { setEditingItemId(it.id); setEditingItemText(it.text); }
      } else if (e.key.toLowerCase() === "d" && focusedItemId) {
        deleteItem(focusedItemId);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedItemId, data]);

  // ---------- Due-date browser notifications ----------
  useEffect(() => {
    if (typeof Notification === "undefined" || Notification.permission !== "granted" || !data) return;
    const check = () => {
      const now = Date.now();
      setData((prev) => {
        if (!prev) return prev;
        const due = prev.items.filter((i) => i.dueDate && i.dueTime && !i.done && !i.notified && new Date(`${i.dueDate}T${i.dueTime}`).getTime() <= now);
        if (due.length === 0) return prev;
        due.forEach((i) => {
          const list = prev.lists.find((l) => l.id === i.listId);
          try {
            new Notification(i.text, { body: list ? `Due now — ${list.name}` : "Due now", tag: i.id });
          } catch (e) {}
        });
        const dueIds = new Set(due.map((i) => i.id));
        const next = { ...prev, items: prev.items.map((it) => (dueIds.has(it.id) ? { ...it, notified: true } : it)) };
        persist(next);
        return next;
      });
    };
    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifPermission]);

  // ---------- Cycling AI placeholder ----------
  useEffect(() => {
    if (!showAI) return;
    const interval = setInterval(() => {
      setAiPlaceholderIndex((i) => (i + 1) % AI_PLACEHOLDER_EXAMPLES.length);
    }, 2600);
    return () => clearInterval(interval);
  }, [showAI]);

  if (loading || !data) {
    return (
      <div style={styles.loadingWrap}>
        <FontLoader />
        <div style={styles.loadingPulse}>LOADING MANIFEST…</div>
      </div>
    );
  }

  const { lists, sections, items, activeListId, stats } = data;
  const activeList = lists.find((l) => l.id === activeListId) || lists[0];

  const childrenOf = (itemId) => items.filter((i) => i.parentId === itemId).sort((a, b) => a.order - b.order);
  const hasChildren = (itemId) => items.some((i) => i.parentId === itemId);

  const leavesOfList = (listId) => items.filter((i) => i.listId === listId && !hasChildren(i.id));
  const doneCount = activeList ? leavesOfList(activeList.id).filter((i) => i.done).length : 0;
  const total = activeList ? leavesOfList(activeList.id).length : 0;
  const pct = total === 0 ? 0 : Math.round((doneCount / total) * 100);
  const allDone = total > 0 && doneCount === total;

  const countFor = (listId) => {
    const leaves = leavesOfList(listId);
    return { d: leaves.filter((i) => i.done).length, t: leaves.length };
  };

  const listSections = activeList ? sections.filter((s) => s.listId === activeList.id).sort((a, b) => a.order - b.order) : [];

  const passesFilter = (item) => {
    if (filterMode === "active" && item.done) return false;
    if (filterMode === "completed" && !item.done) return false;
    return true;
  };

  const localSearch = searchQuery.trim().toLowerCase();
  const globalSearchResults = localSearch
    ? items.filter((i) => i.text.toLowerCase().includes(localSearch)).map((i) => ({ item: i, list: lists.find((l) => l.id === i.listId) }))
    : [];

  // ---------- Mutations ----------
  const bumpStats = (prev, completedNow) => {
    const t = today();
    let s = { ...prev.stats };
    if (completedNow) {
      s.totalCompleted = (s.totalCompleted || 0) + 1;
      sessionCount.current += 1;
      if (s.lastActiveDate === t) {
        // same day, streak unchanged
      } else {
        const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        s.streak = s.lastActiveDate === yesterday ? (s.streak || 0) + 1 : 1;
        s.lastActiveDate = t;
      }
      const badges = new Set(s.badges || []);
      if (s.totalCompleted >= 100) badges.add("hundred");
      if (s.streak >= 7) badges.add("streak7");
      if (sessionCount.current >= 10) badges.add("speed10");
      s.badges = Array.from(badges);
    }
    return s;
  };

  const selectList = (id) => update((prev) => ({ ...prev, activeListId: id }));

  const addList = (fromTemplate) => {
    const name = newListName.trim();
    if (!name && !fromTemplate) return;
    if (fromTemplate) {
      const { list, sections: s, items: it } = buildFromTemplate(fromTemplate, name || undefined);
      update((prev) => ({ ...prev, lists: [...prev.lists, list], sections: [...prev.sections, ...s], items: [...prev.items, ...it], activeListId: list.id }));
    } else {
      const id = uid();
      const sectionId = uid();
      update((prev) => ({
        ...prev,
        lists: [...prev.lists, { id, name, icon: "📋", tags: [], recurrence: { type: "none", dow: 1 }, lastReset: today(), createdAt: Date.now() }],
        sections: [...prev.sections, { id: sectionId, listId: id, name: "Checklist", order: 0, collapsed: false }],
        activeListId: id,
      }));
    }
    setNewListName("");
    setAddingList(false);
    setShowTemplates(false);
  };

  const duplicateList = (list) => {
    const newListId = uid();
    const oldSections = sections.filter((s) => s.listId === list.id);
    const sectionIdMap = {};
    const newSections = oldSections.map((s) => {
      const nid = uid();
      sectionIdMap[s.id] = nid;
      return { ...s, id: nid, listId: newListId };
    });
    const oldItems = items.filter((i) => i.listId === list.id);
    const itemIdMap = {};
    const newItems = oldItems.map((i) => {
      const nid = uid();
      itemIdMap[i.id] = nid;
      return { ...i, id: nid };
    });
    newItems.forEach((i) => {
      i.listId = newListId;
      i.sectionId = i.sectionId ? sectionIdMap[i.sectionId] : null;
      i.parentId = i.parentId ? itemIdMap[i.parentId] : null;
      i.done = false;
    });
    const newList = { ...list, id: newListId, name: `${list.name} (copy)`, createdAt: Date.now(), lastReset: today() };
    update((prev) => ({ ...prev, lists: [...prev.lists, newList], sections: [...prev.sections, ...newSections], items: [...prev.items, ...newItems], activeListId: newListId }));
  };

  const deleteList = (id) => {
    const list = lists.find((l) => l.id === id);
    update((prev) => {
      const remainingLists = prev.lists.filter((l) => l.id !== id);
      return {
        ...prev,
        lists: remainingLists,
        sections: prev.sections.filter((s) => s.listId !== id),
        items: prev.items.filter((i) => i.listId !== id),
        activeListId: prev.activeListId === id ? (remainingLists[0]?.id ?? null) : prev.activeListId,
      };
    }, true);
    showToast(`Deleted "${list?.name}"`, true);
  };

  const setRecurrence = (type, dow) => {
    update((prev) => ({ ...prev, lists: prev.lists.map((l) => (l.id === activeList.id ? { ...l, recurrence: { type, dow: dow ?? l.recurrence.dow } } : l)) }));
  };

  const commitListRename = () => {
    const name = editingListName.trim();
    if (name) update((prev) => ({ ...prev, lists: prev.lists.map((l) => (l.id === editingListId ? { ...l, name } : l)) }));
    setEditingListId(null); setEditingListName("");
  };

  const addSection = () => {
    const name = newSectionName.trim();
    if (!name || !activeList) return;
    const maxOrder = listSections.reduce((m, s) => Math.max(m, s.order), -1);
    update((prev) => ({ ...prev, sections: [...prev.sections, { id: uid(), listId: activeList.id, name, order: maxOrder + 1, collapsed: false }] }));
    setNewSectionName(""); setAddingSection(false);
  };

  const toggleSectionCollapse = (sectionId) => {
    update((prev) => ({ ...prev, sections: prev.sections.map((s) => (s.id === sectionId ? { ...s, collapsed: !s.collapsed } : s)) }));
  };

  const deleteSection = (sectionId) => {
    update((prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s.id !== sectionId),
      items: prev.items.filter((i) => i.sectionId !== sectionId),
    }), true);
    showToast("Section deleted", true);
  };

  // recompute a parent's done state based on its children
  const recomputeParents = (itemsArr, parentIds) => {
    if (parentIds.size === 0) return itemsArr;
    return itemsArr.map((i) => {
      if (!parentIds.has(i.id)) return i;
      const kids = itemsArr.filter((k) => k.parentId === i.id);
      if (kids.length === 0) return i;
      const allChildrenDone = kids.every((k) => k.done);
      return { ...i, done: allChildrenDone };
    });
  };

  const toggleItem = (id) => {
    const target = items.find((i) => i.id === id);
    if (!target) return;
    const kids = childrenOf(id);
    const willComplete = !target.done;
    update((prev) => {
      let nextItems;
      if (kids.length > 0) {
        // toggling a parent with children: cascade to all children
        nextItems = prev.items.map((i) => (i.parentId === id ? { ...i, done: willComplete } : i));
        nextItems = nextItems.map((i) => (i.id === id ? { ...i, done: willComplete } : i));
      } else {
        nextItems = prev.items.map((i) => (i.id === id ? { ...i, done: willComplete } : i));
        if (target.parentId) nextItems = recomputeParents(nextItems, new Set([target.parentId]));
      }
      const nextStats = bumpStats(prev, willComplete);
      let listsFinished = nextStats.listsFinished || 0;
      const list = prev.lists.find((l) => l.id === target.listId);
      if (list) {
        const leaves = nextItems.filter((i) => i.listId === list.id && !nextItems.some((k) => k.parentId === i.id));
        const wasComplete = leaves.length > 0 && leaves.every((i) => (i.id === id ? !willComplete === false && i.done : i.done));
      }
      return { ...prev, items: nextItems, stats: nextStats };
    }, willComplete);
    if (willComplete) showToast("Task completed", true);
  };

  const addItem = (sectionId, rawText, inputRef) => {
    const raw = rawText;
    if (!raw.trim() || !activeList) return;
    const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
    update((prev) => {
      const sectionItems = prev.items.filter((i) => i.listId === activeList.id && i.sectionId === sectionId && !i.parentId);
      let maxOrder = sectionItems.reduce((m, i) => Math.max(m, i.order ?? 0), -1);
      const newItems = lines.map((text) => {
        maxOrder += 1;
        return { id: uid(), listId: activeList.id, sectionId, parentId: null, text, done: false, order: maxOrder, priority: "none", dueDate: null, dueTime: null, tag: null, notified: false };
      });
      return { ...prev, items: [...prev.items, ...newItems] };
    });
    setSectionInputs((s) => ({ ...s, [sectionId]: "" }));
    inputRef?.current?.focus();
  };

  // Quick Add: press "/" anywhere, type, Enter — adds to the current checklist
  // (or creates a "Quick tasks" list if none exists yet) without leaving the palette.
  const submitQuickAdd = (rawText) => {
    const text = (rawText ?? quickAddText).trim();
    if (!text) return;
    update((prev) => {
      let targetListId = prev.activeListId;
      let lists = prev.lists;
      let sectionsArr = prev.sections;
      let activeListId = prev.activeListId;
      if (!targetListId || !lists.some((l) => l.id === targetListId)) {
        const newListId = uid();
        const newSectionId = uid();
        lists = [...lists, { id: newListId, name: "Quick tasks", icon: "⚡", tags: [], recurrence: { type: "none", dow: 1 }, lastReset: today(), createdAt: Date.now() }];
        sectionsArr = [...sectionsArr, { id: newSectionId, listId: newListId, name: "Tasks", order: 0, collapsed: false }];
        targetListId = newListId;
        activeListId = newListId;
      }
      let targetSection = sectionsArr.filter((s) => s.listId === targetListId).sort((a, b) => a.order - b.order)[0];
      if (!targetSection) {
        targetSection = { id: uid(), listId: targetListId, name: "Tasks", order: 0, collapsed: false };
        sectionsArr = [...sectionsArr, targetSection];
      }
      const sectionItems = prev.items.filter((i) => i.listId === targetListId && i.sectionId === targetSection.id && !i.parentId);
      const maxOrder = sectionItems.reduce((m, i) => Math.max(m, i.order ?? 0), -1);
      const newItem = { id: uid(), listId: targetListId, sectionId: targetSection.id, parentId: null, text, done: false, order: maxOrder + 1, priority: "none", dueDate: null, dueTime: null, tag: null, notified: false };
      return { ...prev, lists, sections: sectionsArr, items: [...prev.items, newItem], activeListId };
    });
    setQuickAddText("");
    setQuickAddExamples(pickRandom(QUICK_ADD_EXAMPLES, 3));
    quickAddInputRef.current?.focus();
  };

  const addSubtask = (parentId) => {
    const text = subtaskText.trim();
    if (!text) return;
    const parent = items.find((i) => i.id === parentId);
    if (!parent) return;
    const kids = childrenOf(parentId);
    const maxOrder = kids.reduce((m, i) => Math.max(m, i.order), -1);
    update((prev) => {
      const newItems = [...prev.items, { id: uid(), listId: parent.listId, sectionId: parent.sectionId, parentId, text, done: false, order: maxOrder + 1, priority: "none", dueDate: null, dueTime: null, tag: null, notified: false }];
      const recomputed = recomputeParents(newItems, new Set([parentId]));
      return { ...prev, items: recomputed };
    });
    setSubtaskText("");
    setExpandedItems((e) => ({ ...e, [parentId]: true }));
  };

  const deleteItem = (id) => {
    const it = items.find((i) => i.id === id);
    update((prev) => {
      const idsToRemove = new Set([id, ...prev.items.filter((i) => i.parentId === id).map((i) => i.id)]);
      const nextItems = prev.items.filter((i) => !idsToRemove.has(i.id));
      const finalItems = it?.parentId ? recomputeParents(nextItems, new Set([it.parentId])) : nextItems;
      return { ...prev, items: finalItems };
    }, true);
    showToast("Task deleted", true);
    if (focusedItemId === id) setFocusedItemId(null);
  };

  const commitItemEdit = () => {
    const text = editingItemText.trim();
    if (text) update((prev) => ({ ...prev, items: prev.items.map((i) => (i.id === editingItemId ? { ...i, text } : i)) }));
    setEditingItemId(null); setEditingItemText("");
  };

  const setItemField = (id, field, value) => {
    update((prev) => ({ ...prev, items: prev.items.map((i) => (i.id === id ? { ...i, [field]: value } : i)) }));
  };

  const clearCompleted = () => {
    update((prev) => ({ ...prev, items: prev.items.filter((i) => !(i.listId === activeList.id && i.done && !prev.items.some((k) => k.parentId === i.id))) }), true);
    showToast("Cleared completed tasks", true);
  };

  // ---------- Drag reorder ----------
  const handleDrop = (group, targetIndex) => {
    const from = dragInfo.current;
    dragInfo.current = null;
    if (!from || from.group !== group) return;
    const reordered = [...group.list];
    const [moved] = reordered.splice(from.index, 1);
    reordered.splice(targetIndex, 0, moved);
    update((prev) => ({
      ...prev,
      items: prev.items.map((i) => {
        const idx = reordered.findIndex((r) => r.id === i.id);
        return idx >= 0 ? { ...i, order: idx } : i;
      }),
    }));
  };

  // ---------- AI ----------
  const runAIGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true); setAiError("");
    try {
      const json = await callClaude(
        `You are a checklist-generation assistant. The user wants a checklist for: "${aiPrompt.trim()}". Respond with ONLY valid JSON (no markdown fences, no commentary) in exactly this shape: {"name": string, "icon": "one emoji", "sections": [{"name": string, "items": [{"text": string, "priority": "none"|"low"|"med"|"high"}]}]}. Use 3-6 sections and 3-6 items each, tailored specifically and concretely to the request.`
      );
      const { listId, name, icon, sections: s, items: it } = jsonToListPayload(json);
      const newList = { id: listId, name, icon, tags: [], recurrence: { type: "none", dow: 1 }, lastReset: today(), createdAt: Date.now() };
      update((prev) => ({ ...prev, lists: [...prev.lists, newList], sections: [...prev.sections, ...s], items: [...prev.items, ...it], activeListId: listId }));
      setAiPrompt(""); setShowAI(false);
    } catch (e) {
      setAiError("Couldn't generate that checklist. Try describing it a bit differently.");
    } finally {
      setAiLoading(false);
    }
  };

  const runAIEdit = async () => {
    if (!aiEditPrompt.trim() || !activeList) return;
    setAiEditLoading(true); setAiError("");
    const snapshot = {
      name: activeList.name,
      sections: listSections.map((s) => ({
        name: s.name,
        items: items.filter((i) => i.sectionId === s.id && i.listId === activeList.id && !i.parentId).sort((a, b) => a.order - b.order).map((i) => ({ text: i.text, priority: i.priority })),
      })),
    };
    try {
      const json = await callClaude(
        `Here is a checklist as JSON: ${JSON.stringify(snapshot)}. Apply this change: "${aiEditPrompt.trim()}". Respond with ONLY the full updated checklist as JSON in the exact same shape (name, sections[{name, items[{text,priority}]}]) — no commentary, no markdown fences. Keep items not mentioned unchanged in wording; remove items the user asked to remove; add items the user asked to add.`
      );
      const oldItemsByText = {};
      items.filter((i) => i.listId === activeList.id).forEach((i) => { oldItemsByText[i.text.toLowerCase()] = i.done; });
      const { sections: s, items: it } = jsonToListPayload(json, activeList.id);
      it.forEach((i) => { if (oldItemsByText[i.text.toLowerCase()]) i.done = true; });
      update((prev) => ({
        ...prev,
        lists: json.name ? prev.lists.map((l) => (l.id === activeList.id ? { ...l, name: json.name } : l)) : prev.lists,
        sections: [...prev.sections.filter((sec) => sec.listId !== activeList.id), ...s],
        items: [...prev.items.filter((i2) => i2.listId !== activeList.id), ...it],
      }), true);
      showToast("Checklist updated by AI", true);
      setAiEditPrompt(""); setShowAIEdit(false);
    } catch (e) {
      setAiError("Couldn't apply that edit. Try rephrasing the instruction.");
    } finally {
      setAiEditLoading(false);
    }
  };

  // ---------- Share ----------
  const generateShare = async () => {
    if (!activeList) return;
    setShareBusy(true);
    const code = uid().slice(0, 6).toUpperCase();
    const payload = {
      list: activeList,
      sections: sections.filter((s) => s.listId === activeList.id),
      items: items.filter((i) => i.listId === activeList.id),
    };
    try {
      await window.storage.set(`shared-checklist:${code}`, JSON.stringify(payload), true);
      setShareCode(code);
    } catch (e) {
      setAiError("Couldn't create a share code right now.");
    } finally {
      setShareBusy(false);
    }
  };

  const importShared = async () => {
    const code = importCode.trim().toUpperCase();
    if (!code) return;
    setImportBusy(true);
    try {
      const res = await window.storage.get(`shared-checklist:${code}`, true);
      const payload = JSON.parse(res.value);
      const newListId = uid();
      const sectionIdMap = {};
      const newSections = payload.sections.map((s) => {
        const nid = uid(); sectionIdMap[s.id] = nid;
        return { ...s, id: nid, listId: newListId };
      });
      const itemIdMap = {};
      const newItems = payload.items.map((i) => { const nid = uid(); itemIdMap[i.id] = nid; return { ...i, id: nid }; });
      newItems.forEach((i) => { i.listId = newListId; i.sectionId = i.sectionId ? sectionIdMap[i.sectionId] : null; i.parentId = i.parentId ? itemIdMap[i.parentId] : null; });
      const newList = { ...payload.list, id: newListId, name: `${payload.list.name} (shared)`, createdAt: Date.now(), lastReset: today() };
      update((prev) => ({ ...prev, lists: [...prev.lists, newList], sections: [...prev.sections, ...newSections], items: [...prev.items, ...newItems], activeListId: newListId }));
      setImportCode(""); setShowShare(false);
    } catch (e) {
      setAiError("No checklist found for that code.");
    } finally {
      setImportBusy(false);
    }
  };

  // ---------- Export / delete ----------
  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "checklists-export.json";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!Array.isArray(parsed.lists) || !Array.isArray(parsed.items) || !Array.isArray(parsed.sections)) {
          throw new Error("Not a checklist backup file");
        }
        if (!parsed.stats) parsed.stats = { totalCompleted: 0, listsFinished: 0, streak: 0, lastActiveDate: "", badges: [] };
        setData(parsed);
        persist(parsed);
        setImportError("");
        showToast("Backup restored", false);
      } catch (err) {
        setImportError("That file doesn't look like a checklist backup.");
      }
    };
    reader.readAsText(file);
  };

  const deleteAllData = async () => {
    const fresh = { lists: [], sections: [], items: [], activeListId: null, stats: { totalCompleted: 0, listsFinished: 0, streak: 0, lastActiveDate: "", badges: [] } };
    setData(fresh);
    try { await window.storage.set(STORAGE_KEY, JSON.stringify(fresh), false); } catch (e) {}
  };

  // ---------- Swipe ----------
  const onTouchStart = (id, e) => { swipeState.current[id] = { x: e.touches[0].clientX, dx: 0 }; };
  const onTouchMove = (id, e) => {
    if (!swipeState.current[id]) return;
    swipeState.current[id].dx = e.touches[0].clientX - swipeState.current[id].x;
    const el = document.getElementById(`item-${id}`);
    if (el) el.style.transform = `translateX(${swipeState.current[id].dx}px)`;
  };
  const onTouchEnd = (id) => {
    const s = swipeState.current[id];
    const el = document.getElementById(`item-${id}`);
    if (el) el.style.transform = "";
    if (!s) return;
    if (s.dx > 80) toggleItem(id);
    if (s.dx < -80) deleteItem(id);
    delete swipeState.current[id];
  };

  const templateSuggestion = addingList && newListName.trim().length > 2 ? findTemplateMatch(newListName) : null;

  return (
    <div style={styles.app}>
      <FontLoader />
      <div style={styles.grain} />

      {storageUnavailable && (
        <div style={styles.storageBanner}>
          <span>
            <strong>Not saving right now.</strong> This session's changes are only in memory — closing or reloading will lose them until this reconnects.
          </span>
          <button
            style={styles.storageBannerBtn}
            onClick={async () => {
              try {
                await withTimeout(window.storage.set(STORAGE_KEY, JSON.stringify(data), false), 8000, "Save");
                setStorageUnavailable(false);
                setSaveState("saved");
                setTimeout(() => setSaveState((s) => (s === "saved" ? "idle" : s)), 900);
              } catch (e) { /* still down */ }
            }}
          >
            Try again
          </button>
        </div>
      )}

      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <div style={styles.brand}>
          <ListChecks size={18} color="var(--amber)" strokeWidth={2.5} />
          <span style={styles.brandText}>MANIFEST</span>
          <span style={styles.quickAddHint}>Press <kbd style={styles.kbd}>/</kbd> to add</span>
        </div>

        <div style={styles.searchBox}>
          <Search size={13} color="var(--text-dim)" />
          <input
            ref={searchInputRef}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search all tasks"
            style={styles.searchInput}
          />
        </div>

        {localSearch ? (
          <div style={styles.searchResults}>
            {globalSearchResults.length === 0 && <div style={styles.emptyItems}>No matches.</div>}
            {globalSearchResults.slice(0, 30).map(({ item, list }) => (
              <div key={item.id} style={styles.searchResultRow} onClick={() => { selectList(list?.id); setSearchQuery(""); }}>
                <span style={{ ...styles.miniCheck, ...(item.done ? styles.miniCheckDone : {}) }} />
                <span style={styles.searchResultText}>{item.text}</span>
                <span style={styles.searchResultList}>{list?.icon} {list?.name}</span>
              </div>
            ))}
          </div>
        ) : (
          <>
            <button style={styles.aiBtn} onClick={() => setShowAI(true)}>
              <Sparkles size={14} /> Build with AI
            </button>

            <div style={styles.sidebarLabel}>Checklists</div>
            <div style={styles.listNav}>
              {lists.map((l) => {
                const { d, t } = countFor(l.id);
                const active = activeList && l.id === activeList.id;
                return (
                  <div key={l.id} style={{ ...styles.navItem, ...(active ? styles.navItemActive : {}) }} onClick={() => selectList(l.id)}>
                    {editingListId === l.id ? (
                      <input autoFocus value={editingListName} onChange={(e) => setEditingListName(e.target.value)} onClick={(e) => e.stopPropagation()} onBlur={commitListRename}
                        onKeyDown={(e) => { if (e.key === "Enter") commitListRename(); if (e.key === "Escape") { setEditingListId(null); setEditingListName(""); } }}
                        style={styles.navInput} />
                    ) : (
                      <span style={styles.navItemName}>{l.icon} {l.name}</span>
                    )}
                    <span style={styles.navCount}>{String(d).padStart(2, "0")}/{String(t).padStart(2, "0")}</span>
                    <button aria-label="Rename" style={styles.navIconBtn} onClick={(e) => { e.stopPropagation(); setEditingListId(l.id); setEditingListName(l.name); }}><Pencil size={12} /></button>
                    <button aria-label="Delete" style={styles.navIconBtn} onClick={(e) => { e.stopPropagation(); deleteList(l.id); }}><Trash2 size={12} /></button>
                  </div>
                );
              })}
            </div>

            {addingList ? (
              <div style={styles.addListPanel}>
                <div style={styles.addListRow}>
                  <input autoFocus value={newListName} onChange={(e) => setNewListName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") addList(false); if (e.key === "Escape") { setAddingList(false); setNewListName(""); } }}
                    placeholder="New checklist name" style={styles.addListInput} />
                  <button style={styles.smallAmberBtn} onClick={() => addList(false)}><Check size={14} /></button>
                </div>
                {templateSuggestion && (
                  <div style={styles.suggestionRow} onClick={() => addList(templateSuggestion)}>
                    Looks like a <b>{templateSuggestion.name}</b> checklist — <span style={styles.suggestionLink}>use template</span>
                  </div>
                )}
                <button style={styles.templatesLinkBtn} onClick={() => setShowTemplates(true)}>Browse all templates →</button>
              </div>
            ) : (
              <button style={styles.addListBtn} onClick={() => setAddingList(true)}><Plus size={14} /> New checklist</button>
            )}

            <div style={styles.sidebarFooter}>
              {notifPermission !== "unsupported" && notifPermission !== "granted" && (
                <button
                  style={styles.footerLinkBtn}
                  onClick={async () => {
                    try {
                      const perm = await Notification.requestPermission();
                      setNotifPermission(perm);
                    } catch (e) {}
                  }}
                >
                  <Bell size={12} /> {notifPermission === "denied" ? "Notifications blocked" : "Enable due-date alerts"}
                </button>
              )}
              {notifPermission === "granted" && (
                <div style={styles.privacyRow}><Bell size={11} /> Due-date alerts on (while this tab is open)</div>
              )}
              <button style={styles.footerLinkBtn} onClick={() => setShowStats(true)}><Trophy size={12} /> Stats & streaks</button>
              <button style={styles.footerLinkBtn} onClick={() => setShowShare(true)}><Share2 size={12} /> Share / import</button>
              <button style={styles.footerLinkBtn} onClick={exportData}><Download size={12} /> Export data</button>
              <button style={styles.footerLinkBtn} onClick={() => importFileRef.current?.click()}>⭱ Import backup</button>
              <input ref={importFileRef} type="file" accept="application/json" onChange={handleImportFile} style={{ display: "none" }} />
              {importError && <div style={styles.errorText}>{importError}</div>}
              <div style={styles.privacyRow}><ShieldCheck size={11} /> Private by default</div>
              <div style={styles.saveIndicator}>
                {saveState === "saving" ? "SAVING…" : saveState === "saved" ? "SAVED" : ""}
              </div>
              {saveState === "error" && (
                <div style={styles.saveErrorRow}>
                  <span>Couldn't save — check your connection.</span>
                  <button style={styles.retrySaveBtn} onClick={retrySave}>Retry</button>
                </div>
              )}
            </div>
          </>
        )}
      </aside>

      {/* Main panel */}
      <main style={styles.main}>
        {!activeList ? (
          <div style={styles.emptyState}>
            <ListChecks size={32} color="var(--text-dim)" />
            <div style={styles.emptyTitle}>No checklists yet</div>
            <div style={styles.emptyBody}>Start one from the sidebar to begin tracking items.</div>
          </div>
        ) : (
          <div style={styles.panel}>
            <div style={styles.panelHeader}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={styles.eyebrow}>CHECKLIST — {String(lists.findIndex((l) => l.id === activeList.id) + 1).padStart(2, "0")}</div>
                <h1 style={styles.title}>{activeList.icon} {activeList.name}</h1>
                <div style={styles.toolbarRow}>
                  <button style={styles.toolbarBtn} onClick={() => duplicateList(activeList)}><Copy size={12} /> Duplicate</button>
                  <button style={styles.toolbarBtn} onClick={() => setShowAIEdit(true)}><Wand2 size={12} /> Ask AI to edit</button>
                  <RecurrencePicker recurrence={activeList.recurrence} onChange={setRecurrence} />
                </div>
              </div>
              <div style={styles.progressBlock}>
                <div style={styles.progressCount}>{String(doneCount).padStart(2, "0")}<span style={styles.progressCountSlash}>/</span>{String(total).padStart(2, "0")}</div>
                <div style={styles.progressTrack}><div style={{ ...styles.progressFill, width: `${pct}%`, background: allDone ? "var(--green)" : "var(--amber)" }} /></div>
                {stats.streak > 0 && <div style={styles.streakChip}>🔥 {stats.streak}-day streak</div>}
              </div>
            </div>

            {allDone && <div style={styles.stamp}><div style={styles.stampInner}>COMPLETE</div></div>}

            <div style={styles.filterRow}>
              {["all", "active", "completed"].map((f) => (
                <button key={f} style={{ ...styles.filterTab, ...(filterMode === f ? styles.filterTabActive : {}) }} onClick={() => setFilterMode(f)}>
                  {f[0].toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>

            {listSections.map((section) => {
              const topItems = items
                .filter((i) => i.listId === activeList.id && i.sectionId === section.id && !i.parentId)
                .filter(passesFilter)
                .sort((a, b) => a.order - b.order);
              const group = { list: items.filter((i) => i.listId === activeList.id && i.sectionId === section.id && !i.parentId).sort((a, b) => a.order - b.order) };
              return (
                <div key={section.id} style={styles.sectionBlock}>
                  <div style={styles.sectionHeader}>
                    <button style={styles.sectionCollapseBtn} onClick={() => toggleSectionCollapse(section.id)}>
                      {section.collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                    </button>
                    <span style={styles.sectionName}>{section.name}</span>
                    <button style={styles.navIconBtn} onClick={() => deleteSection(section.id)}><Trash2 size={12} /></button>
                  </div>
                  {!section.collapsed && (
                    <div>
                      {topItems.map((item) => {
                        const idxInGroup = group.list.findIndex((g) => g.id === item.id);
                        const kids = childrenOf(item.id);
                        const expanded = expandedItems[item.id];
                        return (
                          <div key={item.id}>
                            <ItemRow
                              item={item}
                              hasKids={kids.length > 0}
                              expanded={expanded}
                              focused={focusedItemId === item.id}
                              editing={editingItemId === item.id}
                              editingText={editingItemText}
                              onFocus={() => setFocusedItemId(item.id)}
                              onToggleExpand={() => setExpandedItems((e) => ({ ...e, [item.id]: !e[item.id] }))}
                              onToggle={() => toggleItem(item.id)}
                              onStartEdit={() => { setEditingItemId(item.id); setEditingItemText(item.text); }}
                              onChangeEditText={setEditingItemText}
                              onCommitEdit={commitItemEdit}
                              onDelete={() => deleteItem(item.id)}
                              onSetField={(f, v) => setItemField(item.id, f, v)}
                              onDragStart={() => (dragInfo.current = { group, index: idxInGroup })}
                              onDragEnter={(e) => e.preventDefault()}
                              onDrop={() => handleDrop(group, idxInGroup)}
                              onTouchStart={(e) => onTouchStart(item.id, e)}
                              onTouchMove={(e) => onTouchMove(item.id, e)}
                              onTouchEnd={() => onTouchEnd(item.id)}
                            />
                            {expanded && (
                              <div style={styles.subtaskArea}>
                                {kids.map((kid) => (
                                  <ItemRow
                                    key={kid.id}
                                    sub
                                    item={kid}
                                    hasKids={false}
                                    focused={focusedItemId === kid.id}
                                    editing={editingItemId === kid.id}
                                    editingText={editingItemText}
                                    onFocus={() => setFocusedItemId(kid.id)}
                                    onToggle={() => toggleItem(kid.id)}
                                    onStartEdit={() => { setEditingItemId(kid.id); setEditingItemText(kid.text); }}
                                    onChangeEditText={setEditingItemText}
                                    onCommitEdit={commitItemEdit}
                                    onDelete={() => deleteItem(kid.id)}
                                    onSetField={(f, v) => setItemField(kid.id, f, v)}
                                    onTouchStart={(e) => onTouchStart(kid.id, e)}
                                    onTouchMove={(e) => onTouchMove(kid.id, e)}
                                    onTouchEnd={() => onTouchEnd(kid.id)}
                                  />
                                ))}
                                <div style={styles.addSubtaskRow}>
                                  <CornerDownRight size={12} color="var(--text-dim)" />
                                  <input value={addingSubtaskFor === item.id ? subtaskText : ""} onFocus={() => setAddingSubtaskFor(item.id)}
                                    onChange={(e) => { setAddingSubtaskFor(item.id); setSubtaskText(e.target.value); }}
                                    onKeyDown={(e) => { if (e.key === "Enter") addSubtask(item.id); }}
                                    placeholder="Add sub-item and press Enter" style={styles.addSubtaskInput} />
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      <div style={styles.addItemRow}>
                        <span style={styles.addItemPlus}>+</span>
                        <input
                          ref={(el) => (sectionInputRefs.current[section.id] = el)}
                          value={sectionInputs[section.id] || ""}
                          onChange={(e) => setSectionInputs((s) => ({ ...s, [section.id]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              addItem(section.id, sectionInputs[section.id] || "", { current: sectionInputRefs.current[section.id] });
                            }
                          }}
                          placeholder={`Add an item to "${section.name}" (Enter, or paste multiple lines)`}
                          style={styles.addItemInput}
                        />
                        <button style={styles.addItemBtn} onClick={() => addItem(section.id, sectionInputs[section.id] || "", { current: sectionInputRefs.current[section.id] })}>Add</button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {addingSection ? (
              <div style={styles.addListRow}>
                <input autoFocus value={newSectionName} onChange={(e) => setNewSectionName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") addSection(); if (e.key === "Escape") setAddingSection(false); }}
                  placeholder="Section name" style={styles.addListInput} />
                <button style={styles.smallAmberBtn} onClick={addSection}><Check size={14} /></button>
              </div>
            ) : (
              <button style={styles.addSectionBtn} onClick={() => setAddingSection(true)}><Plus size={12} /> Add section</button>
            )}

            {doneCount > 0 && (
              <div style={styles.footerRow}>
                <button style={styles.clearBtn} onClick={clearCompleted}>Clear {doneCount} completed</button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Templates modal */}
      {showTemplates && (
        <Modal title="Choose a template" onClose={() => setShowTemplates(false)}>
          <div style={styles.templateGrid}>
            {TEMPLATES.map((t) => (
              <div key={t.key} style={styles.templateCard} onClick={() => addList(t)}>
                <div style={styles.templateIcon}>{t.icon}</div>
                <div style={styles.templateName}>{t.name}</div>
                <div style={styles.templateMeta}>{t.sections.length} sections · {t.sections.reduce((n, s) => n + s.items.length, 0)} items</div>
              </div>
            ))}
          </div>
        </Modal>
      )}

      {/* AI generate modal — single command box, like a chat input */}
      {showAI && (
        <Modal title="Build a checklist with AI" onClose={() => { setShowAI(false); setAiError(""); }}>
          <div style={styles.modalBody}>
            <div style={styles.modalHint}>What are you trying to accomplish?</div>
            <div style={styles.aiComposer}>
              <textarea
                autoFocus
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); runAIGenerate(); } }}
                placeholder={AI_PLACEHOLDER_EXAMPLES[aiPlaceholderIndex]}
                style={styles.aiComposerTextarea}
                rows={3}
              />
              <button style={styles.aiComposerBtn} onClick={runAIGenerate} disabled={aiLoading || !aiPrompt.trim()}>
                {aiLoading ? <Loader2 size={14} className="spin" /> : <><Sparkles size={14} /> Build</>}
              </button>
            </div>
            {aiError && <div style={styles.errorText}>{aiError}</div>}
          </div>
        </Modal>
      )}

      {/* AI edit modal */}
      {showAIEdit && (
        <Modal title={`Ask AI to edit "${activeList?.name}"`} onClose={() => { setShowAIEdit(false); setAiError(""); }}>
          <div style={styles.modalBody}>
            <div style={styles.modalHint}>What should change?</div>
            <div style={styles.aiComposer}>
              <textarea
                autoFocus
                value={aiEditPrompt}
                onChange={(e) => setAiEditPrompt(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); runAIEdit(); } }}
                placeholder='e.g. "Remove toiletries and add things I need for electronics engineering."'
                style={styles.aiComposerTextarea}
                rows={3}
              />
              <button style={styles.aiComposerBtn} onClick={runAIEdit} disabled={aiEditLoading || !aiEditPrompt.trim()}>
                {aiEditLoading ? <Loader2 size={14} className="spin" /> : <><Wand2 size={14} /> Apply</>}
              </button>
            </div>
            {aiError && <div style={styles.errorText}>{aiError}</div>}
          </div>
        </Modal>
      )}

      {/* Quick Add palette — press "/" anywhere */}
      {showQuickAdd && (
        <div style={styles.modalOverlay} onClick={() => setShowQuickAdd(false)}>
          <div style={styles.quickAddBox} onClick={(e) => e.stopPropagation()}>
            <div style={styles.quickAddInputRow}>
              <Search size={16} color="var(--amber)" />
              <input
                ref={quickAddInputRef}
                autoFocus
                value={quickAddText}
                onChange={(e) => setQuickAddText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") { e.preventDefault(); submitQuickAdd(); }
                  if (e.key === "Escape") setShowQuickAdd(false);
                }}
                placeholder="What do you want to add?"
                style={styles.quickAddInput}
              />
            </div>
            {!quickAddText && (
              <div style={styles.quickAddExamples}>
                {quickAddExamples.map((ex) => (
                  <div key={ex} style={styles.quickAddExampleRow} onClick={() => submitQuickAdd(ex)}>{ex}</div>
                ))}
              </div>
            )}
            <div style={styles.quickAddFooter}>
              Adding to <b>{activeList ? `${activeList.icon} ${activeList.name}` : "a new Quick tasks list"}</b> · Enter to add, keeps going · Esc to close
            </div>
          </div>
        </div>
      )}

      {/* Share modal */}
      {showShare && (
        <Modal title="Share & import" onClose={() => { setShowShare(false); setAiError(""); }}>
          <div style={styles.modalBody}>
            <div style={styles.modalHint}>Share the current checklist with a code. Anyone with the code can import a copy.</div>
            <button style={styles.primaryBtn} onClick={generateShare} disabled={shareBusy || !activeList}>
              {shareBusy ? "Generating…" : <><Share2 size={14} /> Get share code</>}
            </button>
            {shareCode && (
              <div style={styles.shareCodeBox}>
                <span style={styles.shareCode}>{shareCode}</span>
                <button style={styles.toolbarBtn} onClick={() => navigator.clipboard?.writeText(shareCode)}><Copy size={12} /> Copy</button>
              </div>
            )}
            <div style={{ ...styles.modalHint, marginTop: "18px" }}>Have a code? Import it as a new checklist.</div>
            <div style={styles.addListRow}>
              <input value={importCode} onChange={(e) => setImportCode(e.target.value)} placeholder="e.g. A1B2C3" style={styles.addListInput} />
              <button style={styles.smallAmberBtn} onClick={importShared} disabled={importBusy}><Check size={14} /></button>
            </div>
            {aiError && <div style={styles.errorText}>{aiError}</div>}
          </div>
        </Modal>
      )}

      {/* Stats modal */}
      {showStats && (
        <Modal title="Stats & streaks" onClose={() => setShowStats(false)}>
          <div style={styles.statsGrid}>
            <div style={styles.statCard}><div style={styles.statNum}>{stats.totalCompleted}</div><div style={styles.statLabel}>Tasks completed</div></div>
            <div style={styles.statCard}><div style={styles.statNum}>{stats.streak}</div><div style={styles.statLabel}>Day streak 🔥</div></div>
            <div style={styles.statCard}><div style={styles.statNum}>{lists.length}</div><div style={styles.statLabel}>Active checklists</div></div>
          </div>
          <div style={styles.badgeRow}>
            {stats.badges?.includes("hundred") && <span style={styles.badge}>🏆 First 100 tasks</span>}
            {stats.badges?.includes("streak7") && <span style={styles.badge}>🔥 7-day streak</span>}
            {stats.badges?.includes("speed10") && <span style={styles.badge}>⚡ 10 in one session</span>}
            {(!stats.badges || stats.badges.length === 0) && <span style={styles.modalHint}>Keep checking things off to earn badges.</span>}
          </div>
          <div style={{ ...styles.modalHint, marginTop: "20px", borderTop: "1px solid var(--border)", paddingTop: "14px" }}>
            Privacy: your data is private to your account. Export it anytime, or delete everything below.
          </div>
          <button style={styles.dangerBtn} onClick={() => { if (confirm("Delete all checklists and data? This can't be undone.")) deleteAllData(); }}>
            <Trash2 size={12} /> Delete all data
          </button>
        </Modal>
      )}

      {/* Toast */}
      {toast && (
        <div style={styles.toast}>
          <span>{toast.message}</span>
          {toast.undoable && <button style={styles.toastUndo} onClick={doUndo}>Undo</button>}
        </div>
      )}
    </div>
  );
}

function RecurrencePicker({ recurrence, onChange }) {
  const [open, setOpen] = useState(false);
  const label = recurrence.type === "none" ? "No repeat" : recurrence.type === "daily" ? "Repeats daily" : `Repeats weekly`;
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return (
    <div style={{ position: "relative" }}>
      <button style={styles.toolbarBtn} onClick={() => setOpen((o) => !o)}><Repeat size={12} /> {label}</button>
      {open && (
        <div style={styles.recurrenceDropdown}>
          {["none", "daily", "weekly"].map((t) => (
            <div key={t} style={styles.recurrenceOption} onClick={() => { onChange(t); if (t !== "weekly") setOpen(false); }}>
              {t === "none" ? "No repeat" : t === "daily" ? "Every day" : "Every week"}
            </div>
          ))}
          {recurrence.type === "weekly" && (
            <select value={recurrence.dow} onChange={(e) => { onChange("weekly", Number(e.target.value)); setOpen(false); }} style={styles.recurrenceSelect}>
              {days.map((d, i) => <option key={d} value={i}>{d}</option>)}
            </select>
          )}
        </div>
      )}
    </div>
  );
}

function ItemRow(props) {
  const {
    item, hasKids, expanded, focused, editing, editingText, sub,
    onFocus, onToggleExpand, onToggle, onStartEdit, onChangeEditText, onCommitEdit, onDelete, onSetField,
    onDragStart, onDragEnter, onDrop, onTouchStart, onTouchMove, onTouchEnd,
  } = props;
  const [showMeta, setShowMeta] = useState(false);
  const overdue = item.dueDate && item.dueDate < today() && !item.done;

  return (
    <div
      id={`item-${item.id}`}
      tabIndex={0}
      draggable={!sub}
      onDragStart={onDragStart}
      onDragEnter={onDragEnter}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      onFocus={onFocus}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      style={{ ...styles.itemRow, ...(sub ? styles.itemRowSub : {}), ...(focused ? styles.itemRowFocused : {}) }}
    >
      {!sub && <span style={styles.dragHandle}><GripVertical size={14} /></span>}
      {hasKids ? (
        <button style={styles.expandBtn} onClick={onToggleExpand}>{expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</button>
      ) : (
        !sub && <span style={{ width: "14px" }} />
      )}
      <button aria-label={item.done ? "Mark incomplete" : "Mark complete"} onClick={onToggle} style={{ ...styles.checkbox, ...(item.done ? styles.checkboxDone : {}) }}>
        {item.done && <Check size={13} strokeWidth={3} color="#12161F" />}
      </button>

      {editing ? (
        <input autoFocus value={editingText} onChange={(e) => onChangeEditText(e.target.value)} onBlur={onCommitEdit}
          onKeyDown={(e) => { if (e.key === "Enter") onCommitEdit(); if (e.key === "Escape") onCommitEdit(); }}
          style={styles.itemEditInput} />
      ) : (
        <span style={{ ...styles.itemText, ...(item.done ? styles.itemTextDone : {}) }} onDoubleClick={onStartEdit}>{item.text}</span>
      )}

      {item.priority !== "none" && <Flag size={11} color={PRIORITIES[item.priority].color} fill={PRIORITIES[item.priority].color} />}
      {item.dueDate && <span style={{ ...styles.dueChip, ...(overdue ? styles.dueChipOverdue : {}) }}><Calendar size={10} /> {item.dueDate}{item.dueTime ? ` ${item.dueTime}` : ""}</span>}
      {item.tag && <span style={styles.tagChip}>#{item.tag}</span>}

      <button style={styles.navIconBtn} onClick={() => setShowMeta((s) => !s)}>⋯</button>
      <button aria-label="Delete item" style={styles.itemDeleteBtn} onClick={onDelete}><X size={14} /></button>

      {showMeta && (
        <div style={styles.metaPopover} onClick={(e) => e.stopPropagation()}>
          <label style={styles.metaLabel}>Priority</label>
          <select value={item.priority} onChange={(e) => onSetField("priority", e.target.value)} style={styles.metaSelect}>
            {Object.entries(PRIORITIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <label style={styles.metaLabel}>Due date</label>
          <input type="date" value={item.dueDate || ""} onChange={(e) => { onSetField("dueDate", e.target.value || null); onSetField("notified", false); }} style={styles.metaSelect} />
          {item.dueDate && (
            <>
              <label style={styles.metaLabel}>Alert me at</label>
              <input type="time" value={item.dueTime || ""} onChange={(e) => { onSetField("dueTime", e.target.value || null); onSetField("notified", false); }} style={styles.metaSelect} />
            </>
          )}
          <label style={styles.metaLabel}>Tag</label>
          <input value={item.tag || ""} onChange={(e) => onSetField("tag", e.target.value || null)} placeholder="e.g. work" style={styles.metaSelect} />
        </div>
      )}
    </div>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <span style={styles.modalTitle}>{title}</span>
          <button style={styles.navIconBtn} onClick={onClose}><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function FontLoader() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;800;900&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
      :root {
        --bg: #12161F; --surface: #1A2029; --surface-raised: #212938; --border: #2E3847;
        --text: #E7EAEE; --text-dim: #8B95A5; --amber: #E8A33D; --green: #59B37D; --red: #D9695F;
      }
      * { box-sizing: border-box; }
      input:focus, button:focus, textarea:focus, select:focus { outline: 2px solid var(--amber); outline-offset: 1px; }
      button { cursor: pointer; }
      ::selection { background: var(--amber); color: #12161F; }
      .spin { animation: spin 900ms linear infinite; }
      @keyframes spin { to { transform: rotate(360deg); } }
      @keyframes stampIn {
        0% { opacity: 0; transform: translate(-50%,-50%) rotate(-14deg) scale(1.6); }
        60% { opacity: 1; transform: translate(-50%,-50%) rotate(-10deg) scale(0.95); }
        100% { opacity: 1; transform: translate(-50%,-50%) rotate(-10deg) scale(1); }
      }
      #item-row-transition { transition: transform 120ms ease; }
    `}</style>
  );
}

const styles = {
  app: { display: "flex", height: "100vh", minHeight: "100vh", width: "100%", background: "var(--bg)", color: "var(--text)", fontFamily: "'IBM Plex Sans', sans-serif", position: "relative", overflow: "hidden" },
  grain: { position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.025) 1px, transparent 0)", backgroundSize: "3px 3px" },
  loadingWrap: { display: "flex", alignItems: "center", justifyContent: "center", minHeight: "400px", background: "#12161F", color: "#8B95A5", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.08em", fontSize: "12px", borderRadius: "10px" },
  loadingPulse: { opacity: 0.8 },

  sidebar: { width: "260px", minWidth: "260px", borderRight: "1px solid var(--border)", background: "var(--surface)", display: "flex", flexDirection: "column", padding: "18px 14px", position: "relative", zIndex: 1, overflowY: "auto" },
  brand: { display: "flex", alignItems: "center", gap: "8px", padding: "2px 4px 14px 4px" },
  brandText: { fontFamily: "'Big Shoulders Display', sans-serif", fontWeight: 800, fontSize: "18px", letterSpacing: "0.06em" },
  searchBox: { display: "flex", alignItems: "center", gap: "6px", background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: "6px", padding: "7px 9px", marginBottom: "10px" },
  searchInput: { flex: 1, background: "transparent", border: "none", color: "var(--text)", fontSize: "12px", fontFamily: "'IBM Plex Sans', sans-serif" },
  searchResults: { display: "flex", flexDirection: "column", gap: "2px", overflowY: "auto", flex: 1 },
  searchResultRow: { display: "flex", alignItems: "center", gap: "8px", padding: "8px", borderRadius: "6px", cursor: "pointer", fontSize: "12px" },
  searchResultText: { flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  searchResultList: { color: "var(--text-dim)", fontSize: "10px", fontFamily: "'IBM Plex Mono', monospace" },
  miniCheck: { width: "10px", height: "10px", borderRadius: "3px", border: "1.5px solid var(--border)", display: "inline-block" },
  miniCheckDone: { background: "var(--amber)", borderColor: "var(--amber)" },

  aiBtn: { display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", background: "linear-gradient(135deg, rgba(232,163,61,0.16), rgba(232,163,61,0.04))", border: "1px solid var(--amber)", borderRadius: "7px", color: "var(--amber)", fontSize: "12.5px", fontWeight: 600, padding: "9px 10px", marginBottom: "14px" },

  sidebarLabel: { fontFamily: "'IBM Plex Mono', monospace", fontSize: "10px", letterSpacing: "0.14em", color: "var(--text-dim)", padding: "0 6px 8px 6px" },
  listNav: { display: "flex", flexDirection: "column", gap: "4px", overflowY: "auto" },
  navItem: { display: "flex", alignItems: "center", gap: "6px", padding: "9px 8px", borderRadius: "6px", cursor: "pointer", border: "1px solid transparent", fontSize: "13px" },
  navItemActive: { background: "var(--surface-raised)", border: "1px solid var(--border)" },
  navItemName: { flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  navInput: { flex: 1, background: "var(--bg)", border: "1px solid var(--amber)", borderRadius: "4px", color: "var(--text)", fontSize: "13px", padding: "2px 6px", fontFamily: "'IBM Plex Sans', sans-serif" },
  navCount: { fontFamily: "'IBM Plex Mono', monospace", fontSize: "10px", color: "var(--text-dim)" },
  navIconBtn: { background: "transparent", border: "none", color: "var(--text-dim)", padding: "2px", display: "flex", alignItems: "center" },

  addListPanel: { marginTop: "10px", display: "flex", flexDirection: "column", gap: "6px" },
  addListRow: { display: "flex", gap: "6px" },
  addListInput: { flex: 1, background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: "6px", color: "var(--text)", fontSize: "13px", padding: "7px 8px", fontFamily: "'IBM Plex Sans', sans-serif" },
  smallAmberBtn: { background: "var(--amber)", border: "none", borderRadius: "6px", color: "#12161F", padding: "0 10px", display: "flex", alignItems: "center" },
  suggestionRow: { fontSize: "11px", color: "var(--text-dim)", padding: "6px 8px", cursor: "pointer", background: "var(--surface-raised)", borderRadius: "6px" },
  suggestionLink: { color: "var(--amber)", textDecoration: "underline" },
  templatesLinkBtn: { background: "transparent", border: "none", color: "var(--text-dim)", fontSize: "11px", textAlign: "left", padding: "2px 4px", textDecoration: "underline" },
  addListBtn: { display: "flex", alignItems: "center", gap: "6px", background: "transparent", border: "1px dashed var(--border)", borderRadius: "6px", color: "var(--text-dim)", fontSize: "12px", padding: "9px 10px", marginTop: "10px" },

  sidebarFooter: { marginTop: "auto", paddingTop: "14px", display: "flex", flexDirection: "column", gap: "2px", borderTop: "1px solid var(--border)" },
  footerLinkBtn: { display: "flex", alignItems: "center", gap: "6px", background: "transparent", border: "none", color: "var(--text-dim)", fontSize: "11.5px", padding: "6px 4px", textAlign: "left" },
  privacyRow: { display: "flex", alignItems: "center", gap: "5px", fontSize: "10px", color: "var(--text-dim)", padding: "6px 4px 0 4px" },
  saveIndicator: { fontFamily: "'IBM Plex Mono', monospace", fontSize: "10px", letterSpacing: "0.1em", color: "var(--text-dim)", height: "14px", paddingTop: "8px" },
  saveErrorRow: { display: "flex", alignItems: "center", gap: "8px", fontSize: "10.5px", color: "var(--red)", padding: "4px 4px 0 4px" },
  retrySaveBtn: { background: "transparent", border: "1px solid var(--red)", borderRadius: "4px", color: "var(--red)", fontSize: "10px", padding: "2px 7px" },
  storageBanner: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 50, background: "#3A2422", borderBottom: "1px solid var(--red)", color: "#F3C9C4", fontSize: "12px", padding: "8px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" },
  storageBannerBtn: { background: "transparent", border: "1px solid var(--red)", borderRadius: "5px", color: "#F3C9C4", fontSize: "11px", padding: "4px 10px", whiteSpace: "nowrap" },

  main: { flex: 1, display: "flex", flexDirection: "column", padding: "28px 34px", overflowY: "auto", position: "relative", zIndex: 1 },
  emptyState: { margin: "auto", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", color: "var(--text-dim)" },
  emptyTitle: { fontFamily: "'Big Shoulders Display', sans-serif", fontWeight: 800, fontSize: "20px", color: "var(--text)", marginTop: "4px" },
  emptyBody: { fontSize: "13px", maxWidth: "260px" },

  panel: { position: "relative", maxWidth: "680px", width: "100%", margin: "0 auto" },
  panelHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "20px", borderBottom: "1px solid var(--border)", paddingBottom: "18px", marginBottom: "14px" },
  eyebrow: { fontFamily: "'IBM Plex Mono', monospace", fontSize: "11px", letterSpacing: "0.14em", color: "var(--amber)", marginBottom: "6px" },
  title: { fontFamily: "'Big Shoulders Display', sans-serif", fontWeight: 900, fontSize: "30px", letterSpacing: "0.01em", margin: 0, lineHeight: 1.05 },
  toolbarRow: { display: "flex", gap: "8px", marginTop: "10px", flexWrap: "wrap" },
  toolbarBtn: { display: "flex", alignItems: "center", gap: "5px", background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: "6px", color: "var(--text-dim)", fontSize: "11px", padding: "5px 9px" },
  recurrenceDropdown: { position: "absolute", top: "calc(100% + 4px)", left: 0, background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: "8px", padding: "6px", zIndex: 10, minWidth: "140px" },
  recurrenceOption: { padding: "7px 8px", fontSize: "12px", borderRadius: "5px", cursor: "pointer" },
  recurrenceSelect: { width: "100%", marginTop: "4px", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "5px", color: "var(--text)", fontSize: "12px", padding: "5px" },

  progressBlock: { display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "8px", minWidth: "130px" },
  progressCount: { fontFamily: "'IBM Plex Mono', monospace", fontSize: "20px", fontWeight: 600 },
  progressCountSlash: { color: "var(--text-dim)", margin: "0 2px" },
  progressTrack: { width: "130px", height: "6px", borderRadius: "3px", background: "var(--surface-raised)", overflow: "hidden", border: "1px solid var(--border)" },
  progressFill: { height: "100%", transition: "width 240ms ease, background 240ms ease" },
  streakChip: { fontSize: "11px", color: "var(--text-dim)", fontFamily: "'IBM Plex Mono', monospace" },

  stamp: { position: "absolute", top: "6px", right: "-8px", pointerEvents: "none", zIndex: 2 },
  stampInner: { fontFamily: "'Big Shoulders Display', sans-serif", fontWeight: 900, fontSize: "20px", letterSpacing: "0.12em", color: "var(--green)", border: "3px solid var(--green)", borderRadius: "6px", padding: "4px 12px", transform: "rotate(-10deg)", animation: "stampIn 420ms ease-out", background: "rgba(89,179,125,0.06)" },

  filterRow: { display: "flex", gap: "6px", marginBottom: "14px" },
  filterTab: { background: "transparent", border: "1px solid var(--border)", borderRadius: "20px", color: "var(--text-dim)", fontSize: "11px", padding: "5px 12px" },
  filterTabActive: { background: "var(--surface-raised)", color: "var(--text)", borderColor: "var(--amber)" },

  sectionBlock: { marginBottom: "10px" },
  sectionHeader: { display: "flex", alignItems: "center", gap: "6px", padding: "8px 4px", borderBottom: "1px solid var(--border)" },
  sectionCollapseBtn: { background: "transparent", border: "none", color: "var(--text-dim)", display: "flex" },
  sectionName: { flex: 1, fontFamily: "'IBM Plex Mono', monospace", fontSize: "11px", letterSpacing: "0.1em", color: "var(--text-dim)", textTransform: "uppercase" },

  itemList: { display: "flex", flexDirection: "column", gap: "2px" },
  emptyItems: { color: "var(--text-dim)", fontSize: "13px", padding: "18px 6px" },
  itemRow: { display: "flex", alignItems: "center", gap: "8px", padding: "9px 6px", borderBottom: "1px solid var(--border)", position: "relative", background: "var(--bg)" },
  itemRowSub: { paddingLeft: "30px", borderBottom: "1px dashed var(--border)" },
  itemRowFocused: { background: "var(--surface-raised)", borderRadius: "6px" },
  dragHandle: { color: "var(--text-dim)", cursor: "grab", display: "flex" },
  expandBtn: { background: "transparent", border: "none", color: "var(--text-dim)", display: "flex" },
  checkbox: { width: "21px", height: "21px", minWidth: "21px", borderRadius: "5px", border: "2px solid var(--border)", background: "var(--surface-raised)", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 120ms ease" },
  checkboxDone: { background: "var(--amber)", borderColor: "var(--amber)" },
  itemText: { flex: 1, fontSize: "13.5px", lineHeight: 1.4, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  itemTextDone: { color: "var(--text-dim)", textDecoration: "line-through" },
  itemEditInput: { flex: 1, background: "var(--surface-raised)", border: "1px solid var(--amber)", borderRadius: "5px", color: "var(--text)", fontSize: "13.5px", padding: "5px 8px", fontFamily: "'IBM Plex Sans', sans-serif" },
  itemDeleteBtn: { background: "transparent", border: "none", color: "var(--text-dim)", display: "flex", opacity: 0.7 },
  dueChip: { display: "flex", alignItems: "center", gap: "3px", fontSize: "10px", fontFamily: "'IBM Plex Mono', monospace", color: "var(--text-dim)", background: "var(--surface-raised)", borderRadius: "4px", padding: "2px 6px", whiteSpace: "nowrap" },
  dueChipOverdue: { color: "var(--red)" },
  tagChip: { fontSize: "10px", fontFamily: "'IBM Plex Mono', monospace", color: "var(--amber)", whiteSpace: "nowrap" },

  metaPopover: { position: "absolute", top: "calc(100% + 2px)", right: "8px", background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: "8px", padding: "10px", zIndex: 20, display: "flex", flexDirection: "column", gap: "4px", width: "160px" },
  metaLabel: { fontSize: "10px", color: "var(--text-dim)", marginTop: "4px" },
  metaSelect: { background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "5px", color: "var(--text)", fontSize: "12px", padding: "5px" },

  subtaskArea: { display: "flex", flexDirection: "column", gap: "0" },
  addSubtaskRow: { display: "flex", alignItems: "center", gap: "8px", padding: "8px 6px 8px 30px" },
  addSubtaskInput: { flex: 1, background: "transparent", border: "none", borderBottom: "1px solid var(--border)", color: "var(--text)", fontSize: "12.5px", padding: "4px 2px", fontFamily: "'IBM Plex Sans', sans-serif" },

  addSectionBtn: { display: "flex", alignItems: "center", gap: "5px", background: "transparent", border: "none", color: "var(--text-dim)", fontSize: "11.5px", padding: "8px 4px", alignSelf: "flex-start" },

  addItemRow: { display: "flex", alignItems: "center", gap: "10px", marginTop: "14px", padding: "8px 6px" },
  addItemPlus: { color: "var(--amber)", fontSize: "16px", width: "18px", textAlign: "center", fontFamily: "'IBM Plex Mono', monospace" },
  addItemInput: { flex: 1, background: "transparent", border: "none", borderBottom: "1px solid var(--border)", color: "var(--text)", fontSize: "14px", padding: "6px 2px", fontFamily: "'IBM Plex Sans', sans-serif" },
  addItemBtn: { background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: "6px", color: "var(--text)", fontSize: "13px", padding: "7px 14px" },

  footerRow: { display: "flex", justifyContent: "flex-end", marginTop: "10px" },
  clearBtn: { background: "transparent", border: "none", color: "var(--text-dim)", fontSize: "12px", textDecoration: "underline", padding: "4px" },

  modalOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 },
  modalCard: { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "12px", width: "min(520px, 90vw)", maxHeight: "80vh", overflowY: "auto", padding: "18px 20px" },
  modalHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" },
  modalTitle: { fontFamily: "'Big Shoulders Display', sans-serif", fontWeight: 800, fontSize: "18px" },
  modalBody: { display: "flex", flexDirection: "column", gap: "10px" },
  modalHint: { fontSize: "12px", color: "var(--text-dim)" },
  aiTextarea: { width: "100%", background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: "8px", color: "var(--text)", fontSize: "13px", padding: "10px", fontFamily: "'IBM Plex Sans', sans-serif", resize: "vertical" },
  aiComposer: { position: "relative", background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: "12px", padding: "12px 100px 40px 12px" },
  aiComposerTextarea: { width: "100%", background: "transparent", border: "none", color: "var(--text)", fontSize: "13.5px", lineHeight: 1.5, fontFamily: "'IBM Plex Sans', sans-serif", resize: "none" },
  aiComposerBtn: { position: "absolute", right: "10px", bottom: "10px", display: "flex", alignItems: "center", gap: "6px", background: "var(--amber)", border: "none", borderRadius: "7px", color: "#12161F", fontSize: "12.5px", fontWeight: 600, padding: "8px 12px" },

  quickAddHint: { marginLeft: "auto", fontSize: "10px", color: "var(--text-dim)", display: "flex", alignItems: "center", gap: "4px", fontFamily: "'IBM Plex Mono', monospace" },
  kbd: { background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: "4px", padding: "1px 5px", fontSize: "10px", color: "var(--amber)" },
  quickAddBox: { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "14px", width: "min(520px, 90vw)", padding: "8px", boxShadow: "0 20px 60px rgba(0,0,0,0.5)" },
  quickAddInputRow: { display: "flex", alignItems: "center", gap: "10px", padding: "12px 14px" },
  quickAddInput: { flex: 1, background: "transparent", border: "none", color: "var(--text)", fontSize: "16px", fontFamily: "'IBM Plex Sans', sans-serif" },
  quickAddExamples: { borderTop: "1px solid var(--border)", padding: "6px" },
  quickAddExampleRow: { padding: "9px 10px", borderRadius: "8px", fontSize: "13px", color: "var(--text-dim)", cursor: "pointer" },
  quickAddFooter: { borderTop: "1px solid var(--border)", padding: "9px 14px", fontSize: "10.5px", color: "var(--text-dim)" },
  errorText: { fontSize: "12px", color: "var(--red)" },
  primaryBtn: { display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", background: "var(--amber)", border: "none", borderRadius: "7px", color: "#12161F", fontSize: "13px", fontWeight: 600, padding: "10px" },
  dangerBtn: { display: "flex", alignItems: "center", gap: "6px", background: "transparent", border: "1px solid var(--red)", borderRadius: "7px", color: "var(--red)", fontSize: "12px", padding: "8px 12px", marginTop: "12px" },

  shareCodeBox: { display: "flex", alignItems: "center", gap: "10px", background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: "8px", padding: "10px 14px", marginTop: "6px" },
  shareCode: { fontFamily: "'IBM Plex Mono', monospace", fontSize: "18px", letterSpacing: "0.15em", color: "var(--amber)" },

  templateGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "10px" },
  templateCard: { background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: "10px", padding: "14px", cursor: "pointer", textAlign: "center" },
  templateIcon: { fontSize: "24px", marginBottom: "6px" },
  templateName: { fontSize: "12.5px", fontWeight: 600, marginBottom: "4px" },
  templateMeta: { fontSize: "10px", color: "var(--text-dim)" },

  statsGrid: { display: "flex", gap: "10px" },
  statCard: { flex: 1, background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: "10px", padding: "14px", textAlign: "center" },
  statNum: { fontFamily: "'Big Shoulders Display', sans-serif", fontWeight: 900, fontSize: "26px", color: "var(--amber)" },
  statLabel: { fontSize: "10.5px", color: "var(--text-dim)", marginTop: "4px" },
  badgeRow: { display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "14px" },
  badge: { background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: "20px", padding: "6px 12px", fontSize: "11.5px" },

  toast: { position: "fixed", bottom: "20px", left: "50%", transform: "translateX(-50%)", background: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: "8px", padding: "10px 16px", display: "flex", alignItems: "center", gap: "14px", fontSize: "12.5px", zIndex: 200, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" },
  toastUndo: { background: "transparent", border: "none", color: "var(--amber)", fontWeight: 600, fontSize: "12.5px" },
};
