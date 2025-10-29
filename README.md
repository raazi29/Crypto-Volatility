# Crypto Volatility Explorer — GARCH Machine Learning

A Statistical Machine Learning project for Bitcoin volatility prediction using GARCH(1,1) model with 10 years of historical data.

## 🎯 Project Overview

This project demonstrates a complete ML pipeline:
- **Dataset**: 10 years of BTC-USD prices (2014-2024, 3,600+ observations)
- **EDA**: Summary statistics and time series visualization
- **ML Model**: GARCH(1,1) with Maximum Likelihood Estimation
- **Prediction**: Multi-step volatility forecasting
- **Deployment**: Interactive web application

## 📊 Features

- **Date Range Selection**: Analyze any period (minimum 20 days)
- **Exploratory Data Analysis**: Mean, std, skewness, kurtosis, visualization
- **GARCH Modeling**: Automatic parameter learning (ω, α, β)
- **Volatility Forecasting**: 1-day and 5-day predictions
- **Model Evaluation**: AIC, BIC, log-likelihood, convergence check
- **Dark Mode**: Professional UI with light/dark themes

## 🚀 Quick Start

### Backend Setup

```bash
# Install Python dependencies
pip install -r requirements.txt

# Run the API server
cd backend
python server.py
```

The API will be available at `http://localhost:8000`

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`

## Project Structure

```
crypto-volatility-explorer/
├── backend/
│   └── server.py          # FastAPI backend (single file)
├── frontend/
│   ├── src/
│   │   ├── components/    # UI components (shadcn)
│   │   ├── pages/         # React pages
│   │   ├── utils/         # API client
│   │   └── App.tsx
│   └── package.json
├── data/
│   └── BTC-USD.csv        # Historical BTC-USD data
└── requirements.txt
```

## API Endpoints

- `GET /api/health` - Health check
- `GET /api/describe` - Dataset metadata
- `GET /api/returns` - Returns data with stats
- `POST /api/fit` - Fit GARCH model
- `GET /api/forecast` - Generate volatility forecasts
- `GET /api/diagnostics` - Model diagnostics

## Dataset

BTC-USD Historical Price (2014-2024) from Kaggle
- Fields: Date, Open, High, Low, Close, Volume
- Frequency: Daily
- Returns: Computed as log(Close_t / Close_{t-1}) * 100

## Tech Stack

**Backend**: FastAPI, pandas, numpy, arch (GARCH modeling)
**Frontend**: React, TypeScript, Vite, shadcn UI, Recharts
**Styling**: Tailwind CSS

## 📖 Usage

1. **Select Dates**: Choose start and end dates (minimum 20 days recommended)
2. **Calculate**: Click "Calculate Volatility" button
3. **View Results**:
   - Realized volatility (historical standard deviation)
   - GARCH 1-day forecast (tomorrow's predicted volatility)
   - 5-day average forecast
   - Model parameters (ω, α, β learned from data)
   - Summary statistics (mean, min, max, skewness, kurtosis)
   - Interactive returns chart

## 🤖 Machine Learning Details

**Model**: GARCH(1,1) - Generalized Autoregressive Conditional Heteroskedasticity

**Formula**: σ²_t = ω + α·ε²_{t-1} + β·σ²_{t-1}

**Learning Algorithm**: Maximum Likelihood Estimation (MLE)

**Evaluation Metrics**: AIC, BIC, Log-Likelihood, Convergence Check

## Development

```bash
# Backend (port 8000)
cd backend && python server.py

# Frontend (port 5173)
cd frontend && npm run dev
```

## License

MIT
