import * as XLSX from "xlsx";

/**
 * Parses the Excel file and extracts portfolio data
 * @param {string} filePath - Path to the Excel file
 * @returns {Promise<Array>} Array of portfolio data points
 */
export async function parseExcelFile(filePath) {
	try {
		const response = await fetch(filePath);
		if (!response.ok) {
			throw new Error(
				`Failed to fetch Excel file: ${response.status} ${response.statusText}`
			);
		}
		const arrayBuffer = await response.arrayBuffer();
		const workbook = XLSX.read(arrayBuffer, { type: "array" });

		// Get the first sheet
		const sheetName = workbook.SheetNames[0];
		const worksheet = workbook.Sheets[sheetName];

		// Try object format first (with headers as keys) - more reliable if headers exist
		try {
			const objectData = XLSX.utils.sheet_to_json(worksheet, {
				raw: true,
				defval: null,
			});

			if (objectData && objectData.length > 0) {
				const keys = Object.keys(objectData[0]);
				console.log("Excel Column Keys (Object Format):", keys);

				// Find date and NAV keys - prioritize exact matches for "NAV Date" and "NAV (Rs)"
				const dateKey = keys.find(
					(k) =>
						k &&
						typeof k === "string" &&
						(k.toLowerCase() === "nav date" ||
							k.toLowerCase().includes("nav date") ||
							k.toLowerCase().includes("date") ||
							k.toLowerCase().includes("valuation date") ||
							k.toLowerCase().includes("period"))
				);

				const navKey = keys.find(
					(k) =>
						k &&
						typeof k === "string" &&
						k !== dateKey &&
						(k.toLowerCase().includes("nav (rs)") ||
							k.toLowerCase().includes("nav(rs)") ||
							k.toLowerCase() === "nav" ||
							k.toLowerCase().includes("nav") ||
							k.toLowerCase().includes("net asset") ||
							k.toLowerCase().includes("value") ||
							k.toLowerCase().includes("portfolio") ||
							k.toLowerCase().includes("amount") ||
							k.toLowerCase().includes("balance"))
				);

				if (dateKey && navKey) {
					console.log(
						`Using Object Format - Date: "${dateKey}", NAV: "${navKey}"`
					);
					return parseObjectFormatData(objectData, dateKey, navKey);
				}
			}
		} catch (objError) {
			console.log(
				"Object format parsing failed, trying array format:",
				objError
			);
		}

		// Fallback to array format
		const jsonData = XLSX.utils.sheet_to_json(worksheet, {
			header: 1,
			raw: true,
			defval: null,
		});

		if (!jsonData || jsonData.length === 0) {
			throw new Error("Excel file is empty or has no data");
		}

		// Find header row - look for "NAV Date" or "NAV (Rs)" specifically
		// In your Excel, headers are at row 6 (index 5), data starts at row 7 (index 6)
		let headerRow = [];
		let headerRowIndex = 0;
		let dataStartIndex = 1;

		// Look for header row containing "NAV Date" or "NAV (Rs)"
		for (let i = 0; i < Math.min(10, jsonData.length); i++) {
			const row = jsonData[i] || [];
			const rowStr = row
				.map((cell) => String(cell || ""))
				.join(" ")
				.toLowerCase();

			// Check if this row contains "nav date" or "nav (rs)" - these are the actual headers
			if (
				rowStr.includes("nav date") ||
				rowStr.includes("nav (rs)") ||
				(rowStr.includes("nav") && rowStr.includes("date"))
			) {
				headerRow = row;
				headerRowIndex = i;
				dataStartIndex = i + 1;
				break;
			}
		}

		// If we didn't find the specific headers, try the old method
		if (headerRow.length === 0) {
			for (let i = 0; i < Math.min(10, jsonData.length); i++) {
				const row = jsonData[i] || [];
				const hasTextHeaders = row.some(
					(cell) => cell && typeof cell === "string" && cell.trim().length > 0
				);
				if (hasTextHeaders) {
					headerRow = row;
					headerRowIndex = i;
					dataStartIndex = i + 1;
					break;
				}
			}
		}

		// If no header row found, use first row and assume first two columns are date and NAV
		if (headerRow.length === 0) {
			headerRow = jsonData[0] || [];
			dataStartIndex = 1;
		}

		// Debug: Log header row for troubleshooting
		console.log(
			"Excel Header Row:",
			headerRow.map((h, i) => `${i}: "${h}"`).join(", ")
		);

		// More flexible column name matching
		const findColumnIndex = (patterns, excludeIndex) => {
			for (const pattern of patterns) {
				const index = headerRow.findIndex((h, idx) => {
					if (excludeIndex !== undefined && idx === excludeIndex) return false;
					if (!h) return false;
					const headerStr = String(h).toLowerCase().trim();
					return headerStr.includes(pattern.toLowerCase());
				});
				if (index !== -1) return index;
			}
			return -1;
		};

		// Find date column with multiple patterns - prioritize "NAV Date"
		const dateColIndex = findColumnIndex([
			"nav date", // Exact match first
			"date",
			"valuation date",
			"as of",
			"period",
			"time",
			"day",
			"month",
			"year",
			"timestamp",
		]);

		// Find NAV column with multiple patterns - prioritize "NAV (Rs)"
		const navColIndex = findColumnIndex(
			[
				"nav (rs)", // Exact match first
				"nav(rs)",
				"nav",
				"net asset",
				"value",
				"portfolio",
				"amount",
				"balance",
				"total",
				"sum",
				"price",
				"nav per unit",
				"unit price",
			],
			dateColIndex
		);

		// Fallback: if we can't find headers, try to use first two columns
		let finalDateColIndex = dateColIndex;
		let finalNavColIndex = navColIndex;

		if (dateColIndex === -1 || navColIndex === -1) {
			// Try to infer from data types in first few rows
			if (jsonData.length > dataStartIndex) {
				const sampleRows = jsonData.slice(
					dataStartIndex,
					Math.min(dataStartIndex + 10, jsonData.length)
				);

				// Find column that looks like dates (numbers that could be Excel dates or strings)
				if (dateColIndex === -1) {
					for (let col = 0; col < Math.min(headerRow.length, 10); col++) {
						const sampleValues = sampleRows
							.map((row) => row?.[col])
							.filter((v) => v != null);
						const hasDateLikeValues = sampleValues.some((val) => {
							if (typeof val === "number" && val > 40000 && val < 100000)
								return true; // Excel date serial
							if (
								typeof val === "string" &&
								/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(val)
							)
								return true;
							return false;
						});
						if (hasDateLikeValues) {
							finalDateColIndex = col;
							break;
						}
					}
				}

				// Find column that looks like NAV (numeric values)
				if (navColIndex === -1) {
					for (let col = 0; col < Math.min(headerRow.length, 10); col++) {
						if (col === finalDateColIndex) continue;
						const sampleValues = sampleRows
							.map((row) => row?.[col])
							.filter((v) => v != null);
						const hasNumericValues = sampleValues.some((val) => {
							const num =
								typeof val === "number" ? val : parseFloat(String(val));
							return !isNaN(num) && num > 0 && num < 1e15;
						});
						if (hasNumericValues) {
							finalNavColIndex = col;
							break;
						}
					}
				}
			}

			// Last resort: use first two columns
			if (finalDateColIndex === -1) finalDateColIndex = 0;
			if (finalNavColIndex === -1) finalNavColIndex = 1;
		}

		// Debug: Log detected columns
		console.log(
			`Detected Date Column: ${finalDateColIndex} (${headerRow[finalDateColIndex]}), NAV Column: ${finalNavColIndex} (${headerRow[finalNavColIndex]})`
		);

		// Validate we have valid column indices
		if (
			finalDateColIndex === -1 ||
			finalNavColIndex === -1 ||
			finalDateColIndex === finalNavColIndex
		) {
			const foundHeaders = headerRow.map((h, i) => `${i}: "${h}"`).join(", ");
			throw new Error(
				`Could not find Date or NAV columns in Excel file. ` +
					`Found columns: [${foundHeaders}]. ` +
					`Please ensure the Excel file has columns with 'date' and 'nav' in their names.`
			);
		}

		// Parse data rows
		const portfolioData = [];

		for (let i = dataStartIndex; i < jsonData.length; i++) {
			const row = jsonData[i];
			if (!row || row.length === 0) continue;

			const dateValue = row[finalDateColIndex];
			const navValue = row[finalNavColIndex];

			if (!dateValue || navValue === null || navValue === undefined) continue;

			// Parse date - handle DD-MM-YYYY format and Excel serial numbers
			let date;
			if (dateValue instanceof Date) {
				date = dateValue;
			} else if (typeof dateValue === "number") {
				// Excel serial date number (days since 1900-01-01)
				// Excel epoch is 1900-01-01, but Excel incorrectly treats 1900 as a leap year
				const excelEpoch = new Date(1899, 11, 30);
				const daysSinceEpoch = dateValue;
				date = new Date(excelEpoch.getTime() + daysSinceEpoch * 86400 * 1000);
			} else if (typeof dateValue === "string") {
				// Handle DD-MM-YYYY format (e.g., "24-04-2024")
				const ddmmyyyyMatch = dateValue.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
				if (ddmmyyyyMatch) {
					const [, day, month, year] = ddmmyyyyMatch;
					date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
				} else {
					// Try standard date parsing
					date = new Date(dateValue);
				}
			} else {
				continue;
			}

			// Validate date
			if (!date || isNaN(date.getTime())) {
				continue;
			}

			// Parse NAV
			const nav =
				typeof navValue === "number" ? navValue : parseFloat(String(navValue));
			if (isNaN(nav)) continue;

			portfolioData.push({
				date,
				nav,
			});
		}

		// Sort by date
		portfolioData.sort((a, b) => a.date.getTime() - b.date.getTime());

		// Calculate returns and drawdowns
		return calculateMetrics(portfolioData);
	} catch (error) {
		console.error("Error parsing Excel file:", error);
		throw new Error(
			`Failed to parse Excel file: ${
				error instanceof Error ? error.message : "Unknown error"
			}`
		);
	}
}

