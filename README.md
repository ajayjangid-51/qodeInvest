# QodeInvest - Portfolio Management Application

A production-ready React application for portfolio management, featuring blog research articles and comprehensive portfolio performance analytics.

## Features

- **Home Page**: Blog listing with research articles and insights
- **Portfolio Page**: Performance dashboard with:
  - Trailing Returns Table (YTD, 1M, 3M, 6M, 1Y, 3Y, 5Y)
  - Equity Curve Chart (portfolio value over time)
  - Drawdown Chart (risk visualization)

## Tech Stack

- **React 18** with TypeScript
- **React Router** for navigation
- **Recharts** for data visualization
- **XLSX** for Excel file parsing
- **CSS Modules** for styling
- **Vite** as build tool

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── BlogCard.tsx
│   ├── Navbar.tsx
│   ├── ReturnsTable.tsx
│   ├── EquityCurveChart.tsx
│   └── DrawdownChart.tsx
├── pages/              # Page components
│   ├── Home.tsx
│   └── Portfolio.tsx
├── utils/              # Utility functions
│   ├── excelParser.ts
│   └── dataTransformers.ts
├── data/               # Static data
│   └── blogData.ts
├── App.tsx
└── index.tsx
```

## Setup Instructions

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Ensure Excel File is in Place**
   - The Excel file `React Assignment Historical NAV Report.xlsx` should be in the `public/` directory
   - The application will automatically load and parse this file

3. **Start Development Server**
   ```bash
   npm start
   ```
   or
   ```bash
   npm run dev
   ```

4. **Build for Production**
   ```bash
   npm run build
   ```

## Excel File Format

The application expects an Excel file with the following structure:
- A column containing dates (header should include "date" or "nav date")
- A column containing NAV values (header should include "nav", "value", "portfolio", or "net asset")

The parser automatically detects these columns and processes the data.

## Features Implemented

✅ Clean, modular component architecture  
✅ TypeScript for type safety  
✅ Responsive design (desktop-first, mobile-friendly)  
✅ Excel file parsing with error handling  
✅ Loading states and error boundaries  
✅ Smooth chart animations  
✅ Proper data transformation and calculations  
✅ Clean UI with consistent styling  

## Browser Support

Modern browsers that support ES6+ and React 18.

## License

This project is created for portfolio management and research purposes.

