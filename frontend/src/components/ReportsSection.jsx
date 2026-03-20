import { useMemo, useState } from "react";

const initialFilters = {
  month: "",
  year: new Date().getFullYear().toString(),
  from: "",
  to: ""
};

export function ReportsSection({ rows, onFilter, onExport, busy }) {
  const [filters, setFilters] = useState(initialFilters);

  const monthOptions = useMemo(
    () => [
      { value: "1", label: "January" },
      { value: "2", label: "February" },
      { value: "3", label: "March" },
      { value: "4", label: "April" },
      { value: "5", label: "May" },
      { value: "6", label: "June" },
      { value: "7", label: "July" },
      { value: "8", label: "August" },
      { value: "9", label: "September" },
      { value: "10", label: "October" },
      { value: "11", label: "November" },
      { value: "12", label: "December" }
    ],
    []
  );

  function handleChange(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  }

  function handleApply(event) {
    event.preventDefault();
    onFilter(filters);
  }

  function handleReset() {
    setFilters(initialFilters);
    onFilter(initialFilters);
  }

  return (
    <section className="panel">
      <div className="section-heading">
        <div>
          <h3>Reports & Export</h3>
          <p>Filter production and delivery balance by month, year, or a custom date range</p>
        </div>
        <button className="ghost-button" type="button" onClick={() => onExport(filters)} disabled={busy}>
          {busy ? "Exporting..." : "Export CSV"}
        </button>
      </div>

      <form className="report-filters" onSubmit={handleApply}>
        <label>
          <span>Month</span>
          <select name="month" value={filters.month} onChange={handleChange}>
            <option value="">All</option>
            {monthOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Year</span>
          <input name="year" type="number" value={filters.year} onChange={handleChange} />
        </label>

        <label>
          <span>From</span>
          <input name="from" type="date" value={filters.from} onChange={handleChange} />
        </label>

        <label>
          <span>To</span>
          <input name="to" type="date" value={filters.to} onChange={handleChange} />
        </label>

        <button className="primary-button" type="submit">Apply filters</button>
        <button className="ghost-button" type="button" onClick={handleReset}>Reset</button>
      </form>

      <div className="table-shell">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Product</th>
              <th>Color</th>
              <th>Produced</th>
              <th>Delivered</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.date}-${row.product}-${row.color}`}>
                <td>{row.date}</td>
                <td>{row.product}</td>
                <td>{row.color}</td>
                <td>{row.produced}</td>
                <td>{row.delivered}</td>
                <td>{row.balance}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
