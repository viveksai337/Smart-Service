import { useEffect, useMemo, useRef, useState } from "react";
import {
  STORAGE_KEYS,
  calculateBill,
  demoAdmins,
  demoUsers,
  formatCurrency,
  menuItems,
  nowTime,
  orderStages,
  tableSerials,
} from "./data.js";
import {
  clearSession,
  getAdmins,
  getOrders,
  getSession,
  getUsers,
  initializeStorage,
  saveOrders,
  setSession,
} from "./storage.js";

const paymentMethods = [
  {
    id: "PhonePe",
    title: "PhonePe",
    description: "UPI payment with PhonePe mobile or UPI ID.",
  },
  {
    id: "Cash",
    title: "Cash",
    description: "Order goes to billing counter for cash collection.",
  },
  {
    id: "Card",
    title: "Card",
    description: "Card payment receipt is generated automatically.",
  },
];

const dietKeywords = {
  egg: ["egg", "omelette"],
  nonVeg: [
    "chicken",
    "mutton",
    "fish",
    "prawn",
    "meat",
    "pepperoni",
    "seafood",
    "shawarma",
    "apollo",
  ],
};

const popularPickNames = ["Masala Dosa", "Paneer Tikka", "Chicken Dum Biryani", "Virgin Mojito"];

const getDietType = (item) => {
  const value = `${item.name} ${item.category}`.toLowerCase();

  if (dietKeywords.egg.some((keyword) => value.includes(keyword))) {
    return "egg";
  }

  if (dietKeywords.nonVeg.some((keyword) => value.includes(keyword))) {
    return "nonveg";
  }

  return "veg";
};

const getPrepMinutes = (item) => Number.parseInt(item.prepTime, 10) || 12;

const createDefaultPaymentDetails = (customerName = "") => ({
  phonePeMobile: "9876543210",
  upiId: "guest@phonepe",
  cardholder: customerName,
  cardNumber: "4111111111111111",
  cardExpiry: "12/28",
  cardCvv: "123",
  cashNote: "Collect at billing counter",
});

const digitsOnly = (value) => String(value || "").replace(/\D/g, "");

const maskCardNumber = (value) => {
  const digits = digitsOnly(value);
  return digits ? `**** **** **** ${digits.slice(-4)}` : "";
};

const maskMobileNumber = (value) => {
  const digits = digitsOnly(value);
  return digits.length >= 4 ? `******${digits.slice(-4)}` : "";
};

const validatePayment = (method, details) => {
  if (method === "PhonePe") {
    const mobile = digitsOnly(details.phonePeMobile);
    const upiId = details.upiId.trim();

    if (!mobile && !upiId) {
      return "Enter a PhonePe mobile number or UPI ID to complete payment.";
    }

    if (mobile && mobile.length !== 10) {
      return "PhonePe mobile number must be 10 digits.";
    }

    if (upiId && !upiId.includes("@")) {
      return "UPI ID must include @, for example guest@phonepe.";
    }
  }

  if (method === "Card") {
    const cardDigits = digitsOnly(details.cardNumber);
    const expiry = details.cardExpiry.trim();
    const cvv = digitsOnly(details.cardCvv);

    if (!details.cardholder.trim()) {
      return "Enter the cardholder name.";
    }

    if (cardDigits.length < 12 || cardDigits.length > 19) {
      return "Card number must be 12 to 19 digits.";
    }

    if (!/^\d{2}\/\d{2}$/.test(expiry)) {
      return "Card expiry must use MM/YY format.";
    }

    if (cvv.length < 3 || cvv.length > 4) {
      return "Card CVV must be 3 or 4 digits.";
    }
  }

  return "";
};

const createPaymentRecord = (method, details, total, createdAt) => {
  const seed = `${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 900 + 100)}`;
  const prefix = method === "PhonePe" ? "UPI" : method === "Card" ? "CARD" : "CASH";
  const isCash = method === "Cash";

  if (method === "PhonePe") {
    return {
      method,
      amount: total,
      status: "Paid",
      billingStatus: "Bill generated",
      orderStatus: "New order",
      transactionRef: `${prefix}-${seed}`,
      paidAt: createdAt,
      summary: `PhonePe confirmed for ${details.upiId.trim() || maskMobileNumber(details.phonePeMobile)}.`,
      details: {
        mobile: maskMobileNumber(details.phonePeMobile),
        upiId: details.upiId.trim(),
      },
    };
  }

  if (method === "Card") {
    return {
      method,
      amount: total,
      status: "Paid",
      billingStatus: "Bill generated",
      orderStatus: "New order",
      transactionRef: `${prefix}-${seed}`,
      paidAt: createdAt,
      summary: `Card approved for ${details.cardholder.trim()} (${maskCardNumber(details.cardNumber)}).`,
      details: {
        cardholder: details.cardholder.trim(),
        cardNumber: maskCardNumber(details.cardNumber),
      },
    };
  }

  return {
    method,
    amount: total,
    status: "Cash collection pending",
    billingStatus: "Awaiting cash collection",
    orderStatus: "Billing review",
    transactionRef: `${prefix}-${seed}`,
    paidAt: null,
    summary: details.cashNote.trim() || "Cash will be collected at the billing counter.",
    details: {
      note: details.cashNote.trim(),
    },
    isCash,
  };
};

const createInvoiceId = (tableSeat) => `INV-${tableSeat}-${Date.now().toString().slice(-7)}`;

const updateAdminRequest = (order, status) => ({
  ...(order.adminRequest || {}),
  status,
  updatedAt: new Date().toISOString(),
});

const formatPdfAmount = (amount) => `INR ${Number(amount || 0).toLocaleString("en-IN")}`;

const normalizePdfText = (value) => String(value ?? "").replace(/[^\x20-\x7E]/g, " ");

const escapePdfText = (value) =>
  normalizePdfText(value)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");

