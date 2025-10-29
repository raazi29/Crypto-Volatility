const API_BASE = '/api';

export interface DatasetInfo {
  rows: number;
  start_date: string;
  end_date: string;
  columns: string[];
}

export interface ReturnsData {
  data: Array<{
    Date: string;
    Close: number;
    returns: number;
    returns_squared: number;
  }>;
  stats: {
    mean: number;
    std: number;
    min: number;
    max: number;
    skew: number;
    kurtosis: number;
  };
  count: number;
}

export interface ModelParams {
  parameters: Record<string, number>;
  loglikelihood: number;
  aic: number;
  bic: number;
  num_obs: number;
  convergence: boolean;
}

export interface ForecastData {
  horizon: number;
  variance_forecast: number[];
  volatility_forecast: number[];
  mean_forecast: number[];
}

export const api = {
  async getHealth() {
    const res = await fetch(`${API_BASE}/health`);
    return res.json();
  },

  async getDatasetInfo(): Promise<DatasetInfo> {
    const res = await fetch(`${API_BASE}/describe`);
    if (!res.ok) throw new Error('Failed to fetch dataset info');
    return res.json();
  },

  async getReturns(start?: string, end?: string): Promise<ReturnsData> {
    const params = new URLSearchParams();
    if (start) params.append('start', start);
    if (end) params.append('end', end);
    
    const res = await fetch(`${API_BASE}/returns?${params}`);
    if (!res.ok) throw new Error('Failed to fetch returns');
    return res.json();
  },

  async fitModel(config: {
    model_type?: string;
    p?: number;
    q?: number;
    dist?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<ModelParams> {
    const res = await fetch(`${API_BASE}/fit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });
    if (!res.ok) throw new Error('Model fitting failed');
    return res.json();
  },

  async getForecast(horizon: number, modelType = 'GARCH', p = 1, q = 1, dist = 'normal'): Promise<ForecastData> {
    const params = new URLSearchParams({
      horizon: horizon.toString(),
      model_type: modelType,
      p: p.toString(),
      q: q.toString(),
      dist,
    });
    
    const res = await fetch(`${API_BASE}/forecast?${params}`);
    if (!res.ok) throw new Error('Forecast failed');
    return res.json();
  },
};
