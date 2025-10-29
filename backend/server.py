"""
Crypto Volatility Explorer - GARCH Forecasting Backend
Single-file API server for BTC-USD volatility modeling.
"""
import os
from datetime import datetime
from typing import Optional, Dict, Any
from functools import lru_cache

import pandas as pd
import numpy as np
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from arch import arch_model

# Config
DATA_PATH = os.getenv("DATA_PATH", "../data/BTC-USD.csv")
PORT = int(os.getenv("PORT", 8000))

app = FastAPI(title="Crypto Volatility Explorer API")

# CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Cache
_data_cache: Optional[pd.DataFrame] = None
_model_cache: Dict[str, Any] = {}


class ModelFitRequest(BaseModel):
    model_type: str = "GARCH"  # GARCH, EGARCH
    p: int = 1
    q: int = 1
    dist: str = "normal"  # normal, t
    start_date: Optional[str] = None
    end_date: Optional[str] = None


def load_data(force_reload: bool = False) -> pd.DataFrame:
    """Load and preprocess BTC-USD data."""
    global _data_cache
    
    if _data_cache is not None and not force_reload:
        return _data_cache
    
    if not os.path.exists(DATA_PATH):
        raise HTTPException(404, f"Dataset not found: {DATA_PATH}")
    
    df = pd.read_csv(DATA_PATH, parse_dates=["Date"])
    df = df.sort_values("Date").reset_index(drop=True)
    
    # Compute log returns
    df["returns"] = np.log(df["Close"] / df["Close"].shift(1)) * 100
    df["returns_squared"] = df["returns"] ** 2
    df = df.dropna()
    
    _data_cache = df
    return df


@app.get("/api/health")
def health():
    """Health check."""
    return {"status": "ok", "timestamp": datetime.now().isoformat()}


@app.get("/api/describe")
def describe_dataset():
    """Dataset metadata."""
    df = load_data()
    return {
        "rows": len(df),
        "start_date": df["Date"].min().isoformat(),
        "end_date": df["Date"].max().isoformat(),
        "columns": df.columns.tolist(),
        "missing": df.isnull().sum().to_dict()
    }


@app.get("/api/returns")
def get_returns(
    start: Optional[str] = Query(None),
    end: Optional[str] = Query(None),
    freq: str = Query("D")
):
    """Get returns data with optional date filtering."""
    df = load_data()
    
    if start:
        df = df[df["Date"] >= start]
    if end:
        df = df[df["Date"] <= end]
    
    if len(df) == 0:
        raise HTTPException(400, f"No data found for the selected date range. Dataset runs from {load_data()['Date'].min().date()} to {load_data()['Date'].max().date()}.")
    
    if len(df) < 2:
        raise HTTPException(400, f"Insufficient data points ({len(df)}). Need at least 2 observations. Try a longer date range.")
    
    # Clean returns - replace inf/nan
    returns_clean = df["returns"].replace([np.inf, -np.inf], np.nan).dropna()
    
    if len(returns_clean) < 2:
        raise HTTPException(400, f"Insufficient valid data points after cleaning ({len(returns_clean)}). Try a longer date range.")
    
    # Calculate stats with NaN handling
    def safe_float(val):
        return float(val) if not (np.isnan(val) or np.isinf(val)) else 0.0
    
    stats = {
        "mean": safe_float(returns_clean.mean()),
        "std": safe_float(returns_clean.std()),
        "min": safe_float(returns_clean.min()),
        "max": safe_float(returns_clean.max()),
        "skew": safe_float(returns_clean.skew()),
        "kurtosis": safe_float(returns_clean.kurtosis())
    }
    
    # Convert data and replace NaN/inf with None for JSON
    data = df[["Date", "Close", "returns", "returns_squared"]].copy()
    data = data.replace([np.inf, -np.inf], np.nan)
    data = data.where(pd.notna(data), None)
    data_dict = data.to_dict(orient="records")
    
    return {
        "data": data_dict,
        "stats": stats,
        "count": len(df)
    }


