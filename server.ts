import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

// --- 预设部门数据（Vercel 环境下的救命稻草） ---
const PRESET_DEPTS = [
  "管理委员会", "办公室", "人力资源部", "财务管理部", "运营管理中心", 
  "品牌市场部", "党工会办公室", "保密办公室", "生态合作部", "战略发展部", 
  "数字发改事业部", "数据服务事业部", "公共安全事业部", "数字交通事业部", 
  "系统服务事业部", "数字民生业务部", "数字企业事业部", "智慧建筑业务部", 
  "技术中心(研究院)", "江苏分公司"
];

// --- 数据库初始化（增加 Vercel 兼容逻辑） ---
let db: any;
let isVirtualDB = false;

try {
  console.log("--- 尝试连接数据库 ---");
  const isVercel = process.env.VERCEL === "1" || !!process.env.VERCEL;
  
  if (isVercel) {
    console.log("ℹ️ 检测到 Vercel 环境，使用临时目录 /tmp");
    db = new Database("/tmp/showroom.db");
  } else {
    const dataDir = path.join(process.cwd(), "data");
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);
    db = new Database(path.join(dataDir, "showroom.db"));
  }
  console.log("✅ 数据库物理连接成功");
} catch (err) {
  console.error("⚠️ 物理数据库连接失败（可能是 Vercel 不支持 better-sqlite3），切换至虚拟内存模式:", err);
  isVirtualDB = true;
  // 模拟一个简单的数据库对象，防止程序崩溃
  db = {
    prepare: () => ({
      all: () => [],
      get: () => ({ count: 0, value: "0" }),
      run: () => ({})
    }),
    exec: () => ({}),
    transaction: (cb: any) => (data: any) => cb(data)
  };
}

// Initialize Database
console.log("--- 数据库初始化开始 ---");
try {
  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE
    );

    CREATE TABLE IF NOT EXISTS guides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      department TEXT
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      applicant_name TEXT,
      applicant_dept TEXT,
      cost_dept TEXT,
      visitor_unit TEXT,
      visit_date TEXT,
      visit_time TEXT,
      visitor_count INTEGER,
      accompanying_person TEXT,
      guide_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(guide_id) REFERENCES guides(id)
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);
  console.log("✅ 数据库表结构检查/创建成功");
} catch (err) {
  console.error("❌ 数据库初始化失败:", err);
}

// Migration: Add visitor_unit if it doesn't exist
try {
  db.prepare("SELECT visitor_unit FROM bookings LIMIT 1").get();
} catch (e) {
  console.log("ℹ️ 正在执行数据库迁移：添加 visitor_unit 字段...");
  try {
    db.exec("ALTER TABLE bookings ADD COLUMN visitor_unit TEXT");
    console.log("✅ 迁移成功");
  } catch (err) {
    console.error("❌ 迁移失败:", err);
  }
}

// Seed initial data
const seedData = () => {
  try {
    const deptCount = db.prepare("SELECT count(*) as count FROM departments").get().count;
    console.log(`📊 当前部门数量: ${deptCount}`);
    
    if (deptCount === 0) {
      console.log("🌱 检测到部门表为空，正在导入预设数据...");
      const depts = [
        "管理委员会", "办公室", "人力资源部", "财务管理部", "运营管理中心", 
        "品牌市场部", "党工会办公室", "保密办公室", "生态合作部", "战略发展部", 
        "数字发改事业部", "数据服务事业部", "公共安全事业部", "数字交通事业部", 
        "系统服务事业部", "数字民生业务部", "数字企业事业部", "智慧建筑业务部", 
        "技术中心(研究院)", "江苏分公司"
      ];
      const insertDept = db.prepare("INSERT INTO departments (name) VALUES (?)");
      const insertMany = db.transaction((data) => {
        for (const d of data) insertDept.run(d);
      });
      insertMany(depts);
      console.log("✅ 部门数据导入成功");
    }

    const guideCount = db.prepare("SELECT count(*) as count FROM guides").get().count;
    if (guideCount === 0) {
      console.log("🌱 正在导入预设讲解员数据...");
      const guides = [
        { name: "讲解员A", dept: "办公室" },
        { name: "讲解员B", dept: "办公室" },
        { name: "讲解员C", dept: "品牌市场部" },
        { name: "讲解员D", dept: "运营管理中心" },
        { name: "讲解员E", dept: "办公室" }
      ];
      const insertGuide = db.prepare("INSERT INTO guides (name, department) VALUES (?, ?)");
      const insertManyGuides = db.transaction((data) => {
        for (const g of data) insertGuide.run(g.name, g.dept);
      });
      insertManyGuides(guides);
      console.log("✅ 讲解员数据导入成功");
    }
  } catch (err) {
    console.error("❌ 数据预设失败:", err);
  }
};

seedData();

const lastGuideIdx = db.prepare("SELECT value FROM settings WHERE key = 'last_guide_idx'").get();
if (!lastGuideIdx) {
  db.prepare("INSERT INTO settings (key, value) VALUES ('last_guide_idx', '0')").run();
}