/**
 * Parses data in object format (with headers as keys)
 */
function parseObjectFormatData(objectData, dateKey, navKey) {
	const portfolioData = [];

	for (const row of objectData) {
		const dateValue = row[dateKey];
		const navValue = row[navKey];

		if (!dateValue || navValue === null || navValue === undefined) continue;

		// Parse date - handle DD-MM-YYYY format and Excel serial numbers
		let date;
		if (dateValue instanceof Date) {
			date = dateValue;
		} else if (typeof dateValue === "number") {
			// Excel serial date number
			const excelEpoch = new Date(1899, 11, 30);
			const daysSinceEpoch = dateValue;
			date = new Date(excelEpoch.getTime() + daysSinceEpoch * 86400 * 1000);
		} else if (typeof dateValue === "string") {
			// Handle DD-MM-YYYY format (e.g., "24-04-2024")
			const ddmmyyyyMatch = dateValue.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
			if (ddmmyyyyMatch) {
				const [, day, month, year] = ddmmyyyyMatch;
				date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
			} else {
				// Try standard date parsing
				date = new Date(dateValue);
			}
		} else {
			continue;
		}

		// Validate date
		if (!date || isNaN(date.getTime())) {
			continue;
		}

		// Parse NAV
		const nav =
			typeof navValue === "number" ? navValue : parseFloat(String(navValue));
		if (isNaN(nav)) continue;

		portfolioData.push({
			date,
			nav,
		});
	}

	// Sort by date
	portfolioData.sort((a, b) => a.date.getTime() - b.date.getTime());

	// Calculate returns and drawdowns
	return calculateMetrics(portfolioData);
}

