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
	const [portfolioReturns, setPortfolioReturns] = useState(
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
			setPortfolioReturns(calculateTrailingReturns(data));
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

	// Build synthetic benchmark series based on portfolio NAVs
	const benchmarkSeries = portfolioData.map((point, index) => {
		const baseScale = 0.9; // Start slightly below portfolio
		const smoothFactor = 1 + 0.05 * Math.sin(index / 50); // Gentle oscillation
		const nav = point.nav * baseScale * smoothFactor;
		return { ...point, nav };
	});

	// Helper to add drawdown to a series
	const addDrawdowns = (series) => {
		if (!series.length) return [];
		let peak = series[0].nav;
		return series.map((p) => {
			if (p.nav > peak) peak = p.nav;
			const drawdown = peak ? ((p.nav - peak) / peak) * 100 : 0;
			return { ...p, drawdown };
		});
	};

	const portfolioSeries = addDrawdowns(portfolioData);
	const benchmarkSeriesWithDD = addDrawdowns(benchmarkSeries);

	// Filter data based on date range (no hooks so it can be after conditional returns)
	const filteredPortfolio =
		!startDate && !endDate
			? portfolioSeries
			: portfolioSeries.filter((point) => {
					const pointDate = point.date.getTime();
					const start = startDate ? startDate.getTime() : 0;
					const end = endDate ? endDate.getTime() : Date.now();

					return pointDate >= start && pointDate <= end;
			  });

	const filteredBenchmark =
		!startDate && !endDate
			? benchmarkSeriesWithDD
			: benchmarkSeriesWithDD.filter((point) => {
					const pointDate = point.date.getTime();
					const start = startDate ? startDate.getTime() : 0;
					const end = endDate ? endDate.getTime() : Date.now();

					return pointDate >= start && pointDate <= end;
			  });

	// Build extended trailing rows for table
	const buildTrailingRow = (name, series, trailing) => {
		if (!series.length) {
			return {
				name,
				ytd: 0,
				d1: 0,
				w1: 0,
				m1: 0,
				m3: 0,
				m6: 0,
				y1: 0,
				y3: 0,
				y5: 0,
				si: 0,
				dd: 0,
				maxdd: 0,
			};
		}

		const latest = series[series.length - 1];
		const prev = series[series.length - 2] || latest;

		const oneDay =
			series.length > 1 ? ((latest.nav - prev.nav) / prev.nav) * 100 : 0;

		const getReturnDays = (daysAgo) => {
			const target = new Date(latest.date);
			target.setDate(target.getDate() - daysAgo);
			const targetData =
				series.find((d) => d.date.getTime() >= target.getTime()) || series[0];
			if (!targetData || !targetData.nav) return 0;
			return ((latest.nav - targetData.nav) / targetData.nav) * 100;
		};

		const oneWeek = getReturnDays(7);
		const sinceInception = ((latest.nav - series[0].nav) / series[0].nav) * 100;
		const dd = latest.drawdown || 0;
		const maxdd = series.reduce(
			(min, p) => (p.drawdown !== undefined ? Math.min(min, p.drawdown) : min),
			0
		);

		return {
			name,
			ytd: trailing.ytd,
			d1: oneDay,
			w1: oneWeek,
			m1: trailing["1m"],
			m3: trailing["3m"],
			m6: trailing["6m"],
			y1: trailing["1y"],
			y3: trailing["3y"],
			y5: trailing["5y"],
			si: sinceInception,
			dd,
			maxdd,
		};
	};

	const portfolioRow = buildTrailingRow(
		"Focused",
		portfolioSeries,
		portfolioReturns
	);
	const benchmarkReturns = calculateTrailingReturns(benchmarkSeriesWithDD);
	const benchmarkRow = buildTrailingRow(
		"NIFTY50 (Synthetic)",
		benchmarkSeriesWithDD,
		benchmarkReturns
	);

	const [portfolioReturnss, setPortfolioReturnss] = useState(
		calculateTrailingReturns([])
	);

	const latestPoint = portfolioSeries[portfolioSeries.length - 1];
	const latestNav = formatCurrency(latestPoint.nav);
	const latestDate = formatDate(latestPoint.date);
	const ytd = formatPercentage(portfolioReturnss.ytd);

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
					<ReturnsTable rows={[portfolioRow, benchmarkRow]} />

					<DateRangeSelector
						startDate={startDate}
						endDate={endDate}
						minDate={minDate}
						maxDate={maxDate}
						onStartDateChange={handleStartDateChange}
						onEndDateChange={handleEndDateChange}
						onReset={handleResetDateRange}
					/>

					<EquityCurveChart
						data={filteredPortfolio}
						benchmarkData={filteredBenchmark}
					/>
					<DrawdownChart data={filteredPortfolio} />
				</div>
			</div>
		</div>
	);
};

export default Portfolio;