async function startServer() {
  const app = express();
  app.use(express.json());
  // 优先使用平台分配的端口，如果没有则使用 3000
  const PORT = process.env.PORT || 3000;

  // --- Auth ---
  const ADMIN_USER = "admin";
  const ADMIN_PASS = "thinvent0618";

  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    console.log(`尝试登录: 用户名=${username}`);
    if (username === ADMIN_USER && password === ADMIN_PASS) {
      console.log("✅ 登录成功");
      res.json({ success: true, token: "auth-token-showroom-2026" });
    } else {
      console.log("❌ 登录失败: 凭据不匹配");
      res.status(401).json({ error: "账号或密码错误" });
    }
  });

  // Middleware to check auth for admin routes
  const checkAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const token = req.headers["authorization"];
    if (token === "auth-token-showroom-2026") {
      next();
    } else {
      res.status(401).json({ error: "未授权访问" });
    }
  };

  // --- API Routes ---

  // Get Departments (Public for booking)
  app.get("/api/departments", (req, res) => {
    try {
      console.log("📡 收到获取部门请求...");
      let depts = [];
      
      if (!isVirtualDB) {
        depts = db.prepare("SELECT * FROM departments").all();
      }

      // 核心修复：如果数据库里没数据或处于虚拟模式，直接返回硬编码的预设数据
      if (depts.length === 0) {
        console.log("🌱 数据库为空或不可用，返回硬编码预设部门");
        depts = PRESET_DEPTS.map((name, index) => ({ id: index + 1, name }));
      }
      
      res.json(depts);
    } catch (err) {
      console.error("❌ 获取部门接口崩溃，执行最终备份方案:", err);
      const fallbackDepts = PRESET_DEPTS.map((name, index) => ({ id: index + 1, name }));
      res.json(fallbackDepts);
    }
  });

  // Manage Departments (Protected)
  app.post("/api/departments", checkAuth, (req, res) => {
    const { name } = req.body;
    try {
      db.prepare("INSERT INTO departments (name) VALUES (?)").run(name);
      res.json({ success: true });
    } catch (e) {
      res.status(400).json({ error: "部门已存在" });
    }
  });

  app.delete("/api/departments/:id", checkAuth, (req, res) => {
    db.prepare("DELETE FROM departments WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Get Guides (Public for booking logic/display)
  app.get("/api/guides", (req, res) => {
    const guides = db.prepare("SELECT * FROM guides").all();
    res.json(guides);
  });

  // Manage Guides (Protected)
  app.post("/api/guides", checkAuth, (req, res) => {
    const { name, department } = req.body;
    db.prepare("INSERT INTO guides (name, department) VALUES (?, ?)").run(name, department);
    res.json({ success: true });
  });

  app.delete("/api/guides/:id", checkAuth, (req, res) => {
    db.prepare("DELETE FROM guides WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Get Bookings (Protected)
  app.get("/api/bookings", checkAuth, (req, res) => {
    const bookings = db.prepare(`
      SELECT b.*, g.name as guide_name 
      FROM bookings b 
      LEFT JOIN guides g ON b.guide_id = g.id
      ORDER BY b.visit_date DESC, b.visit_time DESC
    `).all();
    res.json(bookings);
  });

  // Create Booking (Public)
  app.post("/api/bookings", (req, res) => {
    const { applicant_name, applicant_dept, cost_dept, visitor_unit, visit_date, visit_time, visitor_count, accompanying_person } = req.body;

    // 1. Conflict Detection
    const conflict = db.prepare("SELECT id FROM bookings WHERE visit_date = ? AND visit_time = ?").get(visit_date, visit_time);
    if (conflict) {
      return res.status(409).json({ error: "如时间有冲突，则显示预约失败，请联系管理员88186550" });
    }

    // 2. Guide Assignment Logic
    const allGuides = db.prepare("SELECT * FROM guides").all();
    if (allGuides.length === 0) {
      return res.status(500).json({ error: "暂无讲解员可用" });
    }

    let assignedGuide = null;

    // Priority: Same department
    const sameDeptGuide = allGuides.find(g => g.department === applicant_dept);
    if (sameDeptGuide) {
      assignedGuide = sameDeptGuide;
    } else {
      // Round-robin
      const lastIdxRow = db.prepare("SELECT value FROM settings WHERE key = 'last_guide_idx'").get();
      let lastIdx = parseInt(lastIdxRow.value);
      let nextIdx = (lastIdx + 1) % allGuides.length;
      assignedGuide = allGuides[nextIdx];
      db.prepare("UPDATE settings SET value = ? WHERE key = 'last_guide_idx'").run(nextIdx.toString());
    }

    // 3. Save Booking
    const stmt = db.prepare(`
      INSERT INTO bookings (applicant_name, applicant_dept, cost_dept, visitor_unit, visit_date, visit_time, visitor_count, accompanying_person, guide_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(applicant_name, applicant_dept, cost_dept, visitor_unit, visit_date, visit_time, visitor_count, accompanying_person, assignedGuide.id);

    res.json({ success: true, guide: assignedGuide.name });
  });

  // Export CSV (Protected)
  app.get("/api/export", (req, res) => {
    const token = req.query.token;
    if (token !== "auth-token-showroom-2026") {
      return res.status(401).send("未授权");
    }
    const bookings = db.prepare(`
      SELECT b.applicant_name, b.applicant_dept, b.cost_dept, b.visitor_unit, b.visit_date, b.visit_time, b.visitor_count, b.accompanying_person, g.name as guide_name
      FROM bookings b 
      LEFT JOIN guides g ON b.guide_id = g.id
      ORDER BY b.visit_date DESC
    `).all();

    const header = "申请人,申请部门,费用归属部门,来访单位,日期,时间,人数,陪同人员,讲解员\n";
    const rows = bookings.map(b => 
      `"${b.applicant_name}","${b.applicant_dept}","${b.cost_dept}","${b.visitor_unit}","${b.visit_date}","${b.visit_time}",${b.visitor_count},"${b.accompanying_person}","${b.guide_name}"`
    ).join("\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", "attachment; filename=bookings.csv");
    res.send("\uFEFF" + header + rows); // Add BOM for Excel
  });

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist/index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
