import styles from './DateRangeSelector.module.css';

const DateRangeSelector = ({ startDate, endDate, minDate, maxDate, onStartDateChange, onEndDateChange, onReset }) => {
  // Convert Date objects to YYYY-MM-DD format for input
  const formatDateForInput = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleStartDateChange = (e) => {
    const newDate = e.target.value ? new Date(e.target.value) : null;
    onStartDateChange(newDate);
  };

  const handleEndDateChange = (e) => {
    const newDate = e.target.value ? new Date(e.target.value) : null;
    onEndDateChange(newDate);
  };

  return (
    <div className={styles.container}>
      <div className={styles.label}>Filter by Date Range:</div>
      <div className={styles.inputs}>
        <div className={styles.inputGroup}>
          <label htmlFor="start-date" className={styles.inputLabel}>From</label>
          <input
            id="start-date"
            type="date"
            className={styles.dateInput}
            value={formatDateForInput(startDate)}
            min={formatDateForInput(minDate)}
            max={formatDateForInput(endDate || maxDate)}
            onChange={handleStartDateChange}
          />
        </div>
        <div className={styles.inputGroup}>
          <label htmlFor="end-date" className={styles.inputLabel}>To</label>
          <input
            id="end-date"
            type="date"
            className={styles.dateInput}
            value={formatDateForInput(endDate)}
            min={formatDateForInput(startDate || minDate)}
            max={formatDateForInput(maxDate)}
            onChange={handleEndDateChange}
          />
        </div>
        <button
          type="button"
          className={styles.resetButton}
          onClick={onReset}
          disabled={!startDate && !endDate}
        >
          Reset
        </button>
      </div>
    </div>
  );
};

export default DateRangeSelector;

