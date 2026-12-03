/* ============================================================
   AI Schema Generator — Offline NLP Engine, Validator, Exporters & UI
   No API · No network · 100% browser-local
   ============================================================ */
(function (root) {
  "use strict";

  /* ==========================================================
     §1  PLURALIZATION, SINGULARIZATION & IDENTIFIER HELPERS
  ========================================================== */
  const IRREGULAR_S2P = {
    person: "people",
    child: "children",
    man: "men",
    woman: "women",
    mouse: "mice",
    goose: "geese",
    foot: "feet",
    tooth: "teeth",
    ox: "oxen",
    die: "dice",
    leaf: "leaves",
    shelf: "shelves",
    knife: "knives",
    life: "lives",
    wife: "wives",
    wolf: "wolves",
    half: "halves",
    calf: "calves",
    loaf: "loaves",
    thief: "thieves",
    quiz: "quizzes",
    bus: "buses",
    campus: "campuses",
    status: "statuses",
    bonus: "bonuses",
    focus: "focuses",
    virus: "viruses",
    census: "censuses",
    chorus: "choruses",
    syllabus: "syllabi",
    stimulus: "stimuli",
    analysis: "analyses",
    diagnosis: "diagnoses",
    thesis: "theses",
    crisis: "crises",
    basis: "bases",
    axis: "axes",
    oasis: "oases",
    hypothesis: "hypotheses",
    synopsis: "synopses",
    index: "indices",
    matrix: "matrices",
    vertex: "vertices",
    alias: "aliases",
    gas: "gases",
    canvas: "canvases",
    bias: "biases",
    lens: "lenses",
    hero: "heroes",
    potato: "potatoes",
    tomato: "tomatoes",
    echo: "echoes",
    curriculum: "curricula",
    criterion: "criteria",
    phenomenon: "phenomena",
    medium: "media",
    datum: "data"
  };

  const IRREGULAR_P2S = {};
  Object.keys(IRREGULAR_S2P).forEach(s => {
    IRREGULAR_P2S[IRREGULAR_S2P[s]] = s;
  });
  IRREGULAR_P2S.indexes = "index";
  IRREGULAR_P2S.syllabuses = "syllabus";
  IRREGULAR_P2S.persons = "person";

  const IRREGULAR_PLURALS = new Set(Object.values(IRREGULAR_S2P).concat(["indexes", "syllabuses", "persons"]));

  const UNCOUNTABLE = new Set([
    "staff", "equipment", "furniture", "information", "software", "hardware",
    "feedback", "data", "metadata", "media", "news", "series", "species",
    "sheep", "deer", "fish", "aircraft", "spacecraft", "watercraft", "hovercraft",
    "attendance", "billing", "payroll", "analytics", "logistics", "settings",
    "goods", "traffic", "merchandise", "research", "homework", "telemetry",
    "progress", "access"
  ]);

  const SINGULAR_US = new Set([
    "bus", "campus", "status", "bonus", "focus", "virus", "census", "chorus",
    "plus", "surplus", "apparatus", "prospectus", "radius", "cactus", "syllabus"
  ]);

  const SINGULAR_IS = new Set([
    "analysis", "diagnosis", "thesis", "crisis", "basis", "axis", "oasis",
    "hypothesis", "synopsis", "parenthesis", "nemesis"
  ]);

  const SINGULAR_AS_OS = new Set(["alias", "gas", "canvas", "bias", "atlas"]);

  const IE_PLURALS = new Set([
    "movies", "cookies", "calories", "zombies", "brownies", "foodies",
    "rookies", "selfies", "goalies", "beanies", "boogies", "genies"
  ]);

  function toSnake(s) {
    return String(s || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
  }

  function isAlreadyPluralSegment(w) {
    if (!w) return false;
    if (UNCOUNTABLE.has(w)) return true;
    if (IRREGULAR_PLURALS.has(w)) return true;
    if (IRREGULAR_S2P[w]) return false;
    if (SINGULAR_US.has(w) || SINGULAR_IS.has(w) || SINGULAR_AS_OS.has(w)) return false;
    if (/ss$/i.test(w)) return false; // class, address, process, business
    if (/(ses|xes|zes|ches|shes|ies|ves)$/i.test(w) && w.length > 3) return true;
    if (/s$/i.test(w) && !/(ss|us|is|as|os)$/i.test(w) && w.length > 2) return true;
    if (/(us)$/i.test(w) && !SINGULAR_US.has(w) && w.length > 3) return true; // menus, gurus, haikus
    return false;
  }

  function pluralizeSegment(w) {
    if (!w) return "records";
    const lower = w.toLowerCase();
    if (UNCOUNTABLE.has(lower)) return lower;
    if (IRREGULAR_S2P[lower]) return IRREGULAR_S2P[lower];
    if (isAlreadyPluralSegment(lower)) return lower;
    if (/(ss|x|z|ch|sh)$/i.test(lower) || SINGULAR_US.has(lower) || SINGULAR_AS_OS.has(lower)) {
      return lower + "es";
    }
    if (/[^aeiou]y$/i.test(lower)) {
      return lower.slice(0, -1) + "ies";
    }
    if (/s$/i.test(lower)) {
      return lower;
    }
    return lower + "s";
  }

  function pluralize(w) {
    const clean = toSnake(w);
    if (!clean) return "records";
    const parts = clean.split("_");
    parts[parts.length - 1] = pluralizeSegment(parts[parts.length - 1]);
    return parts.join("_");
  }

  function singularizeSegment(w) {
    if (!w) return "";
    const lower = w.toLowerCase();
    if (UNCOUNTABLE.has(lower)) return lower;
    if (IRREGULAR_P2S[lower]) return IRREGULAR_P2S[lower];
    if (IRREGULAR_S2P[lower]) return lower;
    if (IE_PLURALS.has(lower)) return lower.slice(0, -1);
    if (/ies$/i.test(lower) && lower.length > 4) return lower.slice(0, -3) + "y";
    if (/sses$/i.test(lower) && lower.length > 5) return lower.slice(0, -2);
    if (/(xes|zes|ches|shes)$/i.test(lower) && lower.length > 4) return lower.slice(0, -2);
    if (/oes$/i.test(lower) && lower.length > 4) return lower.slice(0, -2);
    if (/ses$/i.test(lower) && lower.length > 4) {
      // courses -> course, houses -> house, purchases -> purchase
      return lower.slice(0, -1);
    }
    if (/s$/i.test(lower) && !/(ss|us|is)$/i.test(lower) && lower.length > 2) {
      return lower.slice(0, -1);
    }
    if (/us$/i.test(lower) && !SINGULAR_US.has(lower) && lower.length > 3) {
      return lower.slice(0, -1); // menus -> menu
    }
    return lower;
  }

  function singularize(w) {
    const clean = toSnake(w);
    if (!clean) return "";
    const parts = clean.split("_");
    parts[parts.length - 1] = singularizeSegment(parts[parts.length - 1]);
    return parts.join("_");
  }

  let _tidSeq = 1;
  function nextTid() {
    return "t_" + (_tidSeq++);
  }

  function col(name, type, pk = false, fk = false, ref = null, refId = null, refCol = null) {
    return { name, type, pk, fk, ref, refId, refCol };
  }

  function cloneTables(tables) {
    return (tables || []).map(t => ({
      _tid: t._tid || nextTid(),
      name: t.name,
      columns: (t.columns || []).map(c => ({
        name: c.name,
        type: c.type,
        pk: !!c.pk,
        fk: !!c.fk,
        ref: c.fk ? (c.ref || null) : null,
        refId: c.fk ? (c.refId || null) : null,
        refCol: c.fk ? (c.refCol || null) : null
      }))
    }));
  }

  function ensureTableIds(tables) {
    const byName = new Map();
    tables.forEach(t => {
      if (!t._tid) t._tid = nextTid();
      if (t.name) byName.set(t.name.toLowerCase(), t);
    });
    tables.forEach(t => {
      (t.columns || []).forEach(c => {
        if (c.fk && c.ref) {
          const target = tables.find(x => x._tid === c.refId) || byName.get(c.ref.toLowerCase());
          if (target) {
            c.refId = target._tid;
            c.ref = target.name;
            const pk = target.columns.find(tc => tc.pk);
            if (pk && !c.refCol) c.refCol = pk.name;
          }
        } else if (!c.fk) {
          c.ref = null;
          c.refId = null;
          c.refCol = null;
        }
      });
    });
    return tables;
  }

  /* ==========================================================
     §2  TYPE INFERENCE & VALIDATION ENGINE
  ========================================================== */
  const TYPE_OPTIONS = [
    "INT", "BIGINT", "SMALLINT",
    "VARCHAR(20)", "VARCHAR(30)", "VARCHAR(50)", "VARCHAR(80)", "VARCHAR(100)", "VARCHAR(150)", "VARCHAR(255)",
    "TEXT", "DATE", "TIMESTAMP", "DATETIME",
    "DECIMAL(5,2)", "DECIMAL(8,2)", "DECIMAL(10,2)", "DECIMAL(15,2)",
    "BOOLEAN", "FLOAT", "JSON"
  ];

  const TYPE_RULES = [
    { re: /^(id)$/i, t: "INT" },
    { re: /(_id)$/i, t: "INT" },
    { re: /^(is_|has_|can_|allow_|should_)|(^|_)(active|enabled|visible|verified|confirmed|approved|published|completed|available|paid|deleted|archived|featured|married|subscribed)(_|$)/i, t: "BOOLEAN" },
    { re: /(created_at|updated_at|deleted_at|published_at|enrolled_at|logged_at|timestamp|datetime|_at$)/i, t: "TIMESTAMP" },
    { re: /(date|dob|birth|birthday|joined|expires|expiry|deadline|\bday\b|_day$)/i, t: "DATE" },
    { re: /email/i, t: "VARCHAR(100)" },
    { re: /(password|passcode|hash|token|secret)/i, t: "VARCHAR(255)" },
    { re: /(url|uri|link|image|photo|avatar|thumbnail|logo|website|icon|path)/i, t: "VARCHAR(255)" },
    { re: /(address|location|street|destination|origin)/i, t: "VARCHAR(255)" },
    { re: /(roll|phone|mobile|contact|account|room|license|tracking|card|serial|passport|invoice|order|policy|reference|badge|ticket|flight|gate|seat|pin|zip|postal|registration)_?num(ber)?$|(phone|mobile|contact|isbn|sku|ssn|vin|zip|postal|plate)/i, t: "VARCHAR(30)" },
    { re: /(views|impressions|downloads|clicks|file_size|bytes|population)/i, t: "BIGINT" },
    { re: /(count|qty|quantity|age|year|credits|seats|capacity|duration|days|hours|minutes|seconds|rank|score|stock|level|floor|points|priority|step|attempts|progress|copies|number|num)/i, t: "INT" },
    { re: /(rating|gpa|cgpa|percent|percentage|rate|commission)/i, t: "DECIMAL(5,2)" },
    { re: /(weight|height|distance|latitude|longitude|lat|lng|lon|speed|temperature|calories|bmi)/i, t: "FLOAT" },
    { re: /(price|amount|salary|cost|fee|balance|total|subtotal|budget|revenue|wage|fare|fine|rent|deposit|discount|tax|stipend|bonus|tuition)/i, t: "DECIMAL(10,2)" },
    { re: /(description|content|notes|bio|body|text|about|summary|comment|message|review|feedback|remarks|instructions|details|symptoms|diagnosis|ingredients|payload|metadata)/i, t: "TEXT" },
    { re: /(title|headline|subject)/i, t: "VARCHAR(150)" },
    { re: /(gender|status|state|role|currency|grade|class|section|blood_group|blood_type|tier|plan)/i, t: "VARCHAR(30)" },
    { re: /(username|category|type|genre|brand|model|make|city|country|nationality|language|specialty|specialization|department|unit|method|format|code|slug)/i, t: "VARCHAR(50)" },
    { re: /(json|config|preferences|settings)/i, t: "JSON" }
  ];

  function inferType(name) {
    const n = String(name || "").trim().toLowerCase();
    for (const r of TYPE_RULES) {
      if (r.re.test(n)) return r.t;
    }
    return "VARCHAR(100)";
  }

  function normalizeExplicitType(raw) {
    if (!raw) return null;
    const t = String(raw).trim().toUpperCase().replace(/\s+/g, " ");
    if (/^(INT|INTEGER)$/.test(t)) return "INT";
    if (t === "BIGINT") return "BIGINT";
    if (t === "SMALLINT") return "SMALLINT";
    if (t === "TEXT" || t === "CLOB") return "TEXT";
    if (t === "DATE") return "DATE";
    if (t === "TIMESTAMP" || t === "TIMESTAMPTZ") return "TIMESTAMP";
    if (t === "DATETIME") return "DATETIME";
    if (t === "BOOLEAN" || t === "BOOL") return "BOOLEAN";
    if (t === "FLOAT" || t === "DOUBLE" || t === "DOUBLE PRECISION" || t === "REAL") return "FLOAT";
    if (t === "JSON" || t === "JSONB") return "JSON";
    if (t === "VARCHAR" || t === "STRING") return "VARCHAR(100)";
    if (t === "CHAR") return "CHAR(10)";
    if (t === "DECIMAL" || t === "NUMERIC") return "DECIMAL(10,2)";
    const vc = t.match(/^(VAR)?CHAR\s*\(\s*(\d+)\s*\)$/);
    if (vc) {
      const len = parseInt(vc[2], 10);
      if (len >= 1 && len <= 65535) return `${vc[1] ? "VARCHAR" : "CHAR"}(${len})`;
    }
    const dec = t.match(/^(DECIMAL|NUMERIC)\s*\(\s*(\d+)(?:\s*,\s*(\d+))?\s*\)$/);
    if (dec) {
      const p = parseInt(dec[2], 10);
      const s = dec[3] !== undefined ? parseInt(dec[3], 10) : 0;
      if (p >= 1 && p <= 65 && s >= 0 && s <= p && s <= 30) {
        return `DECIMAL(${p},${s})`;
      }
    }
    return null;
  }

  function isValidDataType(type) {
    if (!type || typeof type !== "string") return false;
    const t = type.trim().toUpperCase().replace(/\s+/g, " ");
    if (/^(INT|INTEGER|BIGINT|SMALLINT|TINYINT|TEXT|CLOB|DATE|TIME|DATETIME|TIMESTAMP|TIMESTAMPTZ|BOOLEAN|BOOL|FLOAT|DOUBLE|DOUBLE PRECISION|REAL|JSON|JSONB|BLOB|BYTEA)$/.test(t)) {
      return true;
    }
    const vc = t.match(/^(VAR)?CHAR\s*\(\s*(\d+)\s*\)$/);
    if (vc) {
      const len = parseInt(vc[2], 10);
      return len >= 1 && len <= 65535;
    }
    const dec = t.match(/^(DECIMAL|NUMERIC)\s*\(\s*(\d+)(?:\s*,\s*(\d+))?\s*\)$/);
    if (dec) {
      const p = parseInt(dec[2], 10);
      const s = dec[3] !== undefined ? parseInt(dec[3], 10) : 0;
      return p >= 1 && p <= 65 && s >= 0 && s <= p && s <= 30;
    }
    return false;
  }

  function canonicalTypeGroup(type) {
    const t = String(type || "").trim().toUpperCase().replace(/\s+/g, "");
    if (t === "INTEGER" || t === "INT") return "INT";
    if (t === "BOOL" || t === "BOOLEAN") return "BOOLEAN";
    if (t === "TIMESTAMPTZ" || t === "TIMESTAMP") return "TIMESTAMP";
    if (t.startsWith("NUMERIC(")) return "DECIMAL(" + t.slice(8);
    return t;
  }

  function areTypesCompatibleForFK(fkType, pkType) {
    if (!isValidDataType(fkType) || !isValidDataType(pkType)) return false;
    return canonicalTypeGroup(fkType) === canonicalTypeGroup(pkType);
  }

  /* ==========================================================
     §3  NLP TOKENIZER
  ========================================================== */
  const NLP = {
    ACTION_WORDS: new Set([
      "create", "build", "make", "generate", "design", "setup", "add",
      "define", "include", "containing", "having", "using", "store", "manage", "track",
      "tracking", "managing", "monitoring", "storing", "handling", "recording",
      "organizing", "processing", "supporting", "running", "serving", "connecting"
    ]),
    DOMAIN_WORDS: new Set([
      "library", "ecommerce", "e-commerce", "hospital", "clinic", "healthcare",
      "school", "blog", "cms", "restaurant", "hotel", "hr", "payroll",
      "social", "inventory", "warehouse", "banking", "bank", "university",
      "college", "lms", "pharmacy"
    ]),
    RELATION_WORDS: new Set([
      "with", "has", "have", "belongs", "belong", "references", "referencing",
      "linked", "link", "contains", "contain", "associated", "related",
      "connect", "between", "join", "owns", "own", "places", "place",
      "books", "book", "writes", "write", "submits", "submit", "assigns", "assigned"
    ]),
    FIELD_SET: new Set([
      "name", "first_name", "last_name", "full_name", "email", "phone", "mobile",
      "address", "dob", "birth", "date_of_birth", "roll", "roll_number", "age",
      "gender", "title", "author", "isbn", "price", "amount", "salary", "cost",
      "fee", "balance", "total", "date", "description", "status", "password",
      "password_hash", "username", "content", "image", "image_url", "url",
      "rating", "quantity", "stock", "type", "category", "created", "created_at",
      "updated", "updated_at", "notes", "bio", "code", "number", "id", "grade",
      "class", "subject", "credits", "sku", "dosage", "specialization",
      "duration", "capacity", "location", "city", "country", "zip_code",
      "make", "model", "year", "vin", "license_plate", "fare", "fine", "weight"
    ]),
    TYPE_RE: /^(int|integer|varchar(\(\d+\))?|text|date|timestamp|datetime|decimal(\(\d+(,\d+)?\))?|numeric(\(\d+(,\d+)?\))?|float|double|boolean|bool|bigint|smallint|char(\(\d+\))?|json|blob)$/i,
    ENTITY_STOPWORDS: new Set([
      "a", "an", "the", "my", "our", "your", "their", "his", "her", "its",
      "for", "of", "in", "on", "at", "to", "with", "and", "or", "but", "from",
      "by", "as", "into", "onto", "per", "via", "about", "like", "where", "when",
      "while", "which", "who", "whom", "whose", "what", "why", "how",
      "is", "are", "was", "were", "be", "been", "being", "am",
      "do", "does", "did", "can", "could", "would", "should", "will", "shall", "may", "might", "must",
      "i", "me", "we", "us", "you", "they", "them", "he", "she", "it",
      "this", "that", "these", "those", "there", "here",
      "some", "any", "all", "each", "every", "both", "many", "much", "more", "most", "several", "various", "multiple", "different", "other", "another",
      "new", "old", "good", "great", "nice", "cool", "awesome", "simple", "basic", "complex", "full", "complete", "modern", "small", "large", "big",
      "something", "anything", "nothing", "everything", "someone", "anyone", "everyone", "stuff", "thing", "things", "idea", "ideas",
      "hello", "hi", "hey", "please", "thanks", "thank", "help", "ok", "okay", "yes", "no",
      "test", "testing", "sample", "example", "demo", "random", "whatever",
      "database", "db", "table", "tables", "schema", "schemas", "system", "systems",
      "application", "applications", "app", "apps", "website", "websites", "web", "site", "sites",
      "management", "platform", "platforms", "tool", "tools", "engine",
      "module", "modules", "service", "services", "portal", "portals", "software", "solution",
      "based", "called", "named", "also", "then", "than", "only", "just", "very", "really",
      "data", "info", "information", "record", "records", "field", "fields", "column", "columns",
      "entity", "entities", "detail", "details", "list", "etc"
    ]),

    tokenize(text) {
      const tokens = [];
      const words = String(text || "")
        .toLowerCase()
        .replace(/[,;()[\]{}:]/g, " ")
        .split(/\s+/)
        .filter(Boolean);
      const seen = new Set();
      words.forEach(w => {
        const clean = w.replace(/[^a-z0-9_-]/g, "");
        if (!clean || clean.length < 2) return;
        const norm = clean.replace(/-/g, "_");
        let kind = null;
        if (this.TYPE_RE.test(clean)) {
          kind = "type";
        } else if (this.ACTION_WORDS.has(clean)) {
          kind = "action";
        } else if (this.RELATION_WORDS.has(clean)) {
          kind = "relation";
        } else if (this.FIELD_SET.has(norm)) {
          kind = "field";
        } else if (this._isDomain(clean)) {
          kind = "domain";
        } else if (!this.ENTITY_STOPWORDS.has(norm) && !this.ENTITY_STOPWORDS.has(clean) && /^[a-z]/.test(clean)) {
          kind = "entity";
        }
        if (kind) {
          const dedupKey = kind + ":" + clean;
          if (!seen.has(dedupKey)) {
            seen.add(dedupKey);
            tokens.push({ word: clean, type: kind });
          }
        }
      });
      return tokens;
    },

    _isDomain(w) {
      return this.DOMAIN_WORDS.has(w) || this.DOMAIN_WORDS.has(w.replace(/-/g, ""));
    },

    renderTokens(tokens, container) {
      container.innerHTML = "";
      tokens.forEach(t => {
        const span = document.createElement("span");
        span.className = `nlp-token ${t.type}`;
        const labels = { entity: "entity", action: "action", field: "field", type: "sql-type", domain: "domain", relation: "relation" };
        span.title = labels[t.type] || t.type;
        span.textContent = t.word;
        container.appendChild(span);
      });
    }
  };

  /* ==========================================================
     §4  DOMAIN KNOWLEDGE BASE (13 domains)
  ========================================================== */
  const DOMAINS = [
    {
      key: "library",
      triggers: ["library", "book lending", "book management"],
      tables: [
        { name: "members", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("email", "VARCHAR(100)"), col("phone", "VARCHAR(20)"), col("membership_date", "DATE")] },
        { name: "books", columns: [col("id", "INT", true), col("title", "VARCHAR(150)"), col("author", "VARCHAR(100)"), col("isbn", "VARCHAR(20)"), col("category", "VARCHAR(50)"), col("copies_available", "INT")] },
        { name: "loans", columns: [col("id", "INT", true), col("member_id", "INT", false, true, "members"), col("book_id", "INT", false, true, "books"), col("issue_date", "DATE"), col("due_date", "DATE"), col("return_date", "DATE")] }
      ]
    },
    {
      key: "ecommerce",
      triggers: ["e-commerce", "ecommerce", "online store", "shopping", "online shop"],
      tables: [
        { name: "customers", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("email", "VARCHAR(100)"), col("phone", "VARCHAR(20)"), col("address", "VARCHAR(255)")] },
        { name: "products", columns: [col("id", "INT", true), col("name", "VARCHAR(150)"), col("description", "TEXT"), col("price", "DECIMAL(10,2)"), col("stock_quantity", "INT"), col("category", "VARCHAR(50)")] },
        { name: "orders", columns: [col("id", "INT", true), col("customer_id", "INT", false, true, "customers"), col("order_date", "DATE"), col("status", "VARCHAR(30)"), col("total_amount", "DECIMAL(10,2)")] },
        { name: "order_items", columns: [col("id", "INT", true), col("order_id", "INT", false, true, "orders"), col("product_id", "INT", false, true, "products"), col("quantity", "INT"), col("unit_price", "DECIMAL(10,2)")] },
        { name: "payments", columns: [col("id", "INT", true), col("order_id", "INT", false, true, "orders"), col("amount", "DECIMAL(10,2)"), col("payment_method", "VARCHAR(30)"), col("payment_date", "DATE"), col("status", "VARCHAR(30)")] }
      ]
    },
    {
      key: "hospital",
      triggers: ["hospital", "clinic", "healthcare", "medical center"],
      negative: ["veterinary", "vet clinic", "pet clinic", "animal hospital", "animal clinic"],
      tables: [
        { name: "patients", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("dob", "DATE"), col("gender", "VARCHAR(10)"), col("phone", "VARCHAR(20)"), col("address", "VARCHAR(255)")] },
        { name: "doctors", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("specialization", "VARCHAR(80)"), col("phone", "VARCHAR(20)")] },
        { name: "appointments", columns: [col("id", "INT", true), col("patient_id", "INT", false, true, "patients"), col("doctor_id", "INT", false, true, "doctors"), col("appointment_date", "DATE"), col("status", "VARCHAR(30)")] }
      ]
    },
    {
      key: "school",
      triggers: ["school", "student management", "classroom"],
      tables: [
        { name: "students", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("roll_number", "VARCHAR(20)"), col("class", "VARCHAR(20)"), col("email", "VARCHAR(100)"), col("date_of_birth", "DATE")] },
        { name: "teachers", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("subject", "VARCHAR(80)"), col("email", "VARCHAR(100)")] },
        { name: "courses", columns: [col("id", "INT", true), col("title", "VARCHAR(120)"), col("teacher_id", "INT", false, true, "teachers"), col("credits", "INT")] },
        { name: "enrollments", columns: [col("id", "INT", true), col("student_id", "INT", false, true, "students"), col("course_id", "INT", false, true, "courses"), col("grade", "VARCHAR(5)")] }
      ]
    },
    {
      key: "blog",
      triggers: ["blog", "cms", "content management", "blogging"],
      tables: [
        { name: "users", columns: [col("id", "INT", true), col("username", "VARCHAR(50)"), col("email", "VARCHAR(100)"), col("password_hash", "VARCHAR(255)"), col("created_at", "TIMESTAMP")] },
        { name: "posts", columns: [col("id", "INT", true), col("user_id", "INT", false, true, "users"), col("title", "VARCHAR(200)"), col("content", "TEXT"), col("published_at", "TIMESTAMP")] },
        { name: "comments", columns: [col("id", "INT", true), col("post_id", "INT", false, true, "posts"), col("user_id", "INT", false, true, "users"), col("content", "TEXT"), col("created_at", "TIMESTAMP")] },
        { name: "tags", columns: [col("id", "INT", true), col("name", "VARCHAR(50)")] }
      ]
    },
    {
      key: "restaurant",
      triggers: ["restaurant", "food ordering", "food delivery", "cafe", "dining"],
      tables: [
        { name: "customers", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("phone", "VARCHAR(20)"), col("email", "VARCHAR(100)")] },
        { name: "menu_items", columns: [col("id", "INT", true), col("name", "VARCHAR(120)"), col("description", "TEXT"), col("price", "DECIMAL(8,2)"), col("category", "VARCHAR(50)")] },
        { name: "orders", columns: [col("id", "INT", true), col("customer_id", "INT", false, true, "customers"), col("order_date", "TIMESTAMP"), col("status", "VARCHAR(30)"), col("total_amount", "DECIMAL(8,2)")] },
        { name: "order_items", columns: [col("id", "INT", true), col("order_id", "INT", false, true, "orders"), col("menu_item_id", "INT", false, true, "menu_items"), col("quantity", "INT")] }
      ]
    },
    {
      key: "hotel",
      triggers: ["hotel", "hotel booking", "room reservation", "lodging"],
      tables: [
        { name: "guests", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("email", "VARCHAR(100)"), col("phone", "VARCHAR(20)")] },
        { name: "rooms", columns: [col("id", "INT", true), col("room_number", "VARCHAR(10)"), col("type", "VARCHAR(50)"), col("price_per_night", "DECIMAL(8,2)"), col("status", "VARCHAR(20)")] },
        { name: "bookings", columns: [col("id", "INT", true), col("guest_id", "INT", false, true, "guests"), col("room_id", "INT", false, true, "rooms"), col("check_in", "DATE"), col("check_out", "DATE"), col("total_amount", "DECIMAL(10,2)")] }
      ]
    },
    {
      key: "employee",
      triggers: ["hr system", "payroll", "human resources", "employee management"],
      tables: [
        { name: "departments", columns: [col("id", "INT", true), col("name", "VARCHAR(100)")] },
        { name: "employees", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("email", "VARCHAR(100)"), col("department_id", "INT", false, true, "departments"), col("position", "VARCHAR(80)"), col("salary", "DECIMAL(10,2)"), col("hire_date", "DATE")] },
        { name: "attendance", columns: [col("id", "INT", true), col("employee_id", "INT", false, true, "employees"), col("date", "DATE"), col("status", "VARCHAR(20)")] }
      ]
    },
    {
      key: "social",
      triggers: ["social media", "social network", "instagram", "facebook", "twitter"],
      tables: [
        { name: "users", columns: [col("id", "INT", true), col("username", "VARCHAR(50)"), col("email", "VARCHAR(100)"), col("password_hash", "VARCHAR(255)"), col("bio", "TEXT"), col("created_at", "TIMESTAMP")] },
        { name: "posts", columns: [col("id", "INT", true), col("user_id", "INT", false, true, "users"), col("content", "TEXT"), col("image_url", "VARCHAR(255)"), col("created_at", "TIMESTAMP")] },
        { name: "follows", columns: [col("id", "INT", true), col("follower_id", "INT", false, true, "users"), col("following_id", "INT", false, true, "users"), col("created_at", "TIMESTAMP")] },
        { name: "likes", columns: [col("id", "INT", true), col("user_id", "INT", false, true, "users"), col("post_id", "INT", false, true, "posts"), col("created_at", "TIMESTAMP")] },
        { name: "comments", columns: [col("id", "INT", true), col("post_id", "INT", false, true, "posts"), col("user_id", "INT", false, true, "users"), col("content", "TEXT"), col("created_at", "TIMESTAMP")] }
      ]
    },
    {
      key: "inventory",
      triggers: ["inventory", "warehouse", "stock management", "supply chain"],
      tables: [
        { name: "categories", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("description", "TEXT")] },
        { name: "products", columns: [col("id", "INT", true), col("name", "VARCHAR(150)"), col("category_id", "INT", false, true, "categories"), col("sku", "VARCHAR(50)"), col("quantity", "INT"), col("unit_price", "DECIMAL(10,2)"), col("reorder_level", "INT")] },
        { name: "suppliers", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("email", "VARCHAR(100)"), col("phone", "VARCHAR(20)"), col("address", "VARCHAR(255)")] },
        { name: "purchase_orders", columns: [col("id", "INT", true), col("supplier_id", "INT", false, true, "suppliers"), col("product_id", "INT", false, true, "products"), col("quantity", "INT"), col("order_date", "DATE"), col("status", "VARCHAR(30)")] }
      ]
    },
    {
      key: "banking",
      triggers: ["banking", "bank", "finance app", "bank account"],
      negative: ["blood bank", "question bank", "river bank", "memory bank", "food bank"],
      tables: [
        { name: "customers", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("email", "VARCHAR(100)"), col("phone", "VARCHAR(20)"), col("address", "VARCHAR(255)"), col("date_of_birth", "DATE")] },
        { name: "accounts", columns: [col("id", "INT", true), col("customer_id", "INT", false, true, "customers"), col("account_number", "VARCHAR(20)"), col("account_type", "VARCHAR(30)"), col("balance", "DECIMAL(15,2)"), col("created_at", "TIMESTAMP")] },
        { name: "transactions", columns: [col("id", "INT", true), col("account_id", "INT", false, true, "accounts"), col("type", "VARCHAR(20)"), col("amount", "DECIMAL(15,2)"), col("description", "VARCHAR(255)"), col("transaction_date", "TIMESTAMP")] }
      ]
    },
    {
      key: "university",
      triggers: ["university", "college", "lms", "learning management", "e-learning", "online course"],
      tables: [
        { name: "students", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("email", "VARCHAR(100)"), col("enrollment_date", "DATE")] },
        { name: "instructors", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("email", "VARCHAR(100)"), col("expertise", "VARCHAR(100)")] },
        { name: "courses", columns: [col("id", "INT", true), col("title", "VARCHAR(150)"), col("instructor_id", "INT", false, true, "instructors"), col("description", "TEXT"), col("duration_hours", "INT")] },
        { name: "enrollments", columns: [col("id", "INT", true), col("student_id", "INT", false, true, "students"), col("course_id", "INT", false, true, "courses"), col("enrolled_at", "TIMESTAMP"), col("progress_percent", "INT"), col("grade", "VARCHAR(5)")] }
      ]
    },
    {
      key: "pharmacy",
      triggers: ["pharmacy", "drugstore", "prescription management"],
      tables: [
        { name: "patients", columns: [col("id", "INT", true), col("name", "VARCHAR(100)"), col("dob", "DATE"), col("phone", "VARCHAR(20)")] },
        { name: "medicines", columns: [col("id", "INT", true), col("name", "VARCHAR(150)"), col("manufacturer", "VARCHAR(100)"), col("price", "DECIMAL(8,2)"), col("stock_quantity", "INT"), col("expiry_date", "DATE")] },
        { name: "prescriptions", columns: [col("id", "INT", true), col("patient_id", "INT", false, true, "patients"), col("medicine_id", "INT", false, true, "medicines"), col("dosage", "VARCHAR(50)"), col("prescribed_date", "DATE")] }
      ]
    }
  ];

  /* ==========================================================
     §5  ENTITY BLUEPRINTS & RELATIONSHIP RULES (CUSTOM PROMPTS)
  ========================================================== */
  const ENTITY_BLUEPRINTS = {
    user: [["name", "VARCHAR(100)"], ["username", "VARCHAR(50)"], ["email", "VARCHAR(100)"], ["password_hash", "VARCHAR(255)"], ["created_at", "TIMESTAMP"]],
    customer: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["phone", "VARCHAR(20)"], ["address", "VARCHAR(255)"]],
    client: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["phone", "VARCHAR(20)"], ["company", "VARCHAR(100)"]],
    member: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["phone", "VARCHAR(20)"], ["joined_date", "DATE"], ["status", "VARCHAR(30)"]],
    guest: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["phone", "VARCHAR(20)"]],
    passenger: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["phone", "VARCHAR(20)"], ["passport_number", "VARCHAR(30)"]],
    patient: [["name", "VARCHAR(100)"], ["dob", "DATE"], ["gender", "VARCHAR(10)"], ["phone", "VARCHAR(20)"], ["address", "VARCHAR(255)"]],
    student: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["roll_number", "VARCHAR(30)"], ["date_of_birth", "DATE"]],
    employee: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["position", "VARCHAR(80)"], ["salary", "DECIMAL(10,2)"], ["hire_date", "DATE"]],
    staff: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["role", "VARCHAR(50)"], ["phone", "VARCHAR(20)"]],
    trainer: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["specialty", "VARCHAR(100)"], ["phone", "VARCHAR(20)"]],
    instructor: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["expertise", "VARCHAR(100)"]],
    teacher: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["subject", "VARCHAR(80)"]],
    doctor: [["name", "VARCHAR(100)"], ["specialization", "VARCHAR(80)"], ["email", "VARCHAR(100)"], ["phone", "VARCHAR(20)"]],
    vet: [["name", "VARCHAR(100)"], ["specialization", "VARCHAR(80)"], ["phone", "VARCHAR(20)"]],
    agent: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["phone", "VARCHAR(20)"], ["license_number", "VARCHAR(30)"]],
    driver: [["name", "VARCHAR(100)"], ["phone", "VARCHAR(20)"], ["license_number", "VARCHAR(30)"], ["status", "VARCHAR(30)"]],
    organizer: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["organization", "VARCHAR(100)"]],
    attendee: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["phone", "VARCHAR(20)"]],
    creator: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["bio", "TEXT"]],
    listener: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["created_at", "TIMESTAMP"]],
    freelancer: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["skills", "TEXT"], ["hourly_rate", "DECIMAL(10,2)"]],
    author: [["name", "VARCHAR(100)"], ["bio", "TEXT"], ["country", "VARCHAR(50)"]],
    artist: [["name", "VARCHAR(100)"], ["genre", "VARCHAR(50)"], ["country", "VARCHAR(50)"]],
    vendor: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["phone", "VARCHAR(20)"]],
    supplier: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["phone", "VARCHAR(20)"], ["address", "VARCHAR(255)"]],
    owner: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["phone", "VARCHAR(20)"]],
    buyer: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["phone", "VARCHAR(20)"]],
    pet: [["name", "VARCHAR(100)"], ["species", "VARCHAR(50)"], ["breed", "VARCHAR(50)"], ["age", "INT"]],
    product: [["name", "VARCHAR(150)"], ["description", "TEXT"], ["price", "DECIMAL(10,2)"], ["stock_quantity", "INT"]],
    item: [["name", "VARCHAR(150)"], ["description", "TEXT"], ["price", "DECIMAL(10,2)"], ["quantity", "INT"]],
    menu_item: [["name", "VARCHAR(120)"], ["description", "TEXT"], ["price", "DECIMAL(8,2)"], ["category", "VARCHAR(50)"]],
    course: [["title", "VARCHAR(150)"], ["description", "TEXT"], ["credits", "INT"]],
    book: [["title", "VARCHAR(150)"], ["isbn", "VARCHAR(30)"], ["published_year", "INT"], ["copies_available", "INT"]],
    movie: [["title", "VARCHAR(150)"], ["release_year", "INT"], ["duration_minutes", "INT"], ["rating", "DECIMAL(3,2)"]],
    song: [["title", "VARCHAR(150)"], ["duration_seconds", "INT"], ["release_date", "DATE"]],
    album: [["title", "VARCHAR(150)"], ["release_date", "DATE"]],
    playlist: [["name", "VARCHAR(100)"], ["description", "TEXT"], ["created_at", "TIMESTAMP"]],
    podcast: [["title", "VARCHAR(150)"], ["description", "TEXT"], ["category", "VARCHAR(50)"]],
    episode: [["title", "VARCHAR(150)"], ["duration_minutes", "INT"], ["published_at", "TIMESTAMP"]],
    article: [["title", "VARCHAR(150)"], ["content", "TEXT"], ["published_at", "TIMESTAMP"]],
    post: [["title", "VARCHAR(150)"], ["content", "TEXT"], ["created_at", "TIMESTAMP"]],
    comment: [["content", "TEXT"], ["created_at", "TIMESTAMP"]],
    reply: [["content", "TEXT"], ["created_at", "TIMESTAMP"]],
    review: [["rating", "INT"], ["comment", "TEXT"], ["created_at", "TIMESTAMP"]],
    message: [["content", "TEXT"], ["sent_at", "TIMESTAMP"], ["is_read", "BOOLEAN"]],
    notification: [["message", "TEXT"], ["is_read", "BOOLEAN"], ["created_at", "TIMESTAMP"]],
    ticket: [["subject", "VARCHAR(150)"], ["description", "TEXT"], ["status", "VARCHAR(30)"], ["priority", "VARCHAR(20)"], ["created_at", "TIMESTAMP"]],
    task: [["title", "VARCHAR(150)"], ["description", "TEXT"], ["status", "VARCHAR(30)"], ["due_date", "DATE"]],
    project: [["name", "VARCHAR(100)"], ["description", "TEXT"], ["start_date", "DATE"], ["status", "VARCHAR(30)"]],
    team: [["name", "VARCHAR(100)"], ["description", "TEXT"], ["created_at", "TIMESTAMP"]],
    department: [["name", "VARCHAR(100)"], ["location", "VARCHAR(100)"]],
    organization: [["name", "VARCHAR(100)"], ["email", "VARCHAR(100)"], ["created_at", "TIMESTAMP"]],
    company: [["name", "VARCHAR(100)"], ["industry", "VARCHAR(80)"], ["website", "VARCHAR(255)"]],
    order: [["order_date", "TIMESTAMP"], ["status", "VARCHAR(30)"], ["total_amount", "DECIMAL(10,2)"]],
    order_item: [["quantity", "INT"], ["unit_price", "DECIMAL(10,2)"]],
    payment: [["amount", "DECIMAL(10,2)"], ["payment_method", "VARCHAR(30)"], ["payment_date", "TIMESTAMP"], ["status", "VARCHAR(30)"]],
    invoice: [["invoice_number", "VARCHAR(30)"], ["amount", "DECIMAL(10,2)"], ["issued_date", "DATE"], ["status", "VARCHAR(30)"]],
    bill: [["amount", "DECIMAL(10,2)"], ["status", "VARCHAR(30)"], ["issued_date", "DATE"]],
    fine: [["amount", "DECIMAL(8,2)"], ["reason", "VARCHAR(150)"], ["paid", "BOOLEAN"], ["issued_date", "DATE"]],
    transaction: [["type", "VARCHAR(20)"], ["amount", "DECIMAL(15,2)"], ["description", "VARCHAR(255)"], ["transaction_date", "TIMESTAMP"]],
    account: [["account_number", "VARCHAR(30)"], ["account_type", "VARCHAR(30)"], ["balance", "DECIMAL(15,2)"], ["created_at", "TIMESTAMP"]],
    card: [["card_number", "VARCHAR(30)"], ["card_type", "VARCHAR(30)"], ["expiry_date", "DATE"], ["status", "VARCHAR(20)"]],
    credit_card: [["card_number", "VARCHAR(30)"], ["expiry_date", "DATE"], ["credit_limit", "DECIMAL(10,2)"]],
    subscription: [["status", "VARCHAR(30)"], ["start_date", "DATE"], ["end_date", "DATE"]],
    plan: [["name", "VARCHAR(100)"], ["price", "DECIMAL(10,2)"], ["duration_days", "INT"], ["description", "TEXT"]],
    workout_plan: [["name", "VARCHAR(100)"], ["level", "VARCHAR(30)"], ["duration_weeks", "INT"], ["description", "TEXT"]],
    membership: [["start_date", "DATE"], ["end_date", "DATE"], ["status", "VARCHAR(30)"], ["fee", "DECIMAL(10,2)"]],
    booking: [["booking_date", "TIMESTAMP"], ["status", "VARCHAR(30)"], ["total_amount", "DECIMAL(10,2)"]],
    reservation: [["reservation_date", "TIMESTAMP"], ["status", "VARCHAR(30)"], ["notes", "TEXT"]],
    appointment: [["appointment_date", "TIMESTAMP"], ["status", "VARCHAR(30)"], ["notes", "TEXT"]],
    visit: [["visit_date", "TIMESTAMP"], ["reason", "VARCHAR(150)"], ["notes", "TEXT"]],
    rental: [["start_date", "DATE"], ["end_date", "DATE"], ["total_amount", "DECIMAL(10,2)"], ["status", "VARCHAR(30)"]],
    shipment: [["tracking_number", "VARCHAR(30)"], ["status", "VARCHAR(30)"], ["shipped_date", "DATE"], ["delivered_date", "DATE"]],
    delivery: [["status", "VARCHAR(30)"], ["delivery_date", "DATE"], ["address", "VARCHAR(255)"]],
    loan: [["amount", "DECIMAL(15,2)"], ["interest_rate", "DECIMAL(5,2)"], ["issue_date", "DATE"], ["due_date", "DATE"], ["status", "VARCHAR(30)"]],
    prescription: [["dosage", "VARCHAR(50)"], ["instructions", "TEXT"], ["prescribed_date", "DATE"]],
    contract: [["start_date", "DATE"], ["end_date", "DATE"], ["amount", "DECIMAL(12,2)"], ["status", "VARCHAR(30)"]],
    proposal: [["cover_letter", "TEXT"], ["bid_amount", "DECIMAL(10,2)"], ["status", "VARCHAR(30)"], ["submitted_at", "TIMESTAMP"]],
    job: [["title", "VARCHAR(150)"], ["description", "TEXT"], ["budget", "DECIMAL(10,2)"], ["status", "VARCHAR(30)"]],
    milestone: [["title", "VARCHAR(150)"], ["amount", "DECIMAL(10,2)"], ["due_date", "DATE"], ["status", "VARCHAR(30)"]],
    enrollment: [["enrolled_at", "TIMESTAMP"], ["grade", "VARCHAR(10)"]],
    registration: [["registered_at", "TIMESTAMP"], ["status", "VARCHAR(30)"]],
    session: [["session_date", "TIMESTAMP"], ["duration_minutes", "INT"], ["status", "VARCHAR(30)"]],
    workout: [["name", "VARCHAR(100)"], ["duration_minutes", "INT"], ["workout_date", "DATE"]],
    exercise: [["name", "VARCHAR(100)"], ["muscle_group", "VARCHAR(50)"], ["sets", "INT"], ["reps", "INT"]],
    workout_log: [["logged_at", "TIMESTAMP"], ["duration_minutes", "INT"], ["calories_burned", "INT"]],
    log: [["action", "VARCHAR(100)"], ["details", "TEXT"], ["logged_at", "TIMESTAMP"]],
    event: [["title", "VARCHAR(150)"], ["description", "TEXT"], ["event_date", "TIMESTAMP"], ["capacity", "INT"]],
    venue: [["name", "VARCHAR(100)"], ["address", "VARCHAR(255)"], ["capacity", "INT"]],
    flight: [["flight_number", "VARCHAR(30)"], ["departure_time", "TIMESTAMP"], ["arrival_time", "TIMESTAMP"], ["price", "DECIMAL(10,2)"]],
    airline: [["name", "VARCHAR(100)"], ["code", "VARCHAR(20)"], ["country", "VARCHAR(50)"]],
    airport: [["name", "VARCHAR(100)"], ["code", "VARCHAR(20)"], ["city", "VARCHAR(50)"], ["country", "VARCHAR(50)"]],
    vehicle: [["make", "VARCHAR(50)"], ["model", "VARCHAR(50)"], ["year", "INT"], ["license_plate", "VARCHAR(30)"], ["daily_rate", "DECIMAL(10,2)"]],
    car: [["make", "VARCHAR(50)"], ["model", "VARCHAR(50)"], ["year", "INT"], ["license_plate", "VARCHAR(30)"], ["daily_rate", "DECIMAL(10,2)"]],
    room: [["room_number", "VARCHAR(20)"], ["type", "VARCHAR(50)"], ["price_per_night", "DECIMAL(8,2)"], ["status", "VARCHAR(20)"]],
    ward: [["name", "VARCHAR(100)"], ["floor", "INT"], ["capacity", "INT"]],
    property: [["title", "VARCHAR(150)"], ["address", "VARCHAR(255)"], ["price", "DECIMAL(12,2)"], ["property_type", "VARCHAR(50)"], ["status", "VARCHAR(30)"]],
    viewing: [["scheduled_at", "TIMESTAMP"], ["status", "VARCHAR(30)"], ["notes", "TEXT"]],
    warehouse: [["name", "VARCHAR(100)"], ["location", "VARCHAR(255)"], ["capacity", "INT"]],
    category: [["name", "VARCHAR(100)"], ["description", "TEXT"]],
    genre: [["name", "VARCHAR(50)"]],
    tag: [["name", "VARCHAR(50)"]],
    watchlist: [["added_at", "TIMESTAMP"]],
    cart: [["created_at", "TIMESTAMP"]],
    wishlist: [["created_at", "TIMESTAMP"]],
    route: [["origin", "VARCHAR(100)"], ["destination", "VARCHAR(100)"], ["distance_km", "FLOAT"]],
    checkpoint: [["location", "VARCHAR(150)"], ["arrived_at", "TIMESTAMP"], ["status", "VARCHAR(30)"]],
    branch: [["name", "VARCHAR(100)"], ["city", "VARCHAR(50)"], ["address", "VARCHAR(255)"]],
    classroom: [["room_number", "VARCHAR(20)"], ["building", "VARCHAR(80)"], ["capacity", "INT"]],
    schedule: [["day_of_week", "VARCHAR(20)"], ["start_time", "VARCHAR(20)"], ["end_time", "VARCHAR(20)"]],
    drone: [["model", "VARCHAR(80)"], ["serial_number", "VARCHAR(50)"], ["status", "VARCHAR(30)"], ["battery_level", "INT"]],
    pilot: [["name", "VARCHAR(100)"], ["license_number", "VARCHAR(30)"], ["email", "VARCHAR(100)"], ["phone", "VARCHAR(20)"]],
    sensor: [["type", "VARCHAR(50)"], ["unit", "VARCHAR(20)"], ["status", "VARCHAR(30)"]],
    gym: [["name", "VARCHAR(100)"], ["address", "VARCHAR(255)"], ["phone", "VARCHAR(20)"]]
  };

  // Multi-word entity noun phrases (checked before single-word splitting)
  const COMPOUND_ENTITIES = [
    "workout plan", "workout plans", "workout log", "workout logs",
    "menu item", "menu items", "order item", "order items", "cart item", "cart items",
    "credit card", "credit cards", "bank account", "bank accounts",
    "support ticket", "support tickets", "purchase order", "purchase orders",
    "user profile", "user profiles", "blog post", "blog posts",
    "flight ticket", "flight tickets", "hotel room", "hotel rooms",
    "job posting", "job postings", "medical record", "medical records",
    "blood test", "blood tests", "lab result", "lab results"
  ];

  // Semantic parent-child FK rules: [childSingular, [preferredParentSingulars...]]
  const FK_PARENTS = {
    order: ["customer", "user", "client", "member", "store"],
    order_item: ["order", "product", "menu_item", "item"],
    cart_item: ["cart", "product", "item"],
    cart: ["customer", "user"],
    wishlist: ["customer", "user", "product"],
    watchlist: ["user", "movie"],
    payment: ["order", "booking", "rental", "invoice", "subscription", "customer", "user"],
    invoice: ["order", "subscription", "customer", "client", "organization"],
    bill: ["patient", "customer", "booking", "order"],
    fine: ["member", "user", "loan"],
    account: ["customer", "user", "branch"],
    card: ["customer", "account", "user"],
    credit_card: ["customer", "user", "account"],
    transaction: ["account", "card", "user"],
    loan: ["member", "customer", "account", "book"],
    appointment: ["patient", "client", "customer", "doctor", "vet", "staff", "trainer"],
    visit: ["pet", "patient", "vet", "doctor", "owner"],
    pet: ["owner", "customer", "client"],
    prescription: ["patient", "doctor", "appointment", "medicine"],
    booking: ["guest", "passenger", "customer", "user", "room", "flight", "event"],
    reservation: ["guest", "customer", "user", "room", "table"],
    ticket: ["passenger", "flight", "customer", "user", "agent", "event"],
    rental: ["customer", "user", "vehicle", "car"],
    shipment: ["order", "driver", "vehicle", "warehouse", "route"],
    delivery: ["order", "driver", "vehicle", "customer"],
    checkpoint: ["shipment", "route", "delivery"],
    membership: ["member", "user", "trainer", "workout_plan", "plan"],
    subscription: ["user", "customer", "listener", "organization", "plan", "podcast"],
    session: ["member", "trainer", "user", "course"],
    workout: ["user", "member", "workout_plan"],
    workout_log: ["user", "member", "workout", "exercise"],
    exercise: ["workout"],
    post: ["user", "author", "creator"],
    article: ["author", "user", "category"],
    comment: ["post", "article", "task", "user"],
    reply: ["ticket", "comment", "post", "agent", "user"],
    review: ["product", "movie", "book", "course", "user", "customer"],
    enrollment: ["student", "user", "course"],
    registration: ["attendee", "user", "event"],
    event: ["organizer", "venue"],
    course: ["instructor", "teacher", "department"],
    employee: ["department", "company", "organization"],
    student: ["department"],
    classroom: ["teacher"],
    schedule: ["classroom", "teacher", "course"],
    drone: ["pilot"],
    flight: ["airline", "drone", "pilot"],
    sensor: ["drone"],
    project: ["team", "organization", "company", "client"],
    task: ["project", "user", "employee"],
    proposal: ["job", "freelancer"],
    job: ["client", "company", "organization"],
    contract: ["client", "freelancer", "job", "buyer", "agent", "property"],
    milestone: ["contract", "project"],
    viewing: ["property", "buyer", "client", "agent"],
    property: ["agent", "owner"],
    album: ["artist"],
    song: ["album", "artist"],
    playlist: ["user", "listener"],
    episode: ["podcast"],
    podcast: ["creator"],
    movie: ["genre"],
    book: ["author", "category"],
    product: ["category", "supplier", "vendor"],
    purchase_order: ["supplier", "vendor", "product", "warehouse"],
    user: ["organization", "company", "team", "department"],
    message: ["user"],
    notification: ["user"],
    log: ["user"]
  };

  /* ==========================================================
     §6  PROMPT PARSERS (UNCLEAR GUARD, EXPLICIT, DOMAIN, CUSTOM)
  ========================================================== */
  function splitRespectingParens(str, delimiterRe) {
    const out = [];
    let current = "";
    let depth = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === "(") depth++;
      else if (ch === ")" && depth > 0) depth--;
      if (depth === 0) {
        const rest = str.slice(i);
        const m = rest.match(delimiterRe);
        if (m && m.index === 0) {
          if (current.trim()) out.push(current.trim());
          current = "";
          i += m[0].length - 1;
          continue;
        }
      }
      current += ch;
    }
    if (current.trim()) out.push(current.trim());
    return out;
  }

  function cleanTableRawName(raw) {
    let cleaned = String(raw || "")
      .replace(/^(?:a|an|the|new|single|called|named|for|of|my|our)\s+/i, "")
      .replace(/\s+(?:table|entity)$/i, "")
      .trim();
    cleaned = cleaned.replace(/^(?:a|an|the|new|for|of)\s+/i, "").trim();
    const snake = toSnake(cleaned);
    if (!snake || NLP.ENTITY_STOPWORDS.has(snake)) return "";
    return pluralize(snake);
  }

  function parseFieldListToColumns(fieldsRaw) {
    const parts = splitRespectingParens(fieldsRaw, /^(?:,|;|\band\b(?=\s+[a-zA-Z_]))/i);
    const columns = [];
    const seenCols = new Set();
    let hasExplicitPk = false;

    parts.forEach(rawPart => {
      let item = rawPart.trim().replace(/^(?:a|an|the|my|its|their|also|and|with)\s+/i, "").trim();
      if (!item) return;

      let explicitPk = false;
      let explicitFkRef = null;

      // Check FK hint: "customer_id referencing customers" or "customer_id -> customers"
      const fkMatch = item.match(/^(.+?)\s*(?:referencing|references|->)\s*([a-zA-Z_][\w\s-]*?)(?:\s*\([^)]*\))?$/i);
      if (fkMatch) {
        item = fkMatch[1].trim();
        explicitFkRef = pluralize(toSnake(fkMatch[2]));
      }

      // Check PK hint: "id pk" or "code (pk)" or "id primary key"
      if (/\b(?:primary\s+key|pk)\b/i.test(item)) {
        explicitPk = true;
        item = item.replace(/\(\s*(?:primary\s+key|pk)\s*\)/gi, "").replace(/\b(?:primary\s+key|pk)\b/gi, "").trim();
      }
      if (/\(\s*fk\s*\)/i.test(item)) {
        item = item.replace(/\(\s*fk\s*\)/gi, "").trim();
      }

      // Check explicit SQL type at end of field: "price decimal(10,2)", "name varchar(50)", "age int"
      let explicitType = null;
      const typeTail = item.match(/^(.+?)\s+((?:var)?char\s*\(\s*\d+\s*\)|(?:decimal|numeric)\s*\(\s*\d+(?:\s*,\s*\d+)?\s*\)|double\s+precision|int|integer|bigint|smallint|text|date|timestamp|timestamptz|datetime|boolean|bool|float|double|real|json|jsonb|varchar|decimal|numeric|char)$/i);
      if (typeTail) {
        const candidateName = toSnake(typeTail[1]);
        const parsedType = normalizeExplicitType(typeTail[2]);
        if (candidateName && parsedType) {
          item = candidateName;
          explicitType = parsedType;
        }
      }

      const fname = toSnake(item);
      if (!fname || seenCols.has(fname)) return;
      seenCols.add(fname);

      const isIdPk = fname === "id" && !explicitFkRef;
      const isPk = explicitPk || isIdPk;
      if (isPk) hasExplicitPk = true;

      columns.push(col(
        fname,
        explicitType || inferType(fname),
        isPk,
        !!explicitFkRef,
        explicitFkRef
      ));
    });

    if (!hasExplicitPk && columns.length > 0 && !seenCols.has("id")) {
      columns.unshift(col("id", "INT", true));
    }
    return columns;
  }

  function mergeTables(targetTables, incomingTables) {
    const byName = new Map(targetTables.map(t => [t.name.toLowerCase(), t]));
    incomingTables.forEach(t => {
      if (!t.name) return;
      const existing = byName.get(t.name.toLowerCase());
      if (existing) {
        const existingCols = new Set(existing.columns.map(c => c.name.toLowerCase()));
        t.columns.forEach(c => {
          if (!existingCols.has(c.name.toLowerCase())) {
            if (c.pk && existing.columns.some(ec => ec.pk)) c.pk = false;
            existing.columns.push(c);
            existingCols.add(c.name.toLowerCase());
          }
        });
      } else {
        targetTables.push(t);
        byName.set(t.name.toLowerCase(), t);
      }
    });
    return targetTables;
  }

  function linkIdColumnsAcrossTables(tables) {
    const byName = new Map();
    const bySingular = new Map();
    tables.forEach(t => {
      const lower = t.name.toLowerCase();
      byName.set(lower, t);
      bySingular.set(singularize(lower), t);
    });

    tables.forEach(t => {
      t.columns.forEach(c => {
        if (c.fk && c.ref) {
          const target = byName.get(c.ref.toLowerCase()) || bySingular.get(singularize(c.ref));
          if (target) {
            c.ref = target.name;
            c.refId = target._tid;
            const pk = target.columns.find(tc => tc.pk);
            if (pk) {
              c.refCol = pk.name;
              c.type = pk.type;
            }
          } else {
            // Unresolved explicit ref -> don't leave broken reference silently if it doesn't exist
            c.fk = false;
            c.ref = null;
          }
          return;
        }
        if (!c.pk && /_id$/i.test(c.name)) {
          const base = c.name.replace(/_id$/i, "").toLowerCase();
          const target = bySingular.get(base) || byName.get(base) || byName.get(pluralize(base));
          if (target && target !== t) {
            const pk = target.columns.find(tc => tc.pk);
            c.fk = true;
            c.ref = target.name;
            c.refId = target._tid;
            if (pk) {
              c.refCol = pk.name;
              c.type = pk.type;
            }
          }
        }
      });
    });
  }

  function parseExplicit(text) {
    const tables = [];

    // Pattern 1: Parenthetical definitions like "users (id, name, email), posts (id, user_id, title)"
    // Avoid matching SQL types like DECIMAL(10,2) or VARCHAR(50)
    const parenRe = /(?:^|[\s,;])(?:table\s+(?:called\s+|named\s+)?)?([a-zA-Z_][a-zA-Z0-9_\s-]{0,40}?)\s*\(([^()]+)\)/gi;
    let pm;
    while ((pm = parenRe.exec(text)) !== null) {
      const rawName = pm[1].trim();
      const inside = pm[2].trim();
      if (/^(?:var)?char$|^decimal$|^numeric$|^pk$|^fk$/i.test(rawName)) continue;
      if (/^\d+(?:\s*,\s*\d+)?$/.test(inside)) continue;
      const cleanedRaw = rawName.replace(/^(?:create|build|make|design|tables?|with|and|for)\s+/gi, "").trim();
      const name = cleanTableRawName(cleanedRaw);
      if (!name) continue;
      const cols = parseFieldListToColumns(inside);
      if (cols.length > 0) {
        mergeTables(tables, [{ name, columns: cols }]);
      }
    }

    // Pattern 2: "table [called|named] [for] <name> with/having/containing/: <fields>"
    const re1 = /table\s+(?:(?:called|named|for)\s+)*([a-zA-Z_][a-zA-Z0-9_\s-]*?)\s+(?:with|having|containing|that\s+has|includes?|consists?\s+of|:)\s+([^.;\n]+?)(?=(?:\s+(?:and\s+)?table\b)|[.;\n]|$)/gi;
    let m;
    while ((m = re1.exec(text)) !== null) {
      const name = cleanTableRawName(m[1]);
      if (!name) continue;
      const cols = parseFieldListToColumns(m[2]);
      if (cols.length > 0) {
        mergeTables(tables, [{ name, columns: cols }]);
      }
    }

    // Pattern 3: "<name> table with/having/containing/: <fields>" (e.g. "create a student table with name, email")
    const re2 = /(?:^|[.;\n]|(?:create|build|make|define|add|and)\s+(?:a|an|the|new)?\s*)([a-zA-Z_][a-zA-Z0-9_-]*(?:\s+[a-zA-Z_][a-zA-Z0-9_-]*)?)\s+table\s+(?:with|having|containing|that\s+has|includes?|consists?\s+of|:)\s+([^.;\n]+?)(?=(?:\s+(?:and\s+)?table\b)|[.;\n]|$)/gi;
    let m2;
    while ((m2 = re2.exec(text)) !== null) {
      const rawCandidate = m2[1].replace(/^(?:a|an|the|new|create|build|make|define|add|for)\s+/i, "").trim();
      const name = cleanTableRawName(rawCandidate);
      if (!name) continue;
      const cols = parseFieldListToColumns(m2[2]);
      if (cols.length > 0) {
        mergeTables(tables, [{ name, columns: cols }]);
      }
    }

    if (tables.length > 0) {
      ensureTableIds(tables);
      linkIdColumnsAcrossTables(tables);
    }
    return tables;
  }

  function hasWordPhrase(lower, phrase) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    const re = new RegExp(`(?:^|[^a-z0-9_])${escaped}(?:$|[^a-z0-9_])`, "i");
    return re.test(lower);
  }

  function detectDomain(text) {
    const lower = String(text || "").toLowerCase();
    let best = null;
    let bestScore = 0;

    DOMAINS.forEach(d => {
      if (d.negative && d.negative.some(neg => hasWordPhrase(lower, neg))) {
        return;
      }
      let score = 0;
      d.triggers.forEach(t => {
        if (hasWordPhrase(lower, t)) {
          score += t.split(/\s+/).length * 2;
        }
      });
      // Boost score by matching domain table names in prompt (helps resolve ambiguities like "university library")
      if (score > 0) {
        d.tables.forEach(tbl => {
          const sing = singularize(tbl.name);
          if (hasWordPhrase(lower, tbl.name) || hasWordPhrase(lower, sing)) {
            score += 1;
          }
        });
      }
      if (score > bestScore) {
        bestScore = score;
        best = d;
      }
    });

    return bestScore > 0 ? best : null;
  }

  function isLikelyField(phrase) {
    const s = toSnake(phrase.replace(/^(?:a|an|the|my|its|their)\s+/i, ""));
    if (!s) return false;
    if (NLP.FIELD_SET.has(s)) return true;
    // Check if it looks like an attribute (e.g. phone_number, birth_date, unit_price, is_active)
    if (/_(id|date|at|number|num|price|amount|rate|count|qty|url|email|phone|status|type|code|name|title|desc|description|notes|year|flag)$/i.test(s)) return true;
    if (/^(is|has|can)_/i.test(s)) return true;
    // Check if last word is a known attribute word and not an entity blueprint
    const last = s.split("_").pop();
    if (ENTITY_BLUEPRINTS[singularize(s)]) return false;
    if (NLP.FIELD_SET.has(last) && !ENTITY_BLUEPRINTS[last]) return true;
    return false;
  }

  function buildEntityTable(entitySingular) {
    const name = pluralize(entitySingular);
    const cols = [col("id", "INT", true)];
    const blueprint = ENTITY_BLUEPRINTS[entitySingular];
    if (blueprint) {
      blueprint.forEach(([cname, ctype]) => {
        if (!cols.some(c => c.name === cname)) {
          cols.push(col(cname, ctype));
        }
      });
    } else {
      cols.push(col("name", "VARCHAR(100)"));
      cols.push(col("description", "TEXT"));
      cols.push(col("status", "VARCHAR(30)"));
      cols.push(col("created_at", "TIMESTAMP"));
    }
    return { name, columns: cols };
  }

  function wouldCreateCycle(tables, childTable, targetTable) {
    if (childTable === targetTable) return false; // self-reference is valid
    const adj = new Map();
    tables.forEach(t => {
      const deps = new Set();
      t.columns.forEach(c => {
        if (c.fk && c.ref && c.ref !== t.name) {
          deps.add(c.ref.toLowerCase());
        }
      });
      adj.set(t.name.toLowerCase(), deps);
    });
    // Adding edge child -> target creates a cycle iff child is reachable from target
    const visited = new Set();
    const stack = [targetTable.name.toLowerCase()];
    const goal = childTable.name.toLowerCase();
    while (stack.length) {
      const curr = stack.pop();
      if (curr === goal) return true;
      if (visited.has(curr)) continue;
      visited.add(curr);
      const next = adj.get(curr);
      if (next) next.forEach(n => stack.push(n));
    }
    return false;
  }

  function addForeignKey(tables, childTable, parentTable, customColName) {
    if (!childTable || !parentTable || childTable === parentTable) return false;
    if (wouldCreateCycle(tables, childTable, parentTable)) return false;

    const parentPk = parentTable.columns.find(c => c.pk);
    if (!parentPk) return false;

    const fkName = customColName || (singularize(parentTable.name) + "_id");
    // Avoid duplicating FK to same parent or duplicate column name
    if (childTable.columns.some(c => c.name === fkName || (c.fk && c.ref === parentTable.name))) {
      return false;
    }

    const fkCol = col(fkName, parentPk.type, false, true, parentTable.name, parentTable._tid, parentPk.name);
    // Insert right after id (and any existing FKs)
    let insertAt = 1;
    while (insertAt < childTable.columns.length && (childTable.columns[insertAt].pk || childTable.columns[insertAt].fk)) {
      insertAt++;
    }
    childTable.columns.splice(insertAt, 0, fkCol);
    return true;
  }

  function inferCustomRelationships(tables, text) {
    ensureTableIds(tables);
    const bySingular = new Map();
    tables.forEach(t => {
      bySingular.set(singularize(t.name), t);
    });

    // 1. Semantic parent-child rules
    tables.forEach(child => {
      const childSing = singularize(child.name);
      const preferredParents = FK_PARENTS[childSing];
      if (!preferredParents) return;
      preferredParents.forEach(pSing => {
        const parent = bySingular.get(pSing);
        if (parent && parent !== child) {
          addForeignKey(tables, child, parent);
        }
      });
    });

    // 2. Explicit relational cues in prompt: "<A> belong(s) to <B>", "<B> has/have/own/place/book/create/write/submit <A>"
    const lower = String(text || "").toLowerCase();
    const belongRe = /\b([a-z_]+)\s+(?:belongs?\s+to|references?|linked\s+to|assigned\s+to)\s+([a-z_]+)\b/gi;
    let bm;
    while ((bm = belongRe.exec(lower)) !== null) {
      const child = bySingular.get(singularize(bm[1]));
      const parent = bySingular.get(singularize(bm[2]));
      if (child && parent) addForeignKey(tables, child, parent);
    }

    const hasRe = /\b([a-z_]+)\s+(?:has\s+many|have\s+many|owns?|places?|books?|submits?|writes?|creates?|contains?)\s+([a-z_]+)\b/gi;
    let hm;
    while ((hm = hasRe.exec(lower)) !== null) {
      const parent = bySingular.get(singularize(hm[1]));
      const child = bySingular.get(singularize(hm[2]));
      if (child && parent) addForeignKey(tables, child, parent);
    }
  }

  function extractEntityCandidates(text, tokens) {
    const candidates = [];
    const seen = new Set();

    function pushEntity(rawPhrase) {
      let clean = toSnake(rawPhrase.replace(/^(?:a|an|the|my|our|their|new|multiple|various|several)\s+/i, ""));
      if (!clean) return;
      clean = clean.replace(/_(table|tables|entity|entities|list|records?|data|info)$/i, "");
      if (!clean || NLP.ENTITY_STOPWORDS.has(clean)) return;
      const sing = singularize(clean);
      if (!sing || sing.length < 2 || NLP.ENTITY_STOPWORDS.has(sing)) return;
      if (isLikelyField(clean) && !ENTITY_BLUEPRINTS[sing]) return;
      const plural = pluralize(sing);
      if (!seen.has(plural)) {
        seen.add(plural);
        candidates.push({ singular: sing, plural });
      }
    }

    // Check for explicit entity list clause: "... with/including/containing/for tracking A, B, and C"
    const listMatch = String(text || "").match(/(?:with|including|containing|featuring|consists?\s+of|having|for\s+(?:tracking|managing|storing|organizing|monitoring))\s+([^.;\n]+)/i);
    if (listMatch) {
      const listPart = listMatch[1];
      const items = splitRespectingParens(listPart, /^(?:,|;|\band\b)/i);
      const listCandidates = [];
      items.forEach(item => {
        const cleaned = item.trim().replace(/^(?:a|an|the|my|our|new|and)\s+/i, "").trim();
        if (!cleaned) return;
        // Stop trailing prepositional context like "for a warehouse"
        const trimmedCtx = cleaned.replace(/\s+(?:for|in|on|at)\s+(?:a|an|the|my|our)\s+.+$/i, "").trim();
        const words = trimmedCtx.toLowerCase().split(/\s+/).filter(w => !NLP.ENTITY_STOPWORDS.has(w) && !NLP.ACTION_WORDS.has(w) && !NLP.RELATION_WORDS.has(w));
        if (words.length >= 1 && words.length <= 3) {
          listCandidates.push(words.join("_"));
        }
      });

      listCandidates.forEach(c => pushEntity(c));
      if (candidates.length >= 2) {
        return candidates;
      }
    }

    // General extraction when there is no multi-entity "with ..." clause
    let working = String(text || "").toLowerCase();
    // Strip preamble modifier immediately preceding "system/database/app/platform/portal" if it's followed by "where ..."
    working = working.replace(/^(?:create|build|make|generate|design|set\s+up)\s+(?:a|an|the)?\s*[a-z0-9_\s-]{1,40}?\b(?:database|db|schema|system|application|app|website|platform|portal)\b\s+(?=where\b|that\b)/i, "");

    COMPOUND_ENTITIES.forEach(phrase => {
      if (hasWordPhrase(working, phrase)) {
        pushEntity(phrase);
        const re = new RegExp(phrase.replace(/\s+/g, "\\s+"), "gi");
        working = working.replace(re, " ");
      }
    });

    const remainingTokens = NLP.tokenize(working);
    remainingTokens.forEach(t => {
      if (t.type === "entity") {
        pushEntity(t.word);
      }
    });

    tokens.forEach(t => {
      if (t.type === "entity") {
        const sing = singularize(toSnake(t.word));
        const alreadyCoveredByCompound = candidates.some(c => c.singular.includes("_") && c.singular.split("_").includes(sing));
        if (!alreadyCoveredByCompound) {
          pushEntity(t.word);
        }
      }
    });

    return candidates;
  }

  function looksLikeGibberish(word) {
    if (!word || word.length < 2) return true;
    const lower = word.toLowerCase();
    if (/^(asdf|qwer|zxcv|hjkl|uiop|foo|bar|baz|qux|blah|test|abcd|wxyz)/i.test(lower)) return true;
    if (/(.)\1\1/.test(lower)) return true; // aaa, xxx
    if (!/[aeiouy]/i.test(lower) && !/^(hr|id|db|ui|ux|ai|ml|qa|it|ip|crm|erp|lms|cms|pos|sms|gps)$/i.test(lower)) return true;
    return false;
  }

  function isUnclearPrompt(text, tokens) {
    const trimmed = String(text || "").trim();
    if (!trimmed || !/[a-zA-Z]{2,}/.test(trimmed)) {
      return { unclear: true, reason: "Your prompt doesn't contain enough descriptive text to build a schema." };
    }

    const lower = trimmed.toLowerCase();
    // Questions like "what is sql?" or "how does this work?" without schema entities
    if (/^(what|who|why|how|when|where|can you explain|tell me about)\b/i.test(lower) && !/\b(database|schema|tables?|create|build|design)\b/i.test(lower)) {
      return { unclear: true, reason: "Please describe the tables or system you want to model rather than asking a general question." };
    }

    const entityTokens = tokens.filter(t => t.type === "entity");
    const fieldTokens = tokens.filter(t => t.type === "field");
    const domainTokens = tokens.filter(t => t.type === "domain");

    if (entityTokens.length === 0 && domainTokens.length === 0) {
      if (fieldTokens.length > 0) {
        return { unclear: true, reason: "You listed column names, but no table or entity name was detected. Try: \"table users with name, email, phone\"." };
      }
      return { unclear: true, reason: "No database entities or domain keywords were detected in your prompt." };
    }

    // If there are only entity tokens and NO schema/domain context, check for nonsense/gibberish
    const hasSchemaCue = /\b(database|db|schema|table|tables|system|app|application|website|platform|portal|store|shop|tracker|manager|management|with|having|containing|create|build|design|generate|make)\b/i.test(lower);
    if (!hasSchemaCue && domainTokens.length === 0 && fieldTokens.length === 0) {
      const meaningful = entityTokens.filter(t => {
        const sing = singularize(toSnake(t.word));
        return !looksLikeGibberish(t.word) && (ENTITY_BLUEPRINTS[sing] || t.word.length >= 3);
      });
      if (meaningful.length === 0) {
        return { unclear: true, reason: "Could not recognize clear database entities from your input." };
      }
      // Single bare unfamiliar word like "world" or "something" without schema cue
      if (entityTokens.length === 1 && !ENTITY_BLUEPRINTS[singularize(toSnake(entityTokens[0].word))]) {
        return { unclear: true, reason: `Your prompt "${trimmed}" is too ambiguous to generate reliable tables. Try specifying the system or columns.` };
      }
    }

    // Check if ALL entity tokens look like keyboard-mash gibberish
    if (domainTokens.length === 0 && entityTokens.length > 0 && entityTokens.every(t => looksLikeGibberish(t.word) && !ENTITY_BLUEPRINTS[singularize(toSnake(t.word))])) {
      return { unclear: true, reason: "The words in your prompt don't look like valid table or entity names." };
    }

    return { unclear: false };
  }

  function parseCustomPrompt(text, tokens) {
    // Check single-entity + explicit fields without the word "table":
    // e.g. "create a customer with name, email, phone, address"
    const withMatch = text.match(/^(.+?)\s+(?:with|having|containing|including)\s+([^.;\n]+)$/i);
    if (withMatch) {
      const beforeTokens = NLP.tokenize(withMatch[1]).filter(t => t.type === "entity" || t.type === "domain");
      const afterItems = splitRespectingParens(withMatch[2], /^(?:,|;|\band\b(?=\s+[a-zA-Z_]))/i);
      const fieldItems = afterItems.filter(it => isLikelyField(it));
      const entityItems = afterItems.filter(it => {
        const s = singularize(toSnake(it));
        return s && !isLikelyField(it) && (ENTITY_BLUEPRINTS[s] || isAlreadyPluralSegment(toSnake(it)));
      });

      if (beforeTokens.length === 1 && fieldItems.length >= 1 && entityItems.length === 0) {
        const tableName = pluralize(toSnake(beforeTokens[0].word));
        const columns = parseFieldListToColumns(withMatch[2]);
        const tables = [{ name: tableName, columns }];
        ensureTableIds(tables);
        return tables;
      }
    }

    const candidates = extractEntityCandidates(text, tokens);
    if (candidates.length === 0) return [];

    // Expand bare single-concept system prompts like "Build a gym management system"
    const SYSTEM_EXPANSIONS = {
      gym: ["trainer", "member", "workout_plan", "membership"],
      fitness: ["user", "workout", "exercise", "workout_log"],
      veterinary: ["owner", "pet", "vet", "visit"],
      vet: ["owner", "pet", "vet", "visit"],
      ticketing: ["customer", "agent", "ticket", "reply"],
      helpdesk: ["customer", "agent", "ticket", "reply"],
      real_estate: ["agent", "property", "buyer", "viewing", "contract"],
      airline: ["airline", "airport", "flight", "passenger", "ticket"],
      podcast: ["creator", "podcast", "episode", "listener", "subscription"],
      music: ["artist", "album", "song", "playlist", "listener"],
      project: ["team", "user", "project", "task", "comment"]
    };
    const hasExplicitWith = /\b(?:with|including|containing|featuring|having)\b/i.test(text);
    if (!hasExplicitWith && candidates.length <= 2) {
      const lower = String(text || "").toLowerCase();
      for (const [hint, expanded] of Object.entries(SYSTEM_EXPANSIONS)) {
        if (hasWordPhrase(lower, hint.replace(/_/g, " ")) || candidates.some(c => c.singular === hint)) {
          const tables = expanded.map(s => buildEntityTable(s));
          inferCustomRelationships(tables, text);
          return tables;
        }
      }
    }

    const tables = candidates.slice(0, 12).map(c => buildEntityTable(c.singular));
    inferCustomRelationships(tables, text);
    return tables;
  }

  function generate(text) {
    const cleanText = String(text || "").trim();
    const tokens = NLP.tokenize(cleanText);

    // Priority 1: explicit table/column syntax
    const explicit = parseExplicit(cleanText);
    if (explicit.length > 0) {
      return { tables: ensureTableIds(explicit), tokens, source: "explicit" };
    }

    // Priority 2: domain knowledge base (+ extra entities explicitly requested)
    const domain = detectDomain(cleanText);
    if (domain) {
      const tables = cloneTables(domain.tables);
      // Check if user requested additional entities not present in the domain template
      const withMatch = cleanText.match(/(?:with|including|containing)\s+([^.;\n]+)/i);
      if (withMatch) {
        const existingNames = new Set(tables.map(t => t.name.toLowerCase()));
        const existingSingulars = new Set(tables.map(t => singularize(t.name.toLowerCase())));
        const candidates = extractEntityCandidates(withMatch[1], NLP.tokenize(withMatch[1]));
        candidates.forEach(c => {
          if (!existingNames.has(c.plural) && !existingSingulars.has(c.singular)) {
            // Skip known synonym overlaps for domain templates
            if (domain.key === "ecommerce" && c.singular === "item") return;
            if (domain.key === "restaurant" && (c.singular === "menu" || c.singular === "food" || c.singular === "item")) return;
            tables.push(buildEntityTable(c.singular));
            existingNames.add(c.plural);
            existingSingulars.add(c.singular);
          }
        });
        if (tables.length > domain.tables.length) {
          inferCustomRelationships(tables, cleanText);
        }
      }
      return { tables: ensureTableIds(tables), tokens, source: "domain:" + domain.key };
    }

    // Priority 3: Check for unclear / ambiguous prompts before fallback
    const clarity = isUnclearPrompt(cleanText, tokens);
    if (clarity.unclear) {
      return {
        tables: [],
        tokens,
        source: "unclear",
        error: clarity.reason,
        suggestions: [
          "table student with name, roll number, class, email, date of birth",
          "Create a library management system with members, books and loans",
          "Create a gym system with trainers, members, workout plans and memberships"
        ]
      };
    }

    // Priority 4: Rich custom / multi-entity NLP builder
    const customTables = parseCustomPrompt(cleanText, tokens);
    if (customTables.length === 0) {
      return {
        tables: [],
        tokens,
        source: "unclear",
        error: "Could not identify clear table names or entities in your prompt.",
        suggestions: [
          "table product with title, price decimal(10,2), stock int",
          "Build a hospital database with doctors, patients and appointments"
        ]
      };
    }

    return { tables: ensureTableIds(customTables), tokens, source: "nlp-custom" };
  }

  /* ==========================================================
     §7  SCHEMA MUTATIONS (FK INTEGRITY ON RENAME / DELETE)
  ========================================================== */
  function renameTable(schema, tableIndex, newRawName) {
    const tables = schema && schema.tables;
    if (!tables || !tables[tableIndex]) return;
    ensureTableIds(tables);
    const table = tables[tableIndex];
    const oldName = table.name;
    const trimmed = String(newRawName || "").trim();
    table.name = trimmed;

    tables.forEach(other => {
      (other.columns || []).forEach(c => {
        if (c.fk && ((table._tid && c.refId === table._tid) || (!c.refId && oldName && c.ref === oldName))) {
          c.refId = table._tid;
          c.ref = trimmed;
        }
      });
    });
  }

  function deleteTable(schema, tableIndex) {
    const tables = schema && schema.tables;
    if (!tables || !tables[tableIndex]) return { deletedTable: null, clearedRefsCount: 0 };
    ensureTableIds(tables);
    const deletedTable = tables.splice(tableIndex, 1)[0];
    let clearedRefsCount = 0;

    tables.forEach(other => {
      (other.columns || []).forEach(c => {
        if (c.fk && ((deletedTable._tid && c.refId === deletedTable._tid) || (deletedTable.name && c.ref === deletedTable.name))) {
          c.fk = false;
          c.ref = null;
          c.refId = null;
          c.refCol = null;
          clearedRefsCount++;
        }
      });
    });

    return { deletedTable, clearedRefsCount };
  }

  function findTargetTable(tables, fkCol) {
    if (!fkCol || !fkCol.fk) return null;
    if (fkCol.refId) {
      const byId = tables.find(t => t._tid === fkCol.refId);
      if (byId) return byId;
    }
    if (fkCol.ref) {
      const lower = String(fkCol.ref).trim().toLowerCase();
      return tables.find(t => (t.name || "").trim().toLowerCase() === lower) || null;
    }
    return null;
  }

  function syncFkRefsForPrimaryKeyChange(schema, table) {
    const pk = (table.columns || []).find(c => c.pk);
    schema.tables.forEach(other => {
      (other.columns || []).forEach(c => {
        if (c.fk && ((table._tid && c.refId === table._tid) || (table.name && c.ref === table.name))) {
          c.refCol = pk ? pk.name : null;
        }
      });
    });
  }

  /* ==========================================================
     §8  SCHEMA VALIDATOR
  ========================================================== */
  function validateSchema(schema) {
    const errors = [];
    const invalidTables = new Set();
    const invalidFields = new Set(); // key: `${ti}:${ci}:${field}` or `${ti}:tableName`

    function addErr(message, ti, ci, field) {
      errors.push({ message, tableIndex: ti, colIndex: ci, field });
      if (ti !== undefined && ti !== null) invalidTables.add(ti);
      if (ti !== undefined && field) {
        invalidFields.add(ci !== undefined && ci !== null ? `${ti}:${ci}:${field}` : `${ti}:${field}`);
      }
    }

    if (!schema || !Array.isArray(schema.tables) || schema.tables.length === 0) {
      addErr("No tables found. Generate a schema or add at least one table.", null, null, null);
      return { valid: false, errors, invalidTables, invalidFields };
    }

    const tables = schema.tables;
    const seenTables = new Map();

    tables.forEach((t, ti) => {
      const tName = String(t.name || "").trim();
      const label = tName || `Table #${ti + 1}`;

      // 1. Empty table name
      if (!tName) {
        addErr(`Table #${ti + 1} has an empty name. Enter a valid table name.`, ti, null, "tableName");
      } else {
        // 2. Duplicate table names
        const tKey = tName.toLowerCase();
        if (seenTables.has(tKey)) {
          addErr(`Duplicate table name "${tName}". Each table must have a unique name.`, ti, null, "tableName");
          invalidTables.add(seenTables.get(tKey));
          invalidFields.add(`${seenTables.get(tKey)}:tableName`);
        } else {
          seenTables.set(tKey, ti);
        }
      }

      const cols = Array.isArray(t.columns) ? t.columns : [];
      if (cols.length === 0) {
        addErr(`Table "${label}" must have at least one column.`, ti, null, "columns");
        return;
      }

      const seenCols = new Map();
      const pkCols = [];

      cols.forEach((c, ci) => {
        const cName = String(c.name || "").trim();
        const colLabel = cName || `column #${ci + 1}`;

        // 3. Empty column name
        if (!cName) {
          addErr(`Table "${label}" has an empty column name on row ${ci + 1}.`, ti, ci, "colName");
        } else {
          // 4. Duplicate column names
          const cKey = cName.toLowerCase();
          if (seenCols.has(cKey)) {
            addErr(`Table "${label}" has duplicate column name "${cName}".`, ti, ci, "colName");
            invalidFields.add(`${ti}:${seenCols.get(cKey)}:colName`);
          } else {
            seenCols.set(cKey, ci);
          }
        }

        // 5. Invalid data type
        if (!isValidDataType(c.type)) {
          addErr(`Column "${label}.${colLabel}" has an invalid data type "${c.type || ""}".`, ti, ci, "colType");
        }

        // 7a. Conflicting PK + FK on same column
        if (c.pk && c.fk) {
          addErr(`Column "${label}.${colLabel}" cannot be both a Primary Key (PK) and a Foreign Key (FK).`, ti, ci, "colKey");
        }

        if (c.pk) {
          pkCols.push({ col: c, ci, name: colLabel });
        }
      });

      // 7b. Missing or conflicting primary keys
      if (pkCols.length === 0) {
        addErr(`Table "${label}" is missing a primary key. Mark one column as PK.`, ti, null, "tablePk");
      } else if (pkCols.length > 1) {
        const pkNames = pkCols.map(p => p.name).join(", ");
        addErr(`Table "${label}" has conflicting primary keys (${pkNames}). Keep only one PK column.`, ti, pkCols[1].ci, "colKey");
        pkCols.forEach(p => invalidFields.add(`${ti}:${p.ci}:colKey`));
      }
    });

    // 6. Foreign-key reference validation (second pass)
    tables.forEach((t, ti) => {
      const tName = String(t.name || "").trim() || `Table #${ti + 1}`;
      (t.columns || []).forEach((c, ci) => {
        if (!c.fk) return;
        const cName = String(c.name || "").trim() || `column #${ci + 1}`;
        const refName = String(c.ref || "").trim();

        if (!refName) {
          addErr(`Foreign key "${tName}.${cName}" must reference a target table.`, ti, ci, "fkRef");
          return;
        }

        const target = findTargetTable(tables, c);
        if (!target) {
          addErr(`Foreign key "${tName}.${cName}" references missing table "${refName}".`, ti, ci, "fkRef");
          return;
        }

        const targetPks = (target.columns || []).filter(tc => tc.pk);
        if (targetPks.length === 0) {
          addErr(`Foreign key "${tName}.${cName}" references "${target.name}", which has no primary key.`, ti, ci, "fkRef");
          return;
        }

        const targetPk = (c.refCol && targetPks.find(tc => tc.name === c.refCol)) || targetPks[0];
        const targetPkName = String(targetPk.name || "").trim();

        if (!targetPkName) {
          addErr(`Foreign key "${tName}.${cName}" references "${target.name}" whose primary key column name is empty.`, ti, ci, "fkRef");
          return;
        }

        if (target === t && cName.toLowerCase() === targetPkName.toLowerCase()) {
          addErr(`Foreign key "${tName}.${cName}" cannot reference itself.`, ti, ci, "fkRef");
          return;
        }

        if (isValidDataType(c.type) && isValidDataType(targetPk.type) && !areTypesCompatibleForFK(c.type, targetPk.type)) {
          addErr(`Foreign key "${tName}.${cName}" (${c.type}) must match "${target.name}.${targetPkName}" type (${targetPk.type}).`, ti, ci, "colType");
        }
      });
    });

    return {
      valid: errors.length === 0,
      errors,
      invalidTables,
      invalidFields
    };
  }

  /* ==========================================================
     §9  EXPORTERS (Standard SQL, MySQL, PostgreSQL, JSON, CSV, XML)
  ========================================================== */
  function quoteIdent(name, dialect) {
    const s = String(name || "");
    if (dialect === "mysql") {
      return "`" + s.replace(/`/g, "``") + "`";
    }
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function isIntegerType(type) {
    return /^(INT|INTEGER|BIGINT|SMALLINT)$/i.test(String(type || "").trim());
  }

  function mapSqlType(type, dialect, isAutoIncPk, isKeyInMySql) {
    const raw = String(type || "VARCHAR(100)").trim();
    const upper = raw.toUpperCase().replace(/\s+/g, " ");

    if (dialect === "mysql") {
      if (isKeyInMySql && upper === "TEXT") return "VARCHAR(255)";
      if (upper === "INTEGER" || upper === "INT") return "INT";
      if (upper === "TIMESTAMP" || upper === "TIMESTAMPTZ") return "DATETIME";
      if (upper === "BOOLEAN" || upper === "BOOL") return "TINYINT(1)";
      if (upper === "DOUBLE PRECISION" || upper === "REAL") return "DOUBLE";
      if (upper === "JSONB") return "JSON";
      if (upper.startsWith("NUMERIC")) return upper.replace(/^NUMERIC/, "DECIMAL");
      return upper;
    }

    if (dialect === "postgres") {
      if (upper === "INT" || upper === "INTEGER") return "INTEGER";
      if (upper === "TIMESTAMP" || upper === "DATETIME") return "TIMESTAMPTZ";
      if (upper === "BOOL" || upper === "BOOLEAN") return "BOOLEAN";
      if (upper === "FLOAT" || upper === "DOUBLE") return "DOUBLE PRECISION";
      if (upper === "JSON") return "JSONB";
      if (upper === "BLOB") return "BYTEA";
      if (upper.startsWith("DECIMAL")) return upper.replace(/^DECIMAL/, "NUMERIC");
      return upper;
    }

    // Standard SQL (ANSI / SQLite-compatible)
    if (isAutoIncPk && isIntegerType(upper)) return "INTEGER";
    if (upper === "INT" || upper === "INTEGER") return "INTEGER";
    if (upper === "DATETIME" || upper === "TIMESTAMPTZ") return "TIMESTAMP";
    if (upper === "BOOL") return "BOOLEAN";
    if (upper === "DOUBLE" || upper === "DOUBLE PRECISION") return "FLOAT";
    if (upper === "JSON" || upper === "JSONB") return "TEXT";
    if (upper.startsWith("NUMERIC")) return upper.replace(/^NUMERIC/, "DECIMAL");
    return upper;
  }

  function makeConstraintName(prefix, tableName, colName, used) {
    const clean = s => String(s || "").toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "") || "id";
    let base = `${prefix}_${clean(tableName)}_${clean(colName)}`.slice(0, 56);
    let candidate = base;
    let i = 2;
    while (used.has(candidate)) {
      const suffix = "_" + i++;
      candidate = base.slice(0, 60 - suffix.length) + suffix;
    }
    used.add(candidate);
    return candidate;
  }

  function topoSortTables(tables) {
    const cloned = cloneTables(tables);
    const byName = new Map(cloned.map(t => [t.name.toLowerCase(), t]));
    const placed = new Set();
    const ordered = [];
    const deferredCycleFKs = []; // { tableName, colName, refTableName, refColName }

    // Kahn-like greedy pass to preserve user order whenever dependencies are satisfied
    const remaining = cloned.slice();
    while (remaining.length > 0) {
      let progress = false;
      for (let i = 0; i < remaining.length; i++) {
        const t = remaining[i];
        const deps = (t.columns || [])
          .filter(c => c.fk && c.ref)
          .map(c => findTargetTable(cloned, c))
          .filter(target => target && target !== t);
        const allReady = deps.every(d => placed.has(d._tid));
        if (allReady) {
          ordered.push(t);
          placed.add(t._tid);
          remaining.splice(i, 1);
          progress = true;
          break;
        }
      }
      if (!progress) {
        // Mutual FK cycle: place next remaining table and defer unresolved forward FKs
        const t = remaining.shift();
        (t.columns || []).forEach(c => {
          if (c.fk && c.ref) {
            const target = findTargetTable(cloned, c) || byName.get(c.ref.toLowerCase());
            if (target && target !== t && !placed.has(target._tid)) {
              const targetPk = (target.columns || []).find(tc => tc.pk);
              deferredCycleFKs.push({
                tableName: t.name,
                colName: c.name,
                refTableName: target.name,
                refColName: (c.refCol && target.columns.some(tc => tc.name === c.refCol)) ? c.refCol : (targetPk ? targetPk.name : "id")
              });
              c._deferred = true;
            }
          }
        });
        ordered.push(t);
        placed.add(t._tid);
      }
    }

    return { ordered, deferredCycleFKs };
  }

  function toSQL(tables, dialect = "standard") {
    const d = dialect === "mysql" ? "mysql" : dialect === "postgres" ? "postgres" : "standard";
    const label = d === "mysql" ? "MySQL" : d === "postgres" ? "PostgreSQL" : "Standard SQL";
    let s = `-- AI Schema Generator\n-- Dialect: ${label}\n\n`;

    const { ordered, deferredCycleFKs } = topoSortTables(tables);
    const usedConstraints = new Set();

    ordered.forEach(t => {
      const pks = (t.columns || []).filter(c => c.pk);
      const isSingleIntPk = pks.length === 1 && isIntegerType(pks[0].type) && !pks[0].fk;

      s += `CREATE TABLE ${quoteIdent(t.name, d)} (\n`;
      const lines = (t.columns || []).map(c => {
        const isMySqlKey = d === "mysql" && (c.pk || c.fk);
        const sqlType = mapSqlType(c.type, d, c.pk && isSingleIntPk, isMySqlKey);
        let line = `  ${quoteIdent(c.name, d)} ${sqlType}`;

        if (c.pk && isSingleIntPk) {
          if (d === "mysql") {
            line += " NOT NULL AUTO_INCREMENT";
          } else if (d === "postgres") {
            line += " GENERATED BY DEFAULT AS IDENTITY NOT NULL";
          } else {
            line += " PRIMARY KEY AUTOINCREMENT";
          }
        } else if (c.pk) {
          line += " NOT NULL";
        }
        return line;
      });

      // Primary key table constraint (always for mysql & postgres; for standard when composite or non-int PK)
      if (pks.length > 0 && (d !== "standard" || !isSingleIntPk)) {
        const pkColsSql = pks.map(p => quoteIdent(p.name, d)).join(", ");
        lines.push(`  PRIMARY KEY (${pkColsSql})`);
      }

      // Foreign key constraints
      (t.columns || []).forEach(c => {
        if (!c.fk || !c.ref || c._deferred) return;
        const target = findTargetTable(ordered, c);
        if (!target) return;
        const targetPk = (c.refCol && target.columns.find(tc => tc.name === c.refCol)) || target.columns.find(tc => tc.pk);
        if (!targetPk) return;
        const fkConstraint = makeConstraintName("fk", t.name, c.name, usedConstraints);
        lines.push(
          `  CONSTRAINT ${quoteIdent(fkConstraint, d)} FOREIGN KEY (${quoteIdent(c.name, d)}) ` +
          `REFERENCES ${quoteIdent(target.name, d)} (${quoteIdent(targetPk.name, d)})`
        );
      });

      s += lines.join(",\n");
      if (d === "mysql") {
        s += "\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;\n\n";
      } else {
        s += "\n);\n\n";
      }
    });

    if (deferredCycleFKs.length > 0 && (d === "mysql" || d === "postgres")) {
      deferredCycleFKs.forEach(fk => {
        const fkConstraint = makeConstraintName("fk", fk.tableName, fk.colName, usedConstraints);
        s += `ALTER TABLE ${quoteIdent(fk.tableName, d)}\n` +
             `  ADD CONSTRAINT ${quoteIdent(fkConstraint, d)} FOREIGN KEY (${quoteIdent(fk.colName, d)}) ` +
             `REFERENCES ${quoteIdent(fk.refTableName, d)} (${quoteIdent(fk.refColName, d)});\n\n`;
      });
    }

    return s;
  }

  function resolveFkTargetCol(tables, c) {
    const target = findTargetTable(tables, c);
    if (!target) return c.refCol || "id";
    const pk = (c.refCol && target.columns.find(tc => tc.name === c.refCol)) || target.columns.find(tc => tc.pk);
    return pk ? pk.name : (c.refCol || "id");
  }

  function toJSON(tables) {
    return JSON.stringify({
      generator: "AI Schema Generator (offline)",
      generated: new Date().toISOString(),
      tables: (tables || []).map(t => ({
        name: t.name,
        columns: (t.columns || []).map(c => ({
          name: c.name,
          type: c.type,
          primaryKey: !!c.pk,
          foreignKey: c.fk ? {
            references: c.ref || null,
            column: resolveFkTargetCol(tables, c)
          } : null
        }))
      }))
    }, null, 2);
  }

  function escapeCSVCell(val) {
    const str = String(val === undefined || val === null ? "" : val);
    return `"${str.replace(/"/g, '""')}"`;
  }

  function toCSV(tables) {
    let s = "table_name,column_name,data_type,primary_key,foreign_key,references,references_column\n";
    (tables || []).forEach(t => {
      (t.columns || []).forEach(c => {
        const refTable = c.fk ? (c.ref || "") : "";
        const refCol = c.fk ? resolveFkTargetCol(tables, c) : "";
        s += [
          t.name,
          c.name,
          c.type,
          c.pk ? "YES" : "NO",
          c.fk ? "YES" : "NO",
          refTable,
          refCol
        ].map(escapeCSVCell).join(",") + "\n";
      });
    });
    return s;
  }

  function escapeXML(val) {
    return String(val === undefined || val === null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function toXML(tables) {
    let s = '<?xml version="1.0" encoding="UTF-8"?>\n<schema generator="AI Schema Generator">\n';
    (tables || []).forEach(t => {
      s += `  <table name="${escapeXML(t.name)}">\n`;
      (t.columns || []).forEach(c => {
        s += `    <column name="${escapeXML(c.name)}" type="${escapeXML(c.type)}"`;
        if (c.pk) s += ' primaryKey="true"';
        if (c.fk) {
          s += ` foreignKey="true" references="${escapeXML(c.ref || "")}" referencesColumn="${escapeXML(resolveFkTargetCol(tables, c))}"`;
        }
        s += "/>\n";
      });
      s += "  </table>\n";
    });
    s += "</schema>\n";
    return s;
  }

  /* ==========================================================
     §10  BROWSER UI, UNDO / PERSISTENCE & VALIDATION FEEDBACK
  ========================================================== */
  function initUI() {
    const promptEl = document.getElementById("prompt-input");
    const charNow = document.getElementById("char-now");
    const genBtn = document.getElementById("generate-btn");
    const clearBtn = document.getElementById("clear-btn");
    const promptFeedback = document.getElementById("prompt-feedback");
    const nlpStrip = document.getElementById("nlp-strip");
    const nlpTokens = document.getElementById("nlp-tokens");
    const emptyState = document.getElementById("empty-state");
    const emptyActions = document.getElementById("empty-actions");
    const restoreBtn = document.getElementById("restore-btn");
    const schemaArea = document.getElementById("schema-area");
    const schemaMeta = document.getElementById("schema-meta");
    const validationPanel = document.getElementById("validation-panel");
    const tablesGrid = document.getElementById("tables-grid");
    const relStrip = document.getElementById("rel-strip");
    const relText = document.getElementById("rel-text");
    const relPills = document.getElementById("rel-pills");
    const undoBtn = document.getElementById("undo-btn");
    const addTableBtn = document.getElementById("add-table-btn");
    const previewBox = document.getElementById("preview-box");
    const previewTitle = document.getElementById("preview-title");
    const previewCode = document.getElementById("preview-code");
    const previewToggleBtn = document.getElementById("preview-toggle-btn");
    const copyBtn = document.getElementById("copy-btn");
    const downloadBtn = document.getElementById("download-btn");
    const themeToggle = document.getElementById("theme-toggle");
    const toastContainer = document.getElementById("toast-container");

    const STORAGE_KEY = "ai_schema_generator_state_v2";
    const THEME_KEY = "ai_schema_generator_theme_v1";

    let currentSchema = { tables: [] };
    let currentTokens = [];
    let hasUnsavedEdits = false;
    let validationTriggered = false;
    let previewCollapsed = false;
    const undoStack = [];

    function saveToStorage() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          prompt: promptEl.value,
          schema: currentSchema,
          tokens: currentTokens,
          hasUnsavedEdits
        }));
      } catch (_) { /* ignore storage quota/privacy mode errors */ }
    }

    function restoreFromStorage() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.prompt === "string") {
          promptEl.value = parsed.prompt;
          charNow.textContent = String(parsed.prompt.length);
        }
        if (parsed && parsed.schema && Array.isArray(parsed.schema.tables) && parsed.schema.tables.length > 0) {
          currentSchema = { tables: ensureTableIds(cloneTables(parsed.schema.tables)) };
          currentTokens = Array.isArray(parsed.tokens) ? parsed.tokens : [];
          hasUnsavedEdits = !!parsed.hasUnsavedEdits;
          if (currentTokens.length) {
            NLP.renderTokens(currentTokens, nlpTokens);
            nlpStrip.hidden = false;
          }
        }
      } catch (_) { /* ignore corrupt storage */ }
    }

    function pushUndoSnapshot(markEdited = true) {
      undoStack.push({
        schema: { tables: cloneTables(currentSchema.tables) },
        tokens: currentTokens.slice(),
        prompt: promptEl.value,
        hasUnsavedEdits
      });
      if (undoStack.length > 30) undoStack.shift();
      if (markEdited) hasUnsavedEdits = true;
      updateUndoUI();
    }

    function performUndo() {
      if (!undoStack.length) return;
      const snap = undoStack.pop();
      currentSchema = { tables: ensureTableIds(cloneTables(snap.schema.tables)) };
      currentTokens = snap.tokens || [];
      hasUnsavedEdits = !!snap.hasUnsavedEdits;
      if (typeof snap.prompt === "string") {
        promptEl.value = snap.prompt;
        charNow.textContent = String(snap.prompt.length);
      }
      if (currentTokens.length) {
        NLP.renderTokens(currentTokens, nlpTokens);
        nlpStrip.hidden = false;
      } else {
        nlpStrip.hidden = true;
      }
      hidePromptFeedback();
      renderSchema();
      saveToStorage();
      updateUndoUI();
      showToast("Restored previous state.", "success");
    }

    function updateUndoUI() {
      const canUndo = undoStack.length > 0;
      if (undoBtn) undoBtn.disabled = !canUndo;
      if (emptyActions) emptyActions.hidden = !canUndo;
    }

    function showToast(message, variant = "info", actionLabel = null, onAction = null) {
      if (!toastContainer) return;
      const toast = document.createElement("div");
      toast.className = `toast toast-${variant}`;

      const msgSpan = document.createElement("span");
      msgSpan.className = "toast-msg";
      msgSpan.textContent = message;
      toast.appendChild(msgSpan);

      if (actionLabel && typeof onAction === "function") {
        const actBtn = document.createElement("button");
        actBtn.type = "button";
        actBtn.className = "toast-action";
        actBtn.textContent = actionLabel;
        actBtn.addEventListener("click", () => {
          onAction();
          if (toast.parentNode) toast.parentNode.removeChild(toast);
        });
        toast.appendChild(actBtn);
      }

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "toast-close";
      closeBtn.setAttribute("aria-label", "Dismiss");
      closeBtn.textContent = "×";
      closeBtn.addEventListener("click", () => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      });
      toast.appendChild(closeBtn);

      toastContainer.appendChild(toast);
      while (toastContainer.children.length > 3) {
        toastContainer.removeChild(toastContainer.firstElementChild);
      }
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, actionLabel ? 7000 : 4500);
    }

    function showPromptFeedback(title, detail, suggestions) {
      if (!promptFeedback) return;
      promptFeedback.innerHTML = "";
      const strong = document.createElement("strong");
      strong.textContent = title;
      promptFeedback.appendChild(strong);

      const p = document.createElement("span");
      p.textContent = detail;
      promptFeedback.appendChild(p);

      if (suggestions && suggestions.length) {
        const ul = document.createElement("ul");
        suggestions.forEach(s => {
          const li = document.createElement("li");
          li.textContent = s;
          ul.appendChild(li);
        });
        promptFeedback.appendChild(ul);
      }
      promptFeedback.hidden = false;
    }

    function hidePromptFeedback() {
      if (promptFeedback) {
        promptFeedback.hidden = true;
        promptFeedback.innerHTML = "";
      }
    }

    function applyTheme(dark) {
      document.body.classList.toggle("dark", dark);
      document.body.classList.toggle("light", !dark);
      document.getElementById("theme-icon-moon").style.display = dark ? "none" : "";
      document.getElementById("theme-icon-sun").style.display = dark ? "" : "none";
      try { localStorage.setItem(THEME_KEY, dark ? "dark" : "light"); } catch (_) {}
    }

    // Load saved theme
    try {
      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === "dark") applyTheme(true);
    } catch (_) {}

    themeToggle.addEventListener("click", () => {
      applyTheme(!document.body.classList.contains("dark"));
    });

    // Warn before leaving tab with manual edits
    window.addEventListener("beforeunload", e => {
      if (hasUnsavedEdits && currentSchema.tables.length > 0) {
        e.preventDefault();
        e.returnValue = "";
      }
    });

    function syncActiveChip() {
      const val = promptEl.value.trim();
      document.querySelectorAll(".ex-chip").forEach(c => {
        c.classList.toggle("active", c.dataset.val === val);
      });
    }

    // Char counter
    promptEl.addEventListener("input", () => {
      charNow.textContent = String(promptEl.value.length);
      hidePromptFeedback();
      syncActiveChip();
    });

    // Example chips
    document.querySelectorAll(".ex-chip").forEach(c => {
      c.addEventListener("click", () => {
        promptEl.value = c.dataset.val;
        charNow.textContent = String(promptEl.value.length);
        hidePromptFeedback();
        syncActiveChip();
        promptEl.focus();
      });
    });

    // Format card selection (mouse + keyboard)
    function getSelectedFormat() {
      const checked = document.querySelector('input[name="fmt"]:checked');
      return checked ? checked.value : "json";
    }

    function buildExportPayload(fmt) {
      const stamp = new Date().toISOString().slice(0, 10);
      const t = currentSchema.tables;
      const base = `schema-${stamp}`;
      if (fmt === "sql") return { filename: `${base}.sql`, label: "Standard SQL", content: toSQL(t, "standard"), mime: "text/plain" };
      if (fmt === "csv") return { filename: `${base}.csv`, label: "CSV", content: toCSV(t), mime: "text/csv" };
      if (fmt === "xml") return { filename: `${base}.xml`, label: "XML", content: toXML(t), mime: "application/xml" };
      if (fmt === "mysql") return { filename: `${base}-mysql.sql`, label: "MySQL", content: toSQL(t, "mysql"), mime: "text/plain" };
      if (fmt === "postgres") return { filename: `${base}-pg.sql`, label: "PostgreSQL", content: toSQL(t, "postgres"), mime: "text/plain" };
      return { filename: `${base}.json`, label: "JSON", content: toJSON(t), mime: "application/json" };
    }

    function updatePreview() {
      if (!previewBox || !previewCode || !previewTitle) return;
      if (!currentSchema.tables || !currentSchema.tables.length) {
        previewBox.hidden = true;
        return;
      }
      const fmt = getSelectedFormat();
      const payload = buildExportPayload(fmt);
      previewTitle.textContent = `${payload.label} Preview (${payload.filename})`;
      previewCode.textContent = payload.content;
      previewCode.hidden = previewCollapsed;
      if (previewToggleBtn) {
        previewToggleBtn.textContent = previewCollapsed ? "Show preview" : "Hide preview";
      }
      previewBox.hidden = false;
    }

    if (previewToggleBtn) {
      previewToggleBtn.addEventListener("click", () => {
        previewCollapsed = !previewCollapsed;
        updatePreview();
      });
    }

    function selectFormatCard(card) {
      document.querySelectorAll(".format-card").forEach(c => c.classList.remove("active"));
      card.classList.add("active");
      const radio = card.querySelector("input[type=radio]");
      if (radio) radio.checked = true;
      updatePreview();
    }

    document.querySelectorAll(".format-card").forEach(card => {
      card.addEventListener("click", () => selectFormatCard(card));
      card.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectFormatCard(card);
        }
      });
    });

    // Global Ctrl+Z undo shortcut when not editing text directly
    document.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA") {
          if (undoStack.length > 0) {
            e.preventDefault();
            performUndo();
          }
        }
      }
    });

    // Generate
    genBtn.addEventListener("click", doGenerate);
    promptEl.addEventListener("keydown", e => {
      if (e.ctrlKey && e.key === "Enter") doGenerate();
    });

    function doGenerate() {
      const text = promptEl.value.trim();
      if (!text) {
        promptEl.classList.add("shake");
        setTimeout(() => promptEl.classList.remove("shake"), 350);
        showPromptFeedback("Empty prompt", "Enter a database description or click a Quick Example above.");
        promptEl.focus();
        return;
      }

      const result = generate(text);
      if (result.source === "unclear" || !result.tables.length) {
        showPromptFeedback(
          "Prompt unclear — no tables generated",
          result.error || "Try naming the tables, entities, or columns you want to create.",
          result.suggestions
        );
        if (result.tokens && result.tokens.length) {
          NLP.renderTokens(result.tokens, nlpTokens);
          nlpStrip.hidden = false;
        } else {
          nlpStrip.hidden = true;
        }
        showToast("Prompt unclear — existing schema kept intact.", "warning");
        return;
      }

      hidePromptFeedback();
      if (currentSchema.tables.length > 0) {
        pushUndoSnapshot(false);
      }

      currentSchema = { tables: ensureTableIds(result.tables) };
      currentTokens = result.tokens || [];
      hasUnsavedEdits = false;
      validationTriggered = false;

      if (currentTokens.length) {
        NLP.renderTokens(currentTokens, nlpTokens);
        nlpStrip.hidden = false;
      } else {
        nlpStrip.hidden = true;
      }

      renderSchema();
      saveToStorage();
      updateUndoUI();

      if (undoStack.length > 0) {
        showToast(`Generated ${currentSchema.tables.length} table${currentSchema.tables.length !== 1 ? "s" : ""}.`, "success", "Undo", performUndo);
      } else {
        showToast(`Generated ${currentSchema.tables.length} table${currentSchema.tables.length !== 1 ? "s" : ""}.`, "success");
      }
    }

    // Clear
    clearBtn.addEventListener("click", () => {
      const hadTables = currentSchema.tables.length > 0;
      if (hadTables) {
        pushUndoSnapshot(false);
      }
      promptEl.value = "";
      charNow.textContent = "0";
      currentSchema = { tables: [] };
      currentTokens = [];
      hasUnsavedEdits = false;
      validationTriggered = false;
      nlpStrip.hidden = true;
      hidePromptFeedback();
      renderSchema();
      saveToStorage();
      updateUndoUI();
      if (hadTables) {
        showToast("Workspace cleared.", "info", "Undo", performUndo);
      }
    });

    if (undoBtn) undoBtn.addEventListener("click", performUndo);
    if (restoreBtn) restoreBtn.addEventListener("click", performUndo);

    // Add table with unique name
    addTableBtn.addEventListener("click", () => {
      pushUndoSnapshot(true);
      const existingNames = new Set(currentSchema.tables.map(t => (t.name || "").toLowerCase()));
      let base = "new_table";
      let idx = 2;
      while (existingNames.has(base)) {
        base = `new_table_${idx++}`;
      }
      const newTbl = { _tid: nextTid(), name: base, columns: [col("id", "INT", true)] };
      currentSchema.tables.push(newTbl);
      renderSchema();
      saveToStorage();
      const last = tablesGrid.lastElementChild;
      if (last) {
        last.scrollIntoView({ behavior: "smooth", block: "nearest" });
        const input = last.querySelector(".tbl-name");
        if (input) input.focus();
      }
    });

    // Download with pre-export validation
    function downloadFile(name, content, mime) {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 500);
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        if (!currentSchema.tables || !currentSchema.tables.length) {
          showToast("Generate or add at least one table before copying.", "warning");
          return;
        }
        validationTriggered = true;
        const validation = validateSchema(currentSchema);
        applyValidationUI(validation);
        if (!validation.valid) {
          showToast(`Fix ${validation.errors.length} validation error${validation.errors.length !== 1 ? "s" : ""} before copying.`, "error");
          if (validationPanel && !validationPanel.hidden) {
            validationPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }
          return;
        }
        const payload = buildExportPayload(getSelectedFormat());
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(payload.content);
          } else {
            const ta = document.createElement("textarea");
            ta.value = payload.content;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
          }
          showToast(`Copied ${payload.label} output to clipboard.`, "success");
        } catch (_) {
          showToast("Could not copy automatically — select text from the preview box.", "warning");
        }
      });
    }

    downloadBtn.addEventListener("click", () => {
      if (!currentSchema.tables || !currentSchema.tables.length) {
        showToast("Generate or add at least one table before downloading.", "warning");
        return;
      }

      validationTriggered = true;
      const validation = validateSchema(currentSchema);
      applyValidationUI(validation);

      if (!validation.valid) {
        showToast(`Fix ${validation.errors.length} validation error${validation.errors.length !== 1 ? "s" : ""} before downloading.`, "error");
        if (validationPanel && !validationPanel.hidden) {
          validationPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
        return;
      }

      const payload = buildExportPayload(getSelectedFormat());
      downloadFile(payload.filename, payload.content, payload.mime);
      showToast(`Downloaded ${payload.filename} (${payload.label})`, "success");
      hasUnsavedEdits = false;
      saveToStorage();
    });

    function applyValidationUI(validation) {
      if (!validationPanel) return;

      // Clear previous highlights
      tablesGrid.querySelectorAll(".is-invalid").forEach(el => el.classList.remove("is-invalid"));

      if (validation.valid) {
        validationPanel.hidden = true;
        validationPanel.innerHTML = "";
        return;
      }

      // Show banner if download triggered OR live errors exist while editing
      validationPanel.innerHTML = "";
      const title = document.createElement("div");
      title.className = "validation-title";
      title.textContent = `Schema validation (${validation.errors.length} issue${validation.errors.length !== 1 ? "s" : ""} to fix before download):`;
      validationPanel.appendChild(title);

      const ul = document.createElement("ul");
      ul.className = "validation-list";
      validation.errors.forEach(err => {
        const li = document.createElement("li");
        li.textContent = err.message;
        ul.appendChild(li);
      });
      validationPanel.appendChild(ul);
      validationPanel.hidden = false;

      // Highlight offending table cards and controls
      const cards = tablesGrid.querySelectorAll(".tbl-card");
      cards.forEach((card, ti) => {
        if (validation.invalidTables.has(ti)) {
          card.classList.add("is-invalid");
        }
        if (validation.invalidFields.has(`${ti}:tableName`)) {
          const tIn = card.querySelector(".tbl-name");
          if (tIn) tIn.classList.add("is-invalid");
        }
        const rows = card.querySelectorAll("tbody tr");
        rows.forEach((row, ci) => {
          if (validation.invalidFields.has(`${ti}:${ci}:colName`)) {
            const cIn = row.querySelector(".col-name-in");
            if (cIn) cIn.classList.add("is-invalid");
          }
          if (validation.invalidFields.has(`${ti}:${ci}:colType`)) {
            const sel = row.querySelector(".col-type-sel");
            if (sel) sel.classList.add("is-invalid");
          }
          if (validation.invalidFields.has(`${ti}:${ci}:colKey`)) {
            const kc = row.querySelector(".key-cell");
            if (kc) kc.classList.add("is-invalid");
          }
          if (validation.invalidFields.has(`${ti}:${ci}:fkRef`)) {
            const fkSel = row.querySelector(".fk-ref-sel");
            if (fkSel) fkSel.classList.add("is-invalid");
            else {
              const kc = row.querySelector(".key-cell");
              if (kc) kc.classList.add("is-invalid");
            }
          }
        });
      });
    }

    function refreshValidationIfNeeded() {
      const validation = validateSchema(currentSchema);
      if (validationTriggered || !validation.valid) {
        // Show live errors immediately when user introduces an issue or after Download attempt
        if (!validation.valid) {
          validationTriggered = true;
        }
        applyValidationUI(validation);
      } else {
        applyValidationUI(validation);
      }
    }

    function updateMetaAndFKUI() {
      const tCount = currentSchema.tables.length;
      const cCount = currentSchema.tables.reduce((s, t) => s + t.columns.length, 0);
      schemaMeta.textContent = `${tCount} table${tCount !== 1 ? "s" : ""} · ${cCount} column${cCount !== 1 ? "s" : ""}`;

      // Keep FK dropdown option labels synced when another table is renamed live
      const optionsByTid = new Map();
      currentSchema.tables.forEach(t => {
        optionsByTid.set(t._tid, t.name || "(unnamed)");
      });
      tablesGrid.querySelectorAll(".fk-ref-sel").forEach(sel => {
        Array.from(sel.options).forEach(opt => {
          if (opt.value && optionsByTid.has(opt.value)) {
            opt.textContent = "→ " + optionsByTid.get(opt.value);
          }
        });
      });

      const fkRelations = [];
      currentSchema.tables.forEach(t => {
        (t.columns || []).forEach(c => {
          if (c.fk) {
            const targetName = c.ref || "(unlinked)";
            const targetCol = c.ref ? resolveFkTargetCol(currentSchema.tables, c) : "?";
            fkRelations.push(`${t.name || "?"}.${c.name || "?"} → ${targetName}.${targetCol}`);
          }
        });
      });

      if (fkRelations.length > 0) {
        relText.textContent = `${fkRelations.length} foreign key relationship${fkRelations.length !== 1 ? "s" : ""} active`;
        if (relPills) {
          relPills.innerHTML = "";
          fkRelations.forEach(rel => {
            const pill = document.createElement("span");
            pill.className = "rel-pill";
            pill.textContent = rel;
            relPills.appendChild(pill);
          });
        }
        relStrip.hidden = false;
      } else {
        relStrip.hidden = true;
      }
      updatePreview();
    }

    function renderSchema() {
      tablesGrid.innerHTML = "";
      updateUndoUI();
      syncActiveChip();

      if (!currentSchema.tables || !currentSchema.tables.length) {
        emptyState.hidden = false;
        schemaArea.hidden = true;
        if (validationPanel) validationPanel.hidden = true;
        updatePreview();
        return;
      }

      emptyState.hidden = true;
      schemaArea.hidden = false;
      ensureTableIds(currentSchema.tables);

      currentSchema.tables.forEach((table, ti) => {
        tablesGrid.appendChild(buildTableCard(table, ti));
      });

      updateMetaAndFKUI();
      refreshValidationIfNeeded();
    }

    function suggestFkTarget(table, column) {
      const colLower = String(column.name || "").toLowerCase();
      const base = colLower.replace(/_id$/i, "");
      const others = currentSchema.tables.filter(t => t !== table);
      const exact = others.find(t => {
        const tl = (t.name || "").toLowerCase();
        return tl === base || singularize(tl) === base || pluralize(base) === tl;
      });
      if (exact) return exact;
      return others.find(t => t.columns.some(tc => tc.pk)) || others[0] || null;
    }

    function buildTableCard(table, ti) {
      const card = document.createElement("div");
      card.className = "tbl-card";

      // Header
      const head = document.createElement("div");
      head.className = "tbl-head";
      head.innerHTML = `<span class="tbl-head-icon">
        <svg viewBox="0 0 24 24" fill="none" width="16" height="16"><rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M3 9h18M9 4v16" stroke="currentColor" stroke-width="1.6"/></svg>
      </span>`;

      const nameIn = document.createElement("input");
      nameIn.className = "tbl-name";
      nameIn.value = table.name;
      nameIn.setAttribute("aria-label", "Table name");
      let nameEditPushed = false;
      nameIn.addEventListener("focus", () => { nameEditPushed = false; });
      nameIn.addEventListener("input", () => {
        if (!nameEditPushed) {
          pushUndoSnapshot(true);
          nameEditPushed = true;
        }
        renameTable(currentSchema, ti, nameIn.value);
        updateMetaAndFKUI();
        refreshValidationIfNeeded();
        saveToStorage();
      });
      head.appendChild(nameIn);

      const countSpan = document.createElement("span");
      countSpan.className = "tbl-cols-count";
      countSpan.textContent = `${table.columns.length} col${table.columns.length !== 1 ? "s" : ""}`;
      head.appendChild(countSpan);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "tbl-del";
      delBtn.title = "Delete table";
      delBtn.setAttribute("aria-label", `Delete table ${table.name}`);
      delBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" width="15" height="15"><path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2m2 0v14a1 1 0 01-1 1H7a1 1 0 01-1-1V6h12z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      delBtn.addEventListener("click", () => {
        pushUndoSnapshot(true);
        const { deletedTable, clearedRefsCount } = deleteTable(currentSchema, ti);
        renderSchema();
        saveToStorage();
        const msg = clearedRefsCount > 0
          ? `Deleted "${deletedTable.name}" and cleared ${clearedRefsCount} foreign key reference${clearedRefsCount !== 1 ? "s" : ""}.`
          : `Deleted table "${deletedTable.name}".`;
        showToast(msg, "info", "Undo", performUndo);
      });
      head.appendChild(delBtn);
      card.appendChild(head);

      // Columns table inside responsive wrapper
      const tblWrap = document.createElement("div");
      tblWrap.className = "cols-table-wrap";
      const tbl = document.createElement("table");
      tbl.className = "cols-table";
      tbl.innerHTML = "<thead><tr><th>Column</th><th>Type</th><th>Key / Reference</th><th></th></tr></thead>";
      const tbody = document.createElement("tbody");

      table.columns.forEach((c, ci) => {
        const tr = document.createElement("tr");
        if (c.fk) tr.className = "row-fk";

        // Column name
        const nameTd = document.createElement("td");
        const nameI = document.createElement("input");
        nameI.className = "col-name-in";
        nameI.value = c.name;
        nameI.setAttribute("aria-label", "Column name");
        let colEditPushed = false;
        nameI.addEventListener("focus", () => { colEditPushed = false; });
        nameI.addEventListener("input", () => {
          if (!colEditPushed) {
            pushUndoSnapshot(true);
            colEditPushed = true;
          }
          c.name = nameI.value.trim();
          if (c.pk) syncFkRefsForPrimaryKeyChange(currentSchema, table);
          updateMetaAndFKUI();
          refreshValidationIfNeeded();
          saveToStorage();
        });
        nameTd.appendChild(nameI);
        tr.appendChild(nameTd);

        // Column type
        const typeTd = document.createElement("td");
        const sel = document.createElement("select");
        sel.className = "col-type-sel";
        sel.setAttribute("aria-label", "Data type");
        const opts = TYPE_OPTIONS.includes(c.type) ? TYPE_OPTIONS : [c.type, ...TYPE_OPTIONS];
        opts.forEach(o => {
          const op = document.createElement("option");
          op.value = o;
          op.textContent = o;
          if (o === c.type) op.selected = true;
          sel.appendChild(op);
        });
        sel.addEventListener("change", () => {
          pushUndoSnapshot(true);
          c.type = sel.value;
          if (c.pk) {
            // Sync any FKs referencing this PK if they previously matched
            currentSchema.tables.forEach(other => {
              other.columns.forEach(oc => {
                if (oc.fk && oc.refId === table._tid) oc.type = c.type;
              });
            });
          }
          renderSchema();
          saveToStorage();
        });
        typeTd.appendChild(sel);
        tr.appendChild(typeTd);

        // Key controls (PK, FK, + FK target table dropdown)
        const keyTd = document.createElement("td");
        const keyCell = document.createElement("div");
        keyCell.className = "key-cell";

        const pkBtn = document.createElement("button");
        pkBtn.type = "button";
        pkBtn.className = "key-btn pk" + (c.pk ? " on" : "");
        pkBtn.textContent = "PK";
        pkBtn.title = "Toggle Primary Key";
        pkBtn.addEventListener("click", () => {
          pushUndoSnapshot(true);
          c.pk = !c.pk;
          if (c.pk) {
            c.fk = false;
            c.ref = null;
            c.refId = null;
            c.refCol = null;
          }
          syncFkRefsForPrimaryKeyChange(currentSchema, table);
          renderSchema();
          saveToStorage();
        });

        const fkBtn = document.createElement("button");
        fkBtn.type = "button";
        fkBtn.className = "key-btn fk" + (c.fk ? " on" : "");
        fkBtn.textContent = "FK";
        fkBtn.title = "Toggle Foreign Key";
        fkBtn.addEventListener("click", () => {
          pushUndoSnapshot(true);
          c.fk = !c.fk;
          if (c.fk) {
            c.pk = false;
            syncFkRefsForPrimaryKeyChange(currentSchema, table);
            if (!c.ref) {
              const suggested = suggestFkTarget(table, c);
              if (suggested) {
                c.ref = suggested.name;
                c.refId = suggested._tid;
                const targetPk = suggested.columns.find(tc => tc.pk);
                if (targetPk) {
                  c.refCol = targetPk.name;
                  c.type = targetPk.type;
                }
              }
            }
          } else {
            c.ref = null;
            c.refId = null;
            c.refCol = null;
          }
          renderSchema();
          saveToStorage();
        });

        keyCell.appendChild(pkBtn);
        keyCell.appendChild(fkBtn);

        if (c.fk) {
          const fkSel = document.createElement("select");
          fkSel.className = "fk-ref-sel";
          fkSel.title = "Referenced table";
          fkSel.setAttribute("aria-label", "Foreign key target table");

          const placeholderOpt = document.createElement("option");
          placeholderOpt.value = "";
          placeholderOpt.textContent = "Select table…";
          fkSel.appendChild(placeholderOpt);

          currentSchema.tables.forEach(targetTbl => {
            const opt = document.createElement("option");
            opt.value = targetTbl._tid;
            opt.textContent = "→ " + (targetTbl.name || "(unnamed)");
            if (c.refId === targetTbl._tid || (!c.refId && c.ref === targetTbl.name)) {
              opt.selected = true;
            }
            fkSel.appendChild(opt);
          });

          fkSel.addEventListener("change", () => {
            pushUndoSnapshot(true);
            const targetTbl = currentSchema.tables.find(x => x._tid === fkSel.value) || null;
            if (targetTbl) {
              c.refId = targetTbl._tid;
              c.ref = targetTbl.name;
              const targetPk = targetTbl.columns.find(tc => tc.pk);
              if (targetPk) {
                c.refCol = targetPk.name;
                c.type = targetPk.type;
              }
            } else {
              c.refId = null;
              c.ref = null;
              c.refCol = null;
            }
            renderSchema();
            saveToStorage();
          });
          keyCell.appendChild(fkSel);
        }

        keyTd.appendChild(keyCell);
        tr.appendChild(keyTd);

        // Delete column
        const delTd = document.createElement("td");
        const colDel = document.createElement("button");
        colDel.type = "button";
        colDel.className = "col-del";
        colDel.title = "Delete column";
        colDel.setAttribute("aria-label", `Delete column ${c.name}`);
        colDel.innerHTML = `<svg viewBox="0 0 24 24" fill="none" width="13" height="13"><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
        colDel.addEventListener("click", () => {
          pushUndoSnapshot(true);
          const removed = table.columns.splice(ci, 1)[0];
          if (removed && removed.pk) {
            syncFkRefsForPrimaryKeyChange(currentSchema, table);
          }
          renderSchema();
          saveToStorage();
          showToast(`Removed column "${removed.name}" from "${table.name}".`, "info", "Undo", performUndo);
        });
        delTd.appendChild(colDel);
        tr.appendChild(delTd);

        tbody.appendChild(tr);
      });

      tbl.appendChild(tbody);
      tblWrap.appendChild(tbl);
      card.appendChild(tblWrap);

      // Add column with unique name
      const addWrap = document.createElement("div");
      addWrap.className = "add-col-wrap";
      const addColBtn = document.createElement("button");
      addColBtn.type = "button";
      addColBtn.className = "add-col-btn";
      addColBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" width="12" height="12"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg> Add column`;
      addColBtn.addEventListener("click", () => {
        pushUndoSnapshot(true);
        const existingCols = new Set(table.columns.map(x => (x.name || "").toLowerCase()));
        let colBase = "new_column";
        let idx = 2;
        while (existingCols.has(colBase)) {
          colBase = `new_column_${idx++}`;
        }
        table.columns.push(col(colBase, "VARCHAR(100)"));
        renderSchema();
        saveToStorage();
        const cardEl = tablesGrid.children[ti];
        if (cardEl) {
          const inputs = cardEl.querySelectorAll(".col-name-in");
          const lastIn = inputs[inputs.length - 1];
          if (lastIn) lastIn.focus();
        }
      });
      addWrap.appendChild(addColBtn);
      card.appendChild(addWrap);

      return card;
    }

    restoreFromStorage();
    renderSchema();
  }

  if (typeof document !== "undefined") {
    initUI();
  }

  const API = {
    NLP,
    DOMAINS,
    ENTITY_BLUEPRINTS,
    TYPE_OPTIONS,
    toSnake,
    pluralize,
    singularize,
    inferType,
    normalizeExplicitType,
    isValidDataType,
    col,
    cloneTables,
    ensureTableIds,
    parseExplicit,
    detectDomain,
    generate,
    renameTable,
    deleteTable,
    findTargetTable,
    validateSchema,
    toSQL,
    toJSON,
    toCSV,
    toXML
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = API;
  } else if (root) {
    root.AISchemaGenerator = API;
  }
})(typeof window !== "undefined" ? window : globalThis);
