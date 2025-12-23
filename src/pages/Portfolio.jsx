import { useState, useEffect, useCallback } from "react";
import { parseExcelFile, calculateTrailingReturns } from "../utils/excelParser";
import {
	formatCurrency,
	formatDate,
	formatPercentage,
} from "../utils/dataTransformers";
import ReturnsTable from "../components/ReturnsTable";
import EquityCurveChart from "../components/EquityCurveChart";
import DrawdownChart from "../components/DrawdownChart";
import DateRangeSelector from "../components/DateRangeSelector";
import styles from "./Portfolio.module.css";

const Portfolio = () => {
	const [portfolioData, setPortfolioData] = useState([]);
	const [trailingReturns, setTrailingReturns] = useState(
		calculateTrailingReturns([])
	);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [startDate, setStartDate] = useState(null);
	const [endDate, setEndDate] = useState(null);

	const loadPortfolioData = useCallback(async () => {
		try {
			setLoading(true);
			setError(null);

			// Load Excel file from public directory
			const data = await parseExcelFile(
				"/React Assignment Historical NAV Report.xlsx"
			);
			setPortfolioData(data);
			setTrailingReturns(calculateTrailingReturns(data));
		} catch (err) {
			console.error("Error loading portfolio data:", err);
			setError(
				err instanceof Error ? err.message : "Failed to load portfolio data"
			);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		loadPortfolioData();
	}, [loadPortfolioData]);

	if (loading) {
		return (
			<div className={styles.container}>
				<div className={styles.loadingContainer}>
					<div className={styles.spinner}></div>
					<p className={styles.loadingText}>Loading portfolio data...</p>
				</div>
			</div>
		);
	}

	if (error) {
		return (
			<div className={styles.container}>
				<div className={styles.errorContainer}>
					<h2 className={styles.errorTitle}>Error Loading Data</h2>
					<p className={styles.errorMessage}>{error}</p>
					<p className={styles.errorHint}>
						Please ensure the Excel file is located at:{" "}
						<code>/React Assignment Historical NAV Report.xlsx</code>
					</p>
				</div>
			</div>
		);
	}

	if (portfolioData.length === 0) {
		return (
			<div className={styles.container}>
				<div className={styles.emptyContainer}>
					<h2 className={styles.emptyTitle}>No Data Available</h2>
					<p className={styles.emptyMessage}>
						No portfolio data found in the Excel file.
					</p>
				</div>
			</div>
		);
	}

	// Get min and max dates from portfolio data
	const minDate = portfolioData.length > 0 ? portfolioData[0].date : null;
	const maxDate =
		portfolioData.length > 0
			? portfolioData[portfolioData.length - 1].date
			: null;

	const handleStartDateChange = (date) => {
		setStartDate(date);
		// If start date is after end date, clear end date
		if (date && endDate && date > endDate) {
			setEndDate(null);
		}
	};

	const handleEndDateChange = (date) => {
		setEndDate(date);
		// If end date is before start date, clear start date
		if (date && startDate && date < startDate) {
			setStartDate(null);
		}
	};

	const handleResetDateRange = () => {
		setStartDate(null);
		setEndDate(null);
	};

	// Filter data based on date range (no hooks so it can be after conditional returns)
	const filteredData =
		!startDate && !endDate
			? portfolioData
			: portfolioData.filter((point) => {
					const pointDate = point.date.getTime();
					const start = startDate ? startDate.getTime() : 0;
					const end = endDate ? endDate.getTime() : Date.now();

					return pointDate >= start && pointDate <= end;
			  });

	const latestPoint = portfolioData[portfolioData.length - 1];
	const latestNav = formatCurrency(latestPoint.nav);
	const latestDate = formatDate(latestPoint.date);
	const ytd = formatPercentage(trailingReturns.ytd);

	return (
		<div className={styles.container}>
			<div className={styles.content}>
				<header className={styles.header}>
					<h1 className={styles.title}>Portfolio Performance</h1>
					<p className={styles.subtitle}>
						Comprehensive analysis of portfolio returns and risk metrics
					</p>
					<div className={styles.actions}>
						<button
							type="button"
							className={styles.refreshButton}
							onClick={loadPortfolioData}
						>
							Refresh Data
						</button>
						<a
							className={styles.downloadLink}
							href="/React Assignment Historical NAV Report.xlsx"
							download
						>
							Download Excel
						</a>
					</div>
				</header>

				<section className={styles.statsGrid}>
					<div className={styles.statCard}>
						<p className={styles.statLabel}>Latest NAV</p>
						<p className={styles.statValue}>{latestNav}</p>
						<p className={styles.statSub}>{latestDate}</p>
					</div>
					<div className={styles.statCard}>
						<p className={styles.statLabel}>YTD Return</p>
						<p
							className={`${styles.statValue} ${
								trailingReturns.ytd >= 0 ? styles.positive : styles.negative
							}`}
						>
							{ytd}
						</p>
						<p className={styles.statSub}>Year to Date</p>
					</div>
					<div className={styles.statCard}>
						<p className={styles.statLabel}>Data Points</p>
						<p className={styles.statValue}>{portfolioData.length}</p>
						<p className={styles.statSub}>Records loaded</p>
					</div>
				</section>

				<div className={styles.dashboard}>
					<ReturnsTable returns={trailingReturns} />

					<DateRangeSelector
						startDate={startDate}
						endDate={endDate}
						minDate={minDate}
						maxDate={maxDate}
						onStartDateChange={handleStartDateChange}
						onEndDateChange={handleEndDateChange}
						onReset={handleResetDateRange}
					/>

					<EquityCurveChart data={filteredData} />
					<DrawdownChart data={filteredData} />
				</div>
			</div>
		</div>
	);
};

export default Portfolio;