@app.post("/api/fit")
def fit_model(request: ModelFitRequest):
    """Fit GARCH model and return parameters."""
    df = load_data()
    
    # Filter date range
    if request.start_date:
        df = df[df["Date"] >= request.start_date]
    if request.end_date:
        df = df[df["Date"] <= request.end_date]
    
    returns = df["returns"].replace([np.inf, -np.inf], np.nan).dropna()
    
    if len(returns) < 20:
        raise HTTPException(400, f"Insufficient data points for modeling. Need at least 20, got {len(returns)}. Try a longer date range.")
    
    # Fit model
    try:
        # Scale returns to improve convergence for small samples
        returns_scaled = returns * 1.0
        
        model = arch_model(
            returns_scaled,
            vol=request.model_type,
            p=request.p,
            q=request.q,
            dist=request.dist,
            rescale=False
        )
        result = model.fit(disp="off", show_warning=False, options={'maxiter': 1000})
        
        # Cache result
        cache_key = f"{request.model_type}_{request.p}_{request.q}_{request.dist}"
        _model_cache[cache_key] = result
        
        # Clean parameters - replace NaN/inf with 0
        def safe_float(val):
            return float(val) if not (np.isnan(val) or np.isinf(val)) else 0.0
        
        params_dict = {k: safe_float(v) for k, v in result.params.to_dict().items()}
        
        return {
            "parameters": params_dict,
            "loglikelihood": safe_float(result.loglikelihood),
            "aic": safe_float(result.aic),
            "bic": safe_float(result.bic),
            "num_obs": int(result.nobs),
            "convergence": result.convergence_flag == 0
        }
    except Exception as e:
        raise HTTPException(500, f"Model fitting failed: {str(e)}")


@app.get("/api/diagnostics")
def get_diagnostics(
    model_type: str = "GARCH",
    p: int = 1,
    q: int = 1,
    dist: str = "normal"
):
    """Get model diagnostics."""
    cache_key = f"{model_type}_{p}_{q}_{dist}"
    
    if cache_key not in _model_cache:
        raise HTTPException(404, "Model not fitted. Call /api/fit first.")
    
    result = _model_cache[cache_key]
    
    return {
        "std_residuals": result.std_resid.tolist()[-100:],  # Last 100
        "conditional_volatility": result.conditional_volatility.tolist()[-100:],
        "summary": str(result.summary())
    }


@app.get("/api/forecast")
def forecast_volatility(
    horizon: int = Query(10, ge=1, le=30),
    model_type: str = "GARCH",
    p: int = 1,
    q: int = 1,
    dist: str = "normal"
):
    """Generate volatility forecasts."""
    cache_key = f"{model_type}_{p}_{q}_{dist}"
    
    if cache_key not in _model_cache:
        raise HTTPException(404, "Model not fitted. Call /api/fit first.")
    
    result = _model_cache[cache_key]
    
    try:
        forecasts = result.forecast(horizon=horizon)
        variance_forecast = forecasts.variance.values[-1, :]
        volatility_forecast = np.sqrt(variance_forecast)
        
        # Clean forecasts - replace NaN/inf with 0
        def safe_float(val):
            return float(val) if not (np.isnan(val) or np.isinf(val)) else 0.0
        
        variance_clean = [safe_float(v) for v in variance_forecast]
        volatility_clean = [safe_float(v) for v in volatility_forecast]
        
        mean_forecast = [0.0] * horizon
        if hasattr(forecasts, 'mean'):
            mean_vals = forecasts.mean.values[-1, :]
            mean_forecast = [safe_float(v) for v in mean_vals]
        
        return {
            "horizon": horizon,
            "variance_forecast": variance_clean,
            "volatility_forecast": volatility_clean,
            "mean_forecast": mean_forecast
        }
    except Exception as e:
        raise HTTPException(500, f"Forecast failed: {str(e)}")


@app.post("/api/reload-data")
def reload_data():
    """Reload dataset from disk."""
    global _data_cache, _model_cache
    _data_cache = None
    _model_cache = {}
    load_data(force_reload=True)
    return {"status": "reloaded"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=PORT)