const wrapPdfText = (text, maxLength = 86) => {
  const words = normalizePdfText(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";

  words.forEach((word) => {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxLength && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  });

  if (line) lines.push(line);
  return lines.length ? lines : [""];
};

const byteLength = (value) => new TextEncoder().encode(value).length;

const drawPdfText = (text, x, y, size = 10) =>
  `BT /F1 ${size} Tf ${x} ${y} Td (${escapePdfText(text)}) Tj ET\n`;

const drawPdfRule = (y) => `0.7 w 42 ${y} m 553 ${y} l S\n`;

const buildInvoicePdfPages = (order) => {
  const pages = [];
  let content = "";
  let y = 0;

  const startPage = () => {
    if (content) pages.push(content);
    y = 800;
    content = "";
    content += drawPdfText("Smart Service Billing", 42, y, 18);
    content += drawPdfText("Restaurant tax invoice", 42, y - 22, 11);
    content += drawPdfText(order.invoice?.id || createInvoiceId(order.tableSeat), 410, y, 12);
    y -= 44;
    content += drawPdfRule(y);
    y -= 24;
  };

  const addText = (text, size = 10, indent = 0) => {
    wrapPdfText(text, indent ? 78 : 86).forEach((line) => {
      if (y < 64) startPage();
      content += drawPdfText(line, 42 + indent, y, size);
      y -= Math.ceil(size * 1.45);
    });
  };

  const addGap = (height = 10) => {
    y -= height;
  };

  const addRule = () => {
    if (y < 70) startPage();
    content += drawPdfRule(y);
    y -= 16;
  };

  startPage();
  addText(`Order ID: ${order.id}`);
  addText(`Customer: ${order.customerName || "Guest"} (${order.customerEmail || "No email"})`);
  addText(`Table: ${order.tableSeat || "-"} | Serial: ${order.tableSerial || "-"}`);
  addText(`Created: ${new Date(order.createdAt || Date.now()).toLocaleString("en-IN")}`);
  addText(`Payment: ${order.paymentMethod || order.payment?.method || "-"} | Status: ${order.paymentStatus || order.payment?.status || "-"}`);
  addText(`Transaction: ${order.payment?.transactionRef || "Not available"}`);
  addText(`Summary: ${order.payment?.summary || order.billingStatus || "-"}`);
  addGap();
  addText("Items", 12);
  addRule();

  order.items.forEach((item) => {
    addText(`${item.quantity} x ${item.name}`, 10);
    addText(`Rate ${formatPdfAmount(item.price)} | Amount ${formatPdfAmount(item.price * item.quantity)}`, 9, 18);
  });

  addRule();
  addText(`Subtotal: ${formatPdfAmount(order.bill.subtotal)}`);
  addText(`Service charge 4%: ${formatPdfAmount(order.bill.serviceCharge)}`);
  addText(`GST 5%: ${formatPdfAmount(order.bill.gst)}`);
  addText(`Grand total: ${formatPdfAmount(order.bill.total)}`, 13);
  addGap();
  addText(`Billing status: ${order.billingStatus || "-"}`);
  addText(`Kitchen status: ${order.kitchenStatus || "-"}`);
  addText("Thank you. Please keep this invoice for billing reference.", 9);

  if (content) pages.push(content);
  return pages;
};

const createPdfDocument = (pageStreams) => {
  const pageObjectNumbers = pageStreams.map((_, index) => 4 + index * 2);
  const contentObjectNumbers = pageStreams.map((_, index) => 5 + index * 2);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pageObjectNumbers.map((number) => `${number} 0 R`).join(" ")}] /Count ${pageStreams.length} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];

  pageStreams.forEach((stream, index) => {
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjectNumbers[index]} 0 R >>`
    );
    objects.push(`<< /Length ${byteLength(stream)} >>\nstream\n${stream}\nendstream`);
  });

  let pdf = "%PDF-1.4\n";
  const offsets = [0];

  objects.forEach((object, index) => {
    offsets[index + 1] = byteLength(pdf);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });

  const xrefOffset = byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return pdf;
};

const downloadInvoicePdf = (order) => {
  if (typeof document === "undefined") return;

  const pdf = createPdfDocument(buildInvoicePdfPages(order));
  const blob = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const invoiceId = order.invoice?.id || order.id;

  link.href = url;
  link.download = `${invoiceId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 400);
};

const workflowCards = [
  {
    step: "01",
    title: "Enter table serial",
    text: "Customer enters the unique serial printed on the table card.",
  },
  {
    step: "02",
    title: "Build the cart",
    text: "Menu items, quantity, taxes, and service charge are calculated live.",
  },
  {
    step: "03",
    title: "Pay and generate bill",
    text: "PhonePe, card, and cash workflows create a table-wise invoice.",
  },
  {
    step: "04",
    title: "Admin tracks order",
    text: "Billing and kitchen counters see the same order with their own actions.",
  },
];

function App() {
  const [booted, setBooted] = useState(false);
  const [page, setPage] = useState("home");
  const [sessionState, setSessionState] = useState(null);
  const [orders, setOrders] = useState([]);
  const ordersRef = useRef([]);

  useEffect(() => {
    initializeStorage();
    const activeSession = getSession();
    const storedOrders = getOrders();
    setSessionState(activeSession);
    ordersRef.current = storedOrders;
    setOrders(storedOrders);
    setPage(activeSession?.type === "admin" ? "admin" : activeSession?.type === "user" ? "user" : "home");
    setBooted(true);
  }, []);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === STORAGE_KEYS.orders) {
        const nextOrders = getOrders();
        ordersRef.current = nextOrders;
        setOrders(nextOrders);
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const syncOrders = (nextOrdersOrUpdater) => {
    const currentOrders = ordersRef.current;
    const nextOrders =
      typeof nextOrdersOrUpdater === "function" ? nextOrdersOrUpdater(currentOrders) : nextOrdersOrUpdater;

    ordersRef.current = nextOrders;
    setOrders(nextOrders);
    saveOrders(nextOrders);
  };

  const handleLogin = (session) => {
    setSession(session);
    setSessionState(session);
    setPage(session.type === "admin" ? "admin" : "user");
  };

  const handleLogout = () => {
    clearSession();
    setSessionState(null);
    setPage("home");
  };

  if (!booted) {
    return <div className="app-shell loading-screen">Loading Smart Billing...</div>;
  }

  return (
    <div className="app-shell">
      <CustomCursor />
      <BackgroundOrbs />
      <Header page={page} setPage={setPage} session={sessionState} onLogout={handleLogout} />

      <main>
        {page === "home" && <HomePage setPage={setPage} orders={orders} />}
        {page === "login" && <LoginPage onLogin={handleLogin} />}
        {page === "user" && (
          <CustomerDashboard session={sessionState} orders={orders} syncOrders={syncOrders} setPage={setPage} />
        )}
        {page === "admin" && (
          <AdminDashboard
            session={sessionState}
            orders={orders}
            syncOrders={syncOrders}
            setPage={setPage}
          />
        )}
      </main>
    </div>
  );
}

function Header({ page, setPage, session, onLogout }) {
  return (
    <header className="site-header">
      <button className="brand-button" onClick={() => setPage("home")} aria-label="Go to home page">
        <span className="brand-mark">SS</span>
        <span>
          <strong>Smart Service</strong>
          <small>Smart Billing</small>
        </span>
      </button>

      <nav className="nav-links" aria-label="Primary navigation">
        <button className={page === "home" ? "active" : ""} onClick={() => setPage("home")}>
          Home
        </button>
        <button className={page === "login" ? "active" : ""} onClick={() => setPage("login")}>
          Login
        </button>
        {session?.type === "user" && (
          <button className={page === "user" ? "active" : ""} onClick={() => setPage("user")}>
            Customer
          </button>
        )}
        {session?.type === "admin" && (
          <button className={page === "admin" ? "active" : ""} onClick={() => setPage("admin")}>
            Admin
          </button>
        )}
      </nav>

      <div className="header-actions">
        {session ? (
          <>
            <span className="session-pill">{session.area || session.name}</span>
            <button className="btn ghost" onClick={onLogout}>
              Logout
            </button>
          </>
        ) : (
          <button className="btn primary small" onClick={() => setPage("login")}>
            Demo Login
          </button>
        )}
      </div>
    </header>
  );
}

