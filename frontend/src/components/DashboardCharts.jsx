import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

const COLOR_HEX = {
  White: "#d9e2ec",
  Red: "#e45757",
  Yellow: "#f2bf44",
  Black: "#243447"
};

export function DashboardCharts({ stockByProduct, stockByColor }) {
  const topProducts = stockByProduct.slice(0, 8);

  return (
    <div className="chart-grid">
      <div className="panel chart-panel">
        <div className="section-heading">
          <div>
            <h3>Stock by Product</h3>
            <p>Top available SKUs across product and color combinations</p>
          </div>
        </div>
        <div className="chart-shell">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topProducts} layout="vertical" margin={{ left: 10, right: 10 }}>
              <XAxis type="number" />
              <YAxis type="category" width={130} dataKey="productName" tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="stock" fill="#d2693c" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel chart-panel">
        <div className="section-heading">
          <div>
            <h3>Stock by Color</h3>
            <p>Quick color-wise visibility for planning and dispatch</p>
          </div>
        </div>
        <div className="chart-shell">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={stockByColor}
                dataKey="stock"
                nameKey="color"
                innerRadius={65}
                outerRadius={100}
                paddingAngle={4}
              >
                {stockByColor.map((entry) => (
                  <Cell key={entry.color} fill={COLOR_HEX[entry.color] ?? "#8884d8"} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
