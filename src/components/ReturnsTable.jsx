import { transformTrailingReturnsForTable, getReturnColorClass } from '../utils/dataTransformers';
import styles from './ReturnsTable.module.css';

const ReturnsTable = ({ returns }) => {
  const tableData = transformTrailingReturnsForTable(returns);

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Trailing Returns</h2>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.headerCell}>Period</th>
              <th className={styles.headerCell}>Return</th>
            </tr>
          </thead>
          <tbody>
            {tableData.map((row) => (
              <tr key={row.period} className={styles.row}>
                <td className={styles.cell}>{row.period}</td>
                <td className={`${styles.cell} ${styles[getReturnColorClass(row.value)]}`}>
                  {row.formatted}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ReturnsTable;