function HomePage({ setPage, orders }) {
  const todayRevenue = orders.reduce((sum, order) => sum + order.bill.total, 0);
  const activeOrders = orders.filter((order) => order.orderStatus !== "Closed").length;

  return (
    <>
      <section className="hero-section section-3d">
        <div className="hero-copy">
          <p className="eyebrow">Rush hour ready restaurant automation</p>
          <h1>Smart Service & Smart Billing for crowded hotels.</h1>
          <p className="hero-text">
            Customers order from their table serial number, pay without waiting, and every request lands in
            the billing and kitchen dashboard instantly.
          </p>
          <div className="hero-actions">
            <button className="btn primary" onClick={() => setPage("login")}>
              Start Demo
            </button>
            <a className="btn ghost" href="#table-serials">
              View Table Serials
            </a>
          </div>
          <div className="hero-stats">
            <Metric value="50" label="Allocated tables" />
            <Metric value={activeOrders} label="Live orders" />
            <Metric value={formatCurrency(todayRevenue)} label="Demo revenue" />
          </div>
        </div>

        <HeroVisual />
      </section>

      <section className="section-grid company-section section-3d">
        <div className="section-heading">
          <p className="eyebrow">Company Information</p>
          <h2>A complete counter-to-kitchen flow in one website.</h2>
        </div>
        <div className="feature-card tall">
          <span className="feature-icon">01</span>
          <h3>For Customers</h3>
          <p>
            The guest enters the serial number, selects items, chooses PhonePe, cash, or card, and receives
            an automatic bill.
          </p>
        </div>
        <div className="feature-card tall">
          <span className="feature-icon">02</span>
          <h3>For Billing Counter</h3>
          <p>
            Staff can track table-wise invoices, payment methods, pending cash collection, and completed
            bills.
          </p>
        </div>
        <div className="feature-card tall">
          <span className="feature-icon">03</span>
          <h3>For Kitchen Counter</h3>
          <p>
            Kitchen staff can accept, prepare, mark ready, and serve each order while billing stays in sync.
          </p>
        </div>
      </section>

      <section className="about-section section-3d">
        <div className="glass-panel">
          <p className="eyebrow">About the System</p>
          <h2>Less waiting, fewer mistakes, faster billing.</h2>
          <p>
            Smart Service & Smart Billing is designed for hotels where rush hours overload waiters. The
            table serial number becomes the ordering identity, localStorage becomes the demo data layer, and
            the admin dashboard shows the complete journey from cart to kitchen.
          </p>
        </div>
        <div className="benefit-list">
          {["Reduces waiter workload", "Faster ordering and billing", "Real-time kitchen updates", "Digital table-wise invoices"].map(
            (benefit) => (
              <div className="benefit-item" key={benefit}>
                <span />
                {benefit}
              </div>
            )
          )}
        </div>
      </section>

      <section className="workflow-section section-3d">
        <div className="section-heading center">
          <p className="eyebrow">Ordering Process</p>
          <h2>Customer action becomes admin visibility.</h2>
        </div>
        <div className="workflow-grid">
          {workflowCards.map((card) => (
            <article className="workflow-card" key={card.step}>
              <span>{card.step}</span>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="serial-section section-3d" id="table-serials">
        <div className="section-heading">
          <p className="eyebrow">50 Table Serial Numbers</p>
          <h2>Use any of these serials in the customer demo.</h2>
        </div>
        <TableSerialGrid compact />
      </section>
    </>
  );
}

function HeroVisual() {
  return (
    <div className="hero-visual" aria-label="3D animated restaurant workflow graphic">
      <div className="visual-stage">
        <div className="floating-card order-card">
          <span className="status-dot" />
          <strong>Table SSB-A04-6642</strong>
          <small>3 items placed</small>
        </div>
        <div className="floating-card kitchen-card">
          <strong>Kitchen</strong>
          <small>Preparing now</small>
        </div>
        <div className="phone-3d">
          <div className="phone-top" />
          <div className="phone-screen">
            <span />
            <span />
            <span />
            <button>Pay bill</button>
          </div>
        </div>
        <div className="orbit orbit-one" />
        <div className="orbit orbit-two" />
      </div>
    </div>
  );
}

function LoginPage({ onLogin }) {
  const [userForm, setUserForm] = useState({
    email: demoUsers[0].email,
    password: demoUsers[0].password,
  });
  const [adminForm, setAdminForm] = useState({
    email: demoAdmins[0].email,
    password: demoAdmins[0].password,
    area: demoAdmins[0].area,
  });
  const [message, setMessage] = useState("");

  const loginUser = (event) => {
    event.preventDefault();
    const user = getUsers().find(
      (item) => item.email === userForm.email.trim() && item.password === userForm.password
    );

    if (!user) {
      setMessage("User login failed. Use the demo customer credentials shown below.");
      return;
    }

    onLogin({ type: "user", name: user.name, email: user.email });
  };

  const loginAdmin = (event) => {
    event.preventDefault();
    const admin = getAdmins().find(
      (item) =>
        item.email === adminForm.email.trim() &&
        item.password === adminForm.password &&
        item.area === adminForm.area
    );

    if (!admin) {
      setMessage("Admin login failed. Match the selected counter with the demo credentials.");
      return;
    }

    onLogin({ type: "admin", name: admin.name, email: admin.email, area: admin.area });
  };

  const fillAdmin = (admin) => {
    setAdminForm({
      email: admin.email,
      password: admin.password,
      area: admin.area,
    });
  };

  return (
    <section className="login-section section-3d">
      <div className="section-heading center">
        <p className="eyebrow">Demo Login</p>
        <h1>One login page, two workflows.</h1>
        <p>User login opens table ordering. Admin login opens Billing Counter or Kitchen Counter.</p>
      </div>

      {message && <div className="alert-card">{message}</div>}

      <div className="login-grid">
        <form className="login-card" onSubmit={loginUser}>
          <span className="panel-label">Customer Area</span>
          <h2>User Login</h2>
          <label>
            Email
            <input
              type="email"
              value={userForm.email}
              onChange={(event) => setUserForm({ ...userForm, email: event.target.value })}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={userForm.password}
              onChange={(event) => setUserForm({ ...userForm, password: event.target.value })}
            />
          </label>
          <button className="btn primary full" type="submit">
            Login as Customer
          </button>
          <CredentialCard title="Demo User" email={demoUsers[0].email} password={demoUsers[0].password} />
        </form>

        <form className="login-card admin-login" onSubmit={loginAdmin}>
          <span className="panel-label">Hotel Staff Area</span>
          <h2>Admin Login</h2>
          <label>
            Counter Area
            <select
              value={adminForm.area}
              onChange={(event) => {
                const admin = demoAdmins.find((item) => item.area === event.target.value);
                fillAdmin(admin);
              }}
            >
              {demoAdmins.map((admin) => (
                <option key={admin.area}>{admin.area}</option>
              ))}
            </select>
          </label>
          <label>
            Email
            <input
              type="email"
              value={adminForm.email}
              onChange={(event) => setAdminForm({ ...adminForm, email: event.target.value })}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={adminForm.password}
              onChange={(event) => setAdminForm({ ...adminForm, password: event.target.value })}
            />
          </label>
          <button className="btn primary full" type="submit">
            Open Admin Dashboard
          </button>
          <div className="credential-stack">
            {demoAdmins.map((admin) => (
              <button className="credential-card" type="button" key={admin.email} onClick={() => fillAdmin(admin)}>
                <strong>{admin.area}</strong>
                <span>{admin.email}</span>
                <code>{admin.password}</code>
              </button>
            ))}
          </div>
        </form>
      </div>
    </section>
  );
}

function CredentialCard({ title, email, password }) {
  return (
    <div className="credential-card static">
      <strong>{title}</strong>
      <span>{email}</span>
      <code>{password}</code>
    </div>
  );
}

function CustomerDashboard({ session, orders, syncOrders, setPage }) {
  const [tableInput, setTableInput] = useState("");
  const [selectedTable, setSelectedTable] = useState(null);
  const [cart, setCart] = useState([]);
  const [category, setCategory] = useState("All");
  const [menuQuery, setMenuQuery] = useState("");
  const [dietFilter, setDietFilter] = useState("all");
  const [sortMode, setSortMode] = useState("featured");
  const [paymentMethod, setPaymentMethod] = useState("PhonePe");
  const [paymentDetails, setPaymentDetails] = useState(() => createDefaultPaymentDetails(session?.name || ""));
  const [notice, setNotice] = useState("");
  const [lastPlacedOrder, setLastPlacedOrder] = useState(null);

  const categories = useMemo(() => ["All", ...new Set(menuItems.map((item) => item.category))], []);
  const quickTables = useMemo(() => tableSerials.slice(0, 4), []);
  const popularPicks = useMemo(
    () => popularPickNames.map((name) => menuItems.find((item) => item.name === name)).filter(Boolean),
    []
  );
  const filteredMenu = useMemo(() => {
    const query = menuQuery.trim().toLowerCase();
    const matches = menuItems.filter((item) => {
      const matchesCategory = category === "All" || item.category === category;
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.badge.toLowerCase().includes(query);
      const itemDiet = getDietType(item);
      const matchesDiet = dietFilter === "all" || itemDiet === dietFilter;

      return matchesCategory && matchesQuery && matchesDiet;
    });

    return [...matches].sort((first, second) => {
      if (sortMode === "price-low") return first.price - second.price;
      if (sortMode === "price-high") return second.price - first.price;
      if (sortMode === "fastest") return getPrepMinutes(first) - getPrepMinutes(second);
      return 0;
    });
  }, [category, dietFilter, menuQuery, sortMode]);
  const bill = calculateBill(cart);
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const estimatedPrepMinutes = cart.length ? Math.max(...cart.map(getPrepMinutes)) : 0;
  const averageFilteredPrice = filteredMenu.length
    ? Math.round(filteredMenu.reduce((sum, item) => sum + item.price, 0) / filteredMenu.length)
    : 0;
  const userOrders = orders.filter((order) => order.customerEmail === session?.email);

  if (!session || session.type !== "user") {
    return <AccessGate setPage={setPage} label="Please login as a customer to order food." />;
  }

  const validateTable = (event) => {
    event.preventDefault();
    const serial = tableInput.trim().toUpperCase();
    const foundTable = tableSerials.find((table) => table.serial === serial);

    if (!foundTable) {
      setNotice("Invalid table serial. Please use one of the allocated table serial numbers.");
      return;
    }

    setSelectedTable(foundTable);
    setNotice(`Table ${foundTable.seat} selected. You can now add menu items.`);
  };

  const selectQuickTable = (table) => {
    setTableInput(table.serial);
    setSelectedTable(table);
    setNotice(`Table ${table.seat} selected. You can now add menu items.`);
  };

  const addToCart = (menuItem) => {
    setCart((currentCart) => {
      const exists = currentCart.find((item) => item.id === menuItem.id);
      if (exists) {
        return currentCart.map((item) =>
          item.id === menuItem.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }

      return [...currentCart, { ...menuItem, quantity: 1 }];
    });
  };

  const changeQuantity = (itemId, direction) => {
    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item.id === itemId ? { ...item, quantity: Math.max(0, item.quantity + direction) } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const placeOrder = () => {
    if (!selectedTable) {
      setNotice("Enter a valid table serial number before placing the order.");
      return;
    }

    if (!cart.length) {
      setNotice("Add at least one food item to the cart.");
      return;
    }

    const paymentError = validatePayment(paymentMethod, paymentDetails);
    if (paymentError) {
      setNotice(paymentError);
      return;
    }

    const createdAt = new Date().toISOString();
    const payment = createPaymentRecord(paymentMethod, paymentDetails, bill.total, createdAt);
    const invoiceId = createInvoiceId(selectedTable.seat);
    const order = {
      id: `ORD-${Date.now()}`,
      customerName: session.name,
      customerEmail: session.email,
      tableId: selectedTable.id,
      tableSeat: selectedTable.seat,
      tableSerial: selectedTable.serial,
      items: cart,
      bill,
      paymentMethod: payment.method,
      paymentStatus: payment.status,
      payment,
      invoice: {
        id: invoiceId,
        generatedAt: createdAt,
        fileName: `${invoiceId}.pdf`,
        amount: bill.total,
      },
      adminRequest: {
        status: "Sent to admin",
        sentAt: createdAt,
        billingCounter: "Billing Counter",
        kitchenCounter: "Kitchen Counter",
      },
      billingStatus: payment.billingStatus,
      kitchenStatus: "Queued",
      orderStatus: payment.orderStatus,
      createdAt,
      updatedAt: createdAt,
      timeline: [
        {
          title: "Order placed",
          detail: `${session.name} submitted ${cart.length} item type(s) from table ${selectedTable.seat}.`,
          time: nowTime(),
        },
        {
          title: payment.method === "Cash" ? "Cash payment selected" : `${payment.method} payment confirmed`,
          detail: payment.summary,
          time: nowTime(),
        },
        {
          title: "Invoice generated",
          detail: `${invoiceId} is ready for PDF download.`,
          time: nowTime(),
        },
      ],
    };

    syncOrders([order, ...orders]);
    setCart([]);
    setLastPlacedOrder(order);
    setNotice(`Order ${order.id} sent to admin dashboard. Invoice ${invoiceId} is ready to download.`);
    downloadInvoicePdf(order);
  };

  const updatePaymentDetail = (field, value) => {
    setPaymentDetails((currentDetails) => ({
      ...currentDetails,
      [field]: value,
    }));
  };

  const clearMenuFilters = () => {
    setCategory("All");
    setMenuQuery("");
    setDietFilter("all");
    setSortMode("featured");
  };

  return (
    <section className="customer-section section-3d">
      <div className="dashboard-hero">
        <div>
          <p className="eyebrow">Customer Ordering</p>
          <h1>Welcome, {session.name}</h1>
          <p>Enter the table serial, select food, place order, choose payment, and generate the bill.</p>
        </div>
        <div className="status-panel">
          <span>Current table</span>
          <strong>{selectedTable ? selectedTable.serial : "Not selected"}</strong>
          <small>{selectedTable ? `Zone ${selectedTable.zone}, Table ${selectedTable.id}` : "Use table serial first"}</small>
        </div>
      </div>

      {notice && <div className="alert-card success">{notice}</div>}
      {lastPlacedOrder && (
        <OrderSuccessPanel order={lastPlacedOrder} setPage={setPage} />
      )}

      <div className="mobile-order-strip" aria-label="Current order summary">
        <div>
          <span>{cartItemCount} item(s)</span>
          <strong>{formatCurrency(bill.total)}</strong>
        </div>
        <a className="btn mini" href="#cart-panel">
          View Cart
        </a>
      </div>

      <div className="customer-layout">
        <aside className="customer-side">
          <form className="table-form glass-card" onSubmit={validateTable}>
            <span className="panel-label">Step 1</span>
            <h2>Enter Table Serial Number</h2>
            <input
              type="text"
              placeholder="Example: SSB-A01-7421"
              value={tableInput}
              onChange={(event) => setTableInput(event.target.value)}
            />
            <button className="btn primary full" type="submit">
              Submit Serial
            </button>
            <div className="quick-table-grid" aria-label="Quick table serial choices">
              {quickTables.map((table) => (
                <button className="quick-table" type="button" key={table.serial} onClick={() => selectQuickTable(table)}>
                  <strong>{table.seat}</strong>
                  <span>{table.serial}</span>
                </button>
              ))}
            </div>
          </form>

          <CartPanel
            cart={cart}
            bill={bill}
            cartItemCount={cartItemCount}
            estimatedPrepMinutes={estimatedPrepMinutes}
            changeQuantity={changeQuantity}
            paymentMethod={paymentMethod}
            setPaymentMethod={setPaymentMethod}
            paymentDetails={paymentDetails}
            updatePaymentDetail={updatePaymentDetail}
            placeOrder={placeOrder}
          />
        </aside>

        <div className="menu-area">
          <div className="menu-command-panel glass-card">
            <div>
              <span className="panel-label">Menu Finder</span>
              <h2>Search, filter, and sort food faster.</h2>
            </div>
            <div className="menu-controls">
              <label className="control-field">
                Search food
                <input
                  type="search"
                  placeholder="Try biryani, dosa, juice..."
                  value={menuQuery}
                  onChange={(event) => setMenuQuery(event.target.value)}
                />
              </label>
              <label className="control-field">
                Food type
                <select value={dietFilter} onChange={(event) => setDietFilter(event.target.value)}>
                  <option value="all">All food</option>
                  <option value="veg">Veg</option>
                  <option value="egg">Egg</option>
                  <option value="nonveg">Non-veg</option>
                </select>
              </label>
              <label className="control-field">
                Sort
                <select value={sortMode} onChange={(event) => setSortMode(event.target.value)}>
                  <option value="featured">Featured</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                  <option value="fastest">Fastest prep</option>
                </select>
              </label>
              <button className="btn ghost" type="button" onClick={clearMenuFilters}>
                Reset
              </button>
            </div>
            <div className="menu-insights" aria-label="Filtered menu summary">
              <MenuStat value={filteredMenu.length} label="Matching items" />
              <MenuStat value={categories.length - 1} label="Categories" />
              <MenuStat value={formatCurrency(averageFilteredPrice)} label="Average price" />
            </div>
          </div>

          <div className="popular-strip" aria-label="Popular menu picks">
            <div>
              <strong>Popular picks</strong>
              <span>Fast choices for busy tables</span>
            </div>
            <div className="popular-items">
              {popularPicks.map((item) => (
                <button className="popular-chip" type="button" key={item.id} onClick={() => addToCart(item)} disabled={!selectedTable}>
                  <span>{item.name}</span>
                  <strong>{formatCurrency(item.price)}</strong>
                </button>
              ))}
            </div>
          </div>

          <div className="category-tabs" role="tablist" aria-label="Menu categories">
            {categories.map((item) => (
              <button className={category === item ? "active" : ""} key={item} onClick={() => setCategory(item)}>
                {item}
              </button>
            ))}
          </div>

          {filteredMenu.length ? (
            <div className="menu-grid">
              {filteredMenu.map((item) => (
                <article className="menu-card" key={item.id}>
                  <div className="menu-card-top">
                    <span>{item.category}</span>
                    <small>{item.prepTime}</small>
                  </div>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <div className="menu-card-bottom">
                    <strong>{formatCurrency(item.price)}</strong>
                    <button className="btn mini" onClick={() => addToCart(item)} disabled={!selectedTable}>
                      Add
                    </button>
                  </div>
                  <span className={`badge diet-${getDietType(item)}`}>{item.badge}</span>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState title="No menu items found" text="Try another search, category, food type, or sort option." />
          )}

          <OrderHistory orders={userOrders} />
        </div>
      </div>
    </section>
  );
}

function OrderSuccessPanel({ order, setPage }) {
  return (
    <section className="order-success-panel" aria-label="Generated invoice and admin request">
      <div>
        <span className="panel-label">Request sent</span>
        <h2>{order.invoice.id}</h2>
        <p>
          The order is saved for admin login under Billing Counter and Kitchen Counter. The PDF invoice
          download starts automatically, and you can download it again any time.
        </p>
      </div>
      <div className="order-success-actions">
        <button className="btn primary" type="button" onClick={() => downloadInvoicePdf(order)}>
          Download Invoice PDF
        </button>
        <button className="btn ghost" type="button" onClick={() => setPage("login")}>
          Open Admin Login
        </button>
      </div>
    </section>
  );
}

function CartPanel({
  cart,
  bill,
  cartItemCount,
  estimatedPrepMinutes,
  changeQuantity,
  paymentMethod,
  setPaymentMethod,
  paymentDetails,
  updatePaymentDetail,
  placeOrder,
}) {
  return (
    <aside className="cart-panel glass-card" id="cart-panel">
      <span className="panel-label">Step 2</span>
      <div className="cart-heading">
        <h2>Cart & Smart Bill</h2>
        <span>{cartItemCount} item(s)</span>
      </div>

      {!cart.length ? (
        <p className="muted">Your selected menu items will appear here.</p>
      ) : (
        <div className="cart-items">
          {cart.map((item) => (
            <div className="cart-row" key={item.id}>
              <div>
                <strong>{item.name}</strong>
                <small>{formatCurrency(item.price)} each</small>
              </div>
              <div className="qty-control">
                <button type="button" onClick={() => changeQuantity(item.id, -1)}>-</button>
                <span>{item.quantity}</span>
                <button type="button" onClick={() => changeQuantity(item.id, 1)}>+</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bill-box">
        <BillLine label="Subtotal" value={formatCurrency(bill.subtotal)} />
        <BillLine label="Service charge 4%" value={formatCurrency(bill.serviceCharge)} />
        <BillLine label="GST 5%" value={formatCurrency(bill.gst)} />
        <BillLine label="Prep estimate" value={estimatedPrepMinutes ? `${estimatedPrepMinutes} min` : "-"} />
        <BillLine label="Total" value={formatCurrency(bill.total)} strong />
      </div>

      <span className="panel-label">Step 3</span>
      <div className="payment-grid">
        {paymentMethods.map((method) => (
          <button
            type="button"
            className={paymentMethod === method.id ? "payment-card active" : "payment-card"}
            key={method.id}
            onClick={() => setPaymentMethod(method.id)}
          >
            <strong>{method.title}</strong>
            <small>{method.description}</small>
          </button>
        ))}
      </div>

      <PaymentDetailsForm
        paymentMethod={paymentMethod}
        paymentDetails={paymentDetails}
        updatePaymentDetail={updatePaymentDetail}
      />

      <button className="btn primary full" type="button" onClick={placeOrder}>
        Place Order & Generate Bill
      </button>
    </aside>
  );
}

function PaymentDetailsForm({ paymentMethod, paymentDetails, updatePaymentDetail }) {
  if (paymentMethod === "PhonePe") {
    return (
      <div className="payment-form">
        <div className="payment-form-heading">
          <strong>PhonePe payment process</strong>
          <small>Enter a mobile number or UPI ID to confirm the digital payment.</small>
        </div>
        <label>
          PhonePe mobile
          <input
            type="tel"
            inputMode="numeric"
            maxLength="10"
            placeholder="9876543210"
            value={paymentDetails.phonePeMobile}
            onChange={(event) => updatePaymentDetail("phonePeMobile", event.target.value)}
          />
        </label>
        <label>
          UPI ID
          <input
            type="text"
            placeholder="guest@phonepe"
            value={paymentDetails.upiId}
            onChange={(event) => updatePaymentDetail("upiId", event.target.value)}
          />
        </label>
      </div>
    );
  }

  if (paymentMethod === "Card") {
    return (
      <div className="payment-form">
        <div className="payment-form-heading">
          <strong>Card payment process</strong>
          <small>Card details are validated and only masked details are stored.</small>
        </div>
        <label>
          Cardholder name
          <input
            type="text"
            placeholder="Customer name"
            value={paymentDetails.cardholder}
            onChange={(event) => updatePaymentDetail("cardholder", event.target.value)}
          />
        </label>
        <label>
          Card number
          <input
            type="tel"
            inputMode="numeric"
            maxLength="19"
            placeholder="4111111111111111"
            value={paymentDetails.cardNumber}
            onChange={(event) => updatePaymentDetail("cardNumber", event.target.value)}
          />
        </label>
        <div className="payment-field-grid">
          <label>
            Expiry
            <input
              type="text"
              maxLength="5"
              placeholder="12/28"
              value={paymentDetails.cardExpiry}
              onChange={(event) => updatePaymentDetail("cardExpiry", event.target.value)}
            />
          </label>
          <label>
            CVV
            <input
              type="password"
              inputMode="numeric"
              maxLength="4"
              placeholder="123"
              value={paymentDetails.cardCvv}
              onChange={(event) => updatePaymentDetail("cardCvv", event.target.value)}
            />
          </label>
        </div>
      </div>
    );
  }

  return (
    <div className="payment-form">
      <div className="payment-form-heading">
        <strong>Cash payment process</strong>
        <small>Invoice is generated now, and billing counter can confirm collection later.</small>
      </div>
      <label>
        Counter note
        <input
          type="text"
          placeholder="Collect at billing counter"
          value={paymentDetails.cashNote}
          onChange={(event) => updatePaymentDetail("cashNote", event.target.value)}
        />
      </label>
    </div>
  );
}

function OrderHistory({ orders }) {
  if (!orders.length) {
    return null;
  }

  return (
    <section className="history-panel">
      <div className="section-heading">
        <p className="eyebrow">Your Previous Orders</p>
        <h2>Additional orders repeat the same process.</h2>
      </div>
      <div className="history-grid">
        {orders.slice(0, 4).map((order) => (
          <article className="history-card" key={order.id}>
            <span>{order.id}</span>
            <strong>{order.tableSerial}</strong>
            <small>{order.orderStatus}</small>
            <small>{order.invoice?.id || "Invoice generated"}</small>
            <p>{formatCurrency(order.bill.total)} via {order.paymentMethod}</p>
            <button className="btn mini" type="button" onClick={() => downloadInvoicePdf(order)}>
              Download PDF
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

function AdminDashboard({ session, orders, syncOrders, setPage }) {
  const defaultTab = session?.area === "Kitchen Counter" ? "kitchen" : "billing";
  const [tab, setTab] = useState(defaultTab);
  const [query, setQuery] = useState("");
  const [adminNotice, setAdminNotice] = useState("");

  if (!session || session.type !== "admin") {
    return <AccessGate setPage={setPage} label="Please login as an admin to open the dashboard." />;
  }

  const filteredOrders = orders.filter((order) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return (
      order.id.toLowerCase().includes(needle) ||
      order.tableSerial.toLowerCase().includes(needle) ||
      order.tableSeat.toLowerCase().includes(needle) ||
      order.paymentMethod.toLowerCase().includes(needle)
    );
  });

  const patchOrder = (orderId, patch, timelineItem) => {
    let changedOrder = null;

    syncOrders((currentOrders) => {
      return currentOrders.map((order) => {
        if (order.id !== orderId) return order;

        const nextOrder = {
          ...order,
          ...patch,
          updatedAt: new Date().toISOString(),
          timeline: timelineItem
            ? [
                {
                  ...timelineItem,
                  time: nowTime(),
                },
                ...(Array.isArray(order.timeline) ? order.timeline : []),
              ]
            : order.timeline,
        };

        changedOrder = nextOrder;
        return nextOrder;
      });
    });

    if (timelineItem) {
      setAdminNotice(`${timelineItem.title} completed for ${changedOrder?.id || orderId}.`);
    }
  };

  const revenue = orders.reduce((sum, order) => sum + order.bill.total, 0);
  const paidOrders = orders.filter((order) => order.paymentStatus === "Paid").length;
  const kitchenActive = orders.filter((order) => !["Served", "Closed"].includes(order.orderStatus)).length;
  const cashPending = orders.filter((order) => order.paymentStatus === "Cash collection pending").length;

  return (
    <section className="admin-section section-3d">
      <div className="dashboard-hero">
        <div>
          <p className="eyebrow">Admin Dashboard</p>
          <h1>{session.area}</h1>
          <p>Monitor table-wise orders, billing, kitchen processing, payment status, and the full timeline.</p>
        </div>
        <div className="status-panel">
          <span>Logged in as</span>
          <strong>{session.email}</strong>
          <small>{session.area} workflow enabled</small>
        </div>
      </div>

      <div className="metrics-grid">
        <Metric value={orders.length} label="Total orders" />
        <Metric value={formatCurrency(revenue)} label="Total billing" />
        <Metric value={paidOrders} label="Paid orders" />
        <Metric value={cashPending} label="Cash pending" />
        <Metric value={kitchenActive} label="Kitchen active" />
      </div>

      {adminNotice && <div className="alert-card success admin-action-notice">{adminNotice}</div>}

      <div className="admin-toolbar">
        <div className="tab-bar">
          {["overview", "orders", "billing", "kitchen", "tables"].map((item) => (
            <button className={tab === item ? "active" : ""} key={item} onClick={() => setTab(item)}>
              {item}
            </button>
          ))}
        </div>
        <input
          className="search-input"
          type="search"
          placeholder="Search order, serial, table, payment..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {tab === "overview" && <AdminOverview orders={filteredOrders} />}
      {tab === "orders" && <OrdersBoard orders={filteredOrders} patchOrder={patchOrder} />}
      {tab === "billing" && <BillingBoard orders={filteredOrders} patchOrder={patchOrder} />}
      {tab === "kitchen" && <KitchenBoard orders={filteredOrders} patchOrder={patchOrder} />}
      {tab === "tables" && <TableManagement orders={orders} />}
    </section>
  );
}

function AdminOverview({ orders }) {
  const latestOrders = orders.slice(0, 6);
  const tableGroups = tableSerials
    .map((table) => ({
      ...table,
      orders: orders.filter((order) => order.tableSerial === table.serial),
    }))
    .filter((table) => table.orders.length)
    .slice(0, 8);

  return (
    <div className="admin-grid">
      <section className="admin-card wide">
        <div className="card-heading">
          <div>
            <p className="eyebrow">Live Process</p>
            <h2>What happens after ordering?</h2>
          </div>
        </div>
        <div className="process-lane">
          {orderStages.map((stage) => (
            <div className="process-node" key={stage}>
              <span />
              <strong>{stage}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-card">
        <div className="card-heading">
          <h2>Latest Requests</h2>
        </div>
        <div className="compact-list">
          {latestOrders.length ? (
            latestOrders.map((order) => (
              <div className="compact-row" key={order.id}>
                <span>{order.tableSeat}</span>
                <div>
                  <strong>{order.id}</strong>
                  <small>{order.orderStatus} - {order.paymentStatus}</small>
                </div>
                <b>{formatCurrency(order.bill.total)}</b>
              </div>
            ))
          ) : (
            <p className="muted">No orders yet. Place a customer order to see it here.</p>
          )}
        </div>
      </section>

      <section className="admin-card">
        <div className="card-heading">
          <h2>Table-wise Orders</h2>
        </div>
        <div className="compact-list">
          {tableGroups.length ? (
            tableGroups.map((table) => (
              <div className="compact-row" key={table.serial}>
                <span>{table.seat}</span>
                <div>
                  <strong>{table.serial}</strong>
                  <small>{table.orders.length} order(s)</small>
                </div>
                <b>{formatCurrency(table.orders.reduce((sum, order) => sum + order.bill.total, 0))}</b>
              </div>
            ))
          ) : (
            <p className="muted">Table usage appears after orders are placed.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function OrdersBoard({ orders, patchOrder }) {
  return (
    <div className="order-board">
      {orders.length ? (
        orders.map((order) => <OrderCard order={order} key={order.id} patchOrder={patchOrder} />)
      ) : (
        <EmptyState title="No incoming orders" text="Customer orders will appear in this board." />
      )}
    </div>
  );
}

function BillingBoard({ orders, patchOrder }) {
  return (
    <div className="admin-grid">
      {orders.length ? (
        orders.map((order) => (
          <article className="admin-card billing-card" key={order.id}>
            <div className="card-heading">
              <div>
                <span className="panel-label">{order.tableSerial}</span>
                <h2>{order.id}</h2>
              </div>
              <StatusBadge value={order.paymentStatus} />
            </div>
            <BillDetails order={order} />
            <PaymentReceipt order={order} />
            <OrderStatusSummary order={order} />
            <div className="action-row">
              <button
                className="btn mini"
                onClick={() =>
                  patchOrder(
                    order.id,
                    {
                      billingStatus: "Invoice checked",
                      orderStatus: "Billing review",
                      adminRequest: updateAdminRequest(order, "Bill checked by billing admin"),
                    },
                    { title: "Billing reviewed", detail: "Billing counter checked table invoice." }
                  )
                }
              >
                {order.billingStatus === "Invoice checked" ? "Bill Checked" : "Check Bill"}
              </button>
              <button
                className="btn mini"
                onClick={() => {
                  const confirmedAt = new Date().toISOString();
                  patchOrder(
                    order.id,
                    {
                      paymentStatus: "Paid",
                      billingStatus: "Payment confirmed",
                      orderStatus: order.kitchenStatus === "Served" ? "Closed" : order.orderStatus,
                      adminRequest: updateAdminRequest(order, "Payment confirmed by billing admin"),
                      payment: {
                        ...(order.payment || {}),
                        method: order.paymentMethod,
                        status: "Paid",
                        billingStatus: "Payment confirmed",
                        paidAt: order.payment?.paidAt || confirmedAt,
                        summary: `${order.paymentMethod} payment confirmed at billing counter.`,
                      },
                    },
                    { title: "Payment confirmed", detail: `${order.paymentMethod} payment marked as paid.` }
                  );
                }}
              >
                {order.paymentStatus === "Paid" ? "Payment Paid" : "Confirm Payment"}
              </button>
              <button className="btn mini" type="button" onClick={() => downloadInvoicePdf(order)}>
                Download PDF
              </button>
              <button
                className="btn mini danger"
                onClick={() =>
                  patchOrder(
                    order.id,
                    {
                      billingStatus: "Closed",
                      orderStatus: "Closed",
                      kitchenStatus: "Served",
                      adminRequest: updateAdminRequest(order, "Order closed by billing admin"),
                    },
                    { title: "Order closed", detail: "Billing counter closed the order." }
                  )
                }
              >
                {order.orderStatus === "Closed" ? "Closed" : "Close"}
              </button>
            </div>
          </article>
        ))
      ) : (
        <EmptyState title="No billing records" text="Invoices are generated after the customer places orders." />
      )}
    </div>
  );
}

function OrderStatusSummary({ order }) {
  return (
    <div className="order-meta action-status-row" aria-label="Current admin action status">
      <span>Order: {order.orderStatus}</span>
      <span>Billing: {order.billingStatus}</span>
      <span>Kitchen: {order.kitchenStatus}</span>
      <span>Request: {order.adminRequest?.status || "Sent to admin"}</span>
    </div>
  );
}

function KitchenBoard({ orders, patchOrder }) {
  return (
    <div className="kitchen-columns">
      {["Queued", "Accepted", "Preparing", "Ready", "Served"].map((status) => {
        const statusOrders = orders.filter((order) => order.kitchenStatus === status);
        return (
          <section className="kitchen-column" key={status}>
            <h2>{status}</h2>
            {statusOrders.length ? (
              statusOrders.map((order) => (
                <article className="kitchen-ticket" key={order.id}>
                  <span>{order.tableSerial}</span>
                  <h3>{order.tableSeat} - {order.id}</h3>
                  <ul>
                    {order.items.map((item) => (
                      <li key={item.id}>
                        {item.quantity} x {item.name}
                      </li>
                    ))}
                  </ul>
                  <KitchenActions order={order} patchOrder={patchOrder} />
                </article>
              ))
            ) : (
              <p className="muted">No tickets.</p>
            )}
          </section>
        );
      })}
    </div>
  );
}

function KitchenActions({ order, patchOrder }) {
  const transitions = {
    Queued: ["Accepted", "Kitchen accepted"],
    Accepted: ["Preparing", "Preparation started"],
    Preparing: ["Ready", "Food ready"],
    Ready: ["Served", "Order served"],
  };

  const next = transitions[order.kitchenStatus];
  if (!next) {
    return <StatusBadge value="Served" />;
  }

  const [nextStatus, title] = next;

  return (
    <button
      className="btn mini"
      onClick={() =>
        patchOrder(
          order.id,
          {
            kitchenStatus: nextStatus,
            orderStatus: nextStatus === "Served" && order.paymentStatus === "Paid" ? "Closed" : nextStatus,
            adminRequest: updateAdminRequest(order, `${nextStatus} by kitchen admin`),
          },
          {
            title,
            detail: `Kitchen status moved from ${order.kitchenStatus} to ${nextStatus}.`,
          }
        )
      }
    >
      Mark {nextStatus}
    </button>
  );
}

function TableManagement({ orders }) {
  const activeBySerial = orders.reduce((map, order) => {
    if (order.orderStatus !== "Closed") {
      map[order.tableSerial] = (map[order.tableSerial] || 0) + 1;
    }
    return map;
  }, {});

  return (
    <section className="serial-section admin-card">
      <div className="section-heading">
        <p className="eyebrow">Allocated Serial Registry</p>
        <h2>50 tables available for customer ordering.</h2>
      </div>
      <div className="serial-grid">
        {tableSerials.map((table) => (
          <div className={activeBySerial[table.serial] ? "serial-card active" : "serial-card"} key={table.serial}>
            <strong>{table.serial}</strong>
            <span>Table {table.id} - Zone {table.zone}</span>
            <small>Capacity {table.capacity} - {activeBySerial[table.serial] || 0} active order(s)</small>
          </div>
        ))}
      </div>
    </section>
  );
}

function OrderCard({ order, patchOrder }) {
  return (
    <article className="order-card-admin">
      <div className="card-heading">
        <div>
          <span className="panel-label">{order.tableSerial}</span>
          <h2>{order.tableSeat} - {order.id}</h2>
        </div>
        <StatusBadge value={order.orderStatus} />
      </div>

      <div className="order-meta">
        <span>Payment: {order.paymentMethod}</span>
        <span>{order.paymentStatus}</span>
        <span>Kitchen: {order.kitchenStatus}</span>
        <span>Billing: {order.billingStatus}</span>
        <span>Request: {order.adminRequest?.status || "Sent to admin"}</span>
      </div>

      <ul className="items-list">
        {order.items.map((item) => (
          <li key={item.id}>
            <span>{item.quantity} x {item.name}</span>
            <strong>{formatCurrency(item.price * item.quantity)}</strong>
          </li>
        ))}
      </ul>

      <BillDetails order={order} />
      <PaymentReceipt order={order} />

      <div className="timeline">
        {order.timeline.map((item, index) => (
          <div className="timeline-row" key={`${item.title}-${index}`}>
            <span />
            <div>
              <strong>{item.title}</strong>
              <small>{item.detail}</small>
              <em>{item.time}</em>
            </div>
          </div>
        ))}
      </div>

      <div className="action-row">
        <button
          className="btn mini"
          onClick={() =>
            patchOrder(
              order.id,
              {
                billingStatus: "Invoice checked",
                orderStatus: "Billing review",
                adminRequest: updateAdminRequest(order, "Bill checked by billing admin"),
              },
              { title: "Invoice checked", detail: "Billing counter reviewed the generated bill." }
            )
          }
        >
          Billing Check
        </button>
        <button
          className="btn mini"
          onClick={() =>
            patchOrder(
              order.id,
              {
                kitchenStatus: "Accepted",
                orderStatus: "Kitchen accepted",
                adminRequest: updateAdminRequest(order, "Kitchen accepted by admin"),
              },
              { title: "Kitchen accepted", detail: "Kitchen counter accepted the order request." }
            )
          }
        >
          Accept Kitchen
        </button>
        <button className="btn mini" type="button" onClick={() => downloadInvoicePdf(order)}>
          Download PDF
        </button>
      </div>
    </article>
  );
}

function PaymentReceipt({ order }) {
  const payment = order.payment || {};
  const invoiceId = order.invoice?.id || order.id;
  const transactionRef = payment.transactionRef || "Not available";
  const paidAt = payment.paidAt ? new Date(payment.paidAt).toLocaleString("en-IN") : "Pending";

  return (
    <div className="payment-receipt">
      <div>
        <span>Invoice</span>
        <strong>{invoiceId}</strong>
      </div>
      <div>
        <span>Transaction</span>
        <strong>{transactionRef}</strong>
      </div>
      <div>
        <span>Paid at</span>
        <strong>{paidAt}</strong>
      </div>
      <div>
        <span>Admin request</span>
        <strong>{order.adminRequest?.status || "Sent to admin"}</strong>
      </div>
      <p>{payment.summary || order.billingStatus}</p>
    </div>
  );
}

function BillDetails({ order }) {
  return (
    <div className="bill-box">
      <BillLine label="Subtotal" value={formatCurrency(order.bill.subtotal)} />
      <BillLine label="Service charge" value={formatCurrency(order.bill.serviceCharge)} />
      <BillLine label="GST" value={formatCurrency(order.bill.gst)} />
      <BillLine label="Grand Total" value={formatCurrency(order.bill.total)} strong />
    </div>
  );
}

function BillLine({ label, value, strong }) {
  return (
    <div className={strong ? "bill-line total" : "bill-line"}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function MenuStat({ value, label }) {
  return (
    <div className="menu-stat">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function TableSerialGrid({ compact = false }) {
  const serials = compact ? tableSerials.slice(0, 20) : tableSerials;

  return (
    <>
      <div className="serial-grid">
        {serials.map((table) => (
          <div className="serial-card" key={table.serial}>
            <strong>{table.serial}</strong>
            <span>Table {table.id} - Zone {table.zone}</span>
            <small>Seat {table.seat} - Capacity {table.capacity}</small>
          </div>
        ))}
      </div>
      {compact && <p className="muted center-text">Admin dashboard shows the complete 50-table registry.</p>}
    </>
  );
}

function AccessGate({ setPage, label }) {
  return (
    <section className="access-gate section-3d">
      <div className="glass-panel center">
        <p className="eyebrow">Login required</p>
        <h1>{label}</h1>
        <button className="btn primary" onClick={() => setPage("login")}>
          Go to Login
        </button>
      </div>
    </section>
  );
}

function EmptyState({ title, text }) {
  return (
    <div className="empty-state">
      <span />
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}

function Metric({ value, label }) {
  return (
    <div className="metric-card">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function StatusBadge({ value }) {
  return <span className={`status-badge ${String(value).toLowerCase().replaceAll(" ", "-")}`}>{value}</span>;
}

function BackgroundOrbs() {
  return (
    <div className="background-orbs" aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  );
}

function CustomCursor() {
  useEffect(() => {
    const cursor = document.querySelector(".cursor-orb");
    const ring = document.querySelector(".cursor-ring");
    if (!cursor || !ring) return;

    const moveCursor = (event) => {
      cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      ring.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
    };

    window.addEventListener("pointermove", moveCursor);
    return () => window.removeEventListener("pointermove", moveCursor);
  }, []);

  return (
    <>
      <div className="cursor-orb" />
      <div className="cursor-ring" />
    </>
  );
}

export default App;
