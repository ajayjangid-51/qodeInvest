import { formatPercentage, getReturnColorClass } from "../utils/dataTransformers";
import styles from "./ReturnsTable.module.css";

// Expected row shape:
// { name, ytd, d1, w1, m1, m3, m6, y1, y3, y5, si, dd, maxdd }
const columns = [
  { key: "name", label: "Name", isNumeric: false },
  { key: "ytd", label: "YTD", isNumeric: true },
  { key: "d1", label: "1D", isNumeric: true },
  { key: "w1", label: "1W", isNumeric: true },
  { key: "m1", label: "1M", isNumeric: true },
  { key: "m3", label: "3M", isNumeric: true },
  { key: "m6", label: "6M", isNumeric: true },
  { key: "y1", label: "1Y", isNumeric: true },
  { key: "y3", label: "3Y", isNumeric: true },
  { key: "y5", label: "5Y", isNumeric: true },
  { key: "si", label: "SI", isNumeric: true },
  { key: "dd", label: "DD", isNumeric: true },
  { key: "maxdd", label: "MAXDD", isNumeric: true },
];

const ReturnsTable = ({ rows }) => {
  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <h2 className={styles.title}>Trailing Returns</h2>
        <span className={styles.note}>
          Note: Returns above 1 year are annualised.
        </span>
      </div>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={styles.headerCell}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className={styles.row}>
                {columns.map((col) => {
                  if (!col.isNumeric) {
                    return (
                      <td key={col.key} className={styles.cell}>
                        {row[col.key]}
                      </td>
                    );
                  }

                  const value = row[col.key] ?? 0;
                  const formatted = formatPercentage(value);
                  const colorClass = styles[getReturnColorClass(value)];

                  return (
                    <td
                      key={col.key}
                      className={`${styles.cell} ${colorClass}`}
                    >
                      {formatted}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ReturnsTable;

