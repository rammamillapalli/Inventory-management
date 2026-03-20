import { useEffect, useState } from "react";
import { AuditLog } from "./components/AuditLog";
import { DashboardCharts } from "./components/DashboardCharts";
import { LoginForm } from "./components/LoginForm";
import { ReportsSection } from "./components/ReportsSection";
import { StatCard } from "./components/StatCard";
import { TransactionForm } from "./components/TransactionForm";
import { TransactionsTable } from "./components/TransactionsTable";
import { api, clearSession, getStoredToken, getStoredUser, persistSession } from "./utils/api";
import "./styles/app.css";

const defaultDashboard = {
  summary: {
    totalProduced: 0,
    totalDelivered: 0,
    currentStock: 0,
    skuCount: 0
  },
  stockByProduct: [],
  stockByColor: [],
  lowStock: []
};

export default function App() {
  const [catalog, setCatalog] = useState({ products: [], colors: [] });
  const [dashboard, setDashboard] = useState(defaultDashboard);
  const [transactions, setTransactions] = useState([]);
  const [reportRows, setReportRows] = useState([]);
  const [auditRows, setAuditRows] = useState([]);
  const [reportFilters, setReportFilters] = useState({
    month: "",
    year: new Date().getFullYear().toString(),
    from: "",
    to: ""
  });
  const [lowStockThreshold, setLowStockThreshold] = useState(500);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(Boolean(getStoredToken()));
  const [loginBusy, setLoginBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [user, setUser] = useState(getStoredUser());

  async function loadData(filters = reportFilters, threshold = lowStockThreshold) {
    setLoading(true);

    try {
      const [catalogData, dashboardData, transactionData, reportData, auditData] = await Promise.all([
        api.getCatalog(),
        api.getDashboard(threshold),
        api.getTransactions(),
        api.getReports(filters),
        api.getAuditLog()
      ]);

      setCatalog(catalogData);
      setDashboard(dashboardData);
      setTransactions(transactionData);
      setReportRows(reportData);
      setAuditRows(auditData);
    } catch (error) {
      if (error.message.includes("session") || error.message.includes("Authentication")) {
        clearSession();
        setUser(null);
      }
      setStatus({ type: "error", message: error.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!getStoredToken()) {
      return;
    }

    api
      .getMe()
      .then((response) => {
        setUser(response.user);
        return loadData();
      })
      .catch(() => {
        clearSession();
        setUser(null);
        setLoading(false);
      });
  }, []);

  async function handleLogin(form) {
    setLoginBusy(true);
    setStatus({ type: "", message: "" });

    try {
      const result = await api.login(form);
      persistSession(result.token, result.user);
      setUser(result.user);
      await loadData();
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    } finally {
      setLoginBusy(false);
    }
  }

  function handleLogout() {
    clearSession();
    setUser(null);
    setEditingTransaction(null);
    setTransactions([]);
    setAuditRows([]);
    setReportRows([]);
    setDashboard(defaultDashboard);
    setStatus({ type: "success", message: "You have been signed out." });
  }

  async function handleSaveTransaction(form) {
    try {
      if (editingTransaction?.id && editingTransaction.type === form.type) {
        await api.updateTransaction(editingTransaction.id, form);
        setStatus({ type: "success", message: "Entry updated successfully." });
        setEditingTransaction(null);
      } else {
        await api.createTransaction(form);
        setStatus({ type: "success", message: "Entry saved successfully." });
      }

      await loadData();
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    }
  }

  async function handleDeleteTransaction(id) {
    try {
      await api.deleteTransaction(id);
      if (editingTransaction?.id === id) {
        setEditingTransaction(null);
      }
      setStatus({ type: "success", message: "Entry deleted successfully." });
      await loadData();
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    }
  }

  async function handleFilterReports(filters) {
    setReportFilters(filters);

    try {
      const rows = await api.getReports(filters);
      setReportRows(rows);
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    }
  }

  async function handleExportReports(filters) {
    setExportBusy(true);

    try {
      const csv = await api.exportReports(filters);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "inventory-report.csv";
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    } finally {
      setExportBusy(false);
    }
  }

  async function handleThresholdChange(event) {
    const nextThreshold = Number(event.target.value || 0);
    setLowStockThreshold(nextThreshold);

    try {
      const nextDashboard = await api.getDashboard(nextThreshold);
      setDashboard(nextDashboard);
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    }
  }

  if (!user) {
    return <LoginForm onSubmit={handleLogin} busy={loginBusy} error={status.type === "error" ? status.message : ""} />;
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="hero__copy">
          <span className="eyebrow">Manufacturing Inventory Control</span>
          <h1>Raghu Ramayya Industries</h1>
          <p>
            Track daily production, dispatches, and live stock for pavers, tiles, kerbs, and
            drain sassur in one secure shared operations dashboard.
          </p>
        </div>
        <div className="hero__panel">
          <div className="user-chip">
            <strong>{user.fullName}</strong>
            <span>{user.email}</span>
          </div>
          <label>
            <span>Low stock threshold</span>
            <input min="0" type="number" value={lowStockThreshold} onChange={handleThresholdChange} />
          </label>
          <button className="ghost-button" type="button" onClick={handleLogout}>Sign out</button>
        </div>
      </header>

      {status.message ? <div className={`banner banner--${status.type}`}>{status.message}</div> : null}

      <section className="stats-grid">
        <StatCard label="Total Produced" value={dashboard.summary.totalProduced} tone="warm" />
        <StatCard label="Total Delivered" value={dashboard.summary.totalDelivered} tone="dark" />
        <StatCard label="Current Stock" value={dashboard.summary.currentStock} tone="gold" />
        <StatCard label="Tracked SKUs" value={dashboard.summary.skuCount} />
      </section>

      <section className="forms-grid">
        <TransactionForm
          title="Daily Production Entry"
          type="production"
          products={catalog.products}
          colors={catalog.colors}
          onSubmit={handleSaveTransaction}
          editingTransaction={editingTransaction}
          onCancelEdit={() => setEditingTransaction(null)}
        />
        <TransactionForm
          title="Daily Delivery Entry"
          type="delivery"
          products={catalog.products}
          colors={catalog.colors}
          onSubmit={handleSaveTransaction}
          editingTransaction={editingTransaction}
          onCancelEdit={() => setEditingTransaction(null)}
        />
      </section>

      <DashboardCharts stockByProduct={dashboard.stockByProduct} stockByColor={dashboard.stockByColor} />

      <section className="panel">
        <div className="section-heading">
          <div>
            <h3>Low Stock Alerts</h3>
            <p>Items needing production attention based on the selected threshold</p>
          </div>
        </div>
        <div className="alert-grid">
          {dashboard.lowStock.length ? (
            dashboard.lowStock.map((item) => (
              <div className="alert-card" key={`${item.productId}-${item.color}`}>
                <strong>{item.productName}</strong>
                <span>{item.color}</span>
                <b>{item.stock} in stock</b>
              </div>
            ))
          ) : (
            <div className="empty-state">No low-stock items at this threshold.</div>
          )}
        </div>
      </section>

      <ReportsSection rows={reportRows} onFilter={handleFilterReports} onExport={handleExportReports} busy={exportBusy} />

      <TransactionsTable transactions={transactions} onEdit={setEditingTransaction} onDelete={handleDeleteTransaction} />

      <AuditLog rows={auditRows} />

      {loading ? <div className="loading">Loading inventory data...</div> : null}
    </div>
  );
}