/**
 * Calculates returns and drawdowns from NAV data
 */
function calculateMetrics(data) {
	if (data.length === 0) return data;

	const result = [];
	let peakNav = data[0].nav;

	for (let i = 0; i < data.length; i++) {
		const current = { ...data[i] };

		// Calculate return from previous period
		if (i > 0) {
			const prevNav = data[i - 1].nav;
			current.returns = ((current.nav - prevNav) / prevNav) * 100;
		}

		// Calculate drawdown
		if (current.nav > peakNav) {
			peakNav = current.nav;
		}
		current.drawdown = ((current.nav - peakNav) / peakNav) * 100;

		result.push(current);
	}

	return result;
}

/**
 * Calculates trailing returns for different periods
 */
export function calculateTrailingReturns(data) {
	if (data.length === 0) {
		return {
			ytd: 0,
			"1m": 0,
			"3m": 0,
			"6m": 0,
			"1y": 0,
			"3y": 0,
			"5y": 0,
		};
	}

	const latest = data[data.length - 1];
	const latestDate = latest.date;
	const latestNav = latest.nav;

	const getReturn = (monthsAgo) => {
		const targetDate = new Date(latestDate);
		targetDate.setMonth(targetDate.getMonth() - monthsAgo);

		const targetData =
			data.find((d) => d.date.getTime() >= targetDate.getTime()) || data[0];

		if (!targetData || targetData.nav === 0) return 0;
		return ((latestNav - targetData.nav) / targetData.nav) * 100;
	};

	// YTD: from January 1st of current year
	const currentYear = latestDate.getFullYear();
	const ytdDate = new Date(currentYear, 0, 1);
	const ytdData =
		data.find((d) => d.date.getTime() >= ytdDate.getTime()) || data[0];
	const ytd =
		ytdData && ytdData.nav > 0
			? ((latestNav - ytdData.nav) / ytdData.nav) * 100
			: 0;

	return {
		ytd,
		"1m": getReturn(1),
		"3m": getReturn(3),
		"6m": getReturn(6),
		"1y": getReturn(12),
		"3y": getReturn(36),
		"5y": getReturn(60),
	};
}
