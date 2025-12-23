import { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { formatCurrency, formatDate } from "../utils/dataTransformers";
import styles from "./EquityCurveChart.module.css";

const EquityCurveChart = ({ data, benchmarkData }) => {
  const chartData = useMemo(() => {
    return data.map((point, index) => ({
      date: formatDate(point.date),
      portfolio: point.nav,
      benchmark:
        benchmarkData && benchmarkData[index] ? benchmarkData[index].nav : null,
    }));
  }, [data, benchmarkData]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const portfolioPoint = payload.find((p) => p.dataKey === "portfolio");
      const benchmarkPoint = payload.find((p) => p.dataKey === "benchmark");

      return (
        <div className={styles.tooltip}>
          <p className={styles.tooltipLabel}>{label}</p>
          {portfolioPoint && (
            <p className={styles.tooltipValue}>
              Portfolio: {formatCurrency(portfolioPoint.value)}
            </p>
          )}
          {benchmarkPoint && (
            <p className={styles.tooltipValue}>
              Benchmark: {formatCurrency(benchmarkPoint.value)}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Equity Curve</h2>
      <div className={styles.chartWrapper}>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart
            data={chartData}
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="date"
              stroke="#6b7280"
              tick={{ fill: "#6b7280", fontSize: 12 }}
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis
              stroke="#6b7280"
              tick={{ fill: "#6b7280", fontSize: 12 }}
              tickFormatter={(value) => formatCurrency(value)}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ paddingTop: "20px" }} iconType="line" />
            <Line
              type="monotone"
              dataKey="portfolio"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={false}
              name="Focused (Portfolio)"
              animationDuration={1000}
            />
            <Line
              type="monotone"
              dataKey="benchmark"
              stroke="#16a34a"
              strokeWidth={2}
              dot={false}
              name="NIFTY50 (Synthetic)"
              animationDuration={1000}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default EquityCurveChart;

