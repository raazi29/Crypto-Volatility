import { useState, useEffect } from 'react';
import { api } from './utils/api';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card';
import { Button } from './components/ui/button';
import { ReturnSeriesChart } from './components/ReturnSeriesChart';
import './index.css';

function App() {
  const [startDate, setStartDate] = useState('2023-01-01');
  const [endDate, setEndDate] = useState('2024-02-16');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [datasetInfo, setDatasetInfo] = useState<any>(null);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    api.getDatasetInfo().then((info) => {
      setDatasetInfo(info);
      // Set end date to actual dataset end date
      const actualEndDate = info.end_date.split('T')[0];
      setEndDate(actualEndDate);
    }).catch(console.error);
  }, []);

  const calculateVolatility = async () => {
    setLoading(true);
    try {
      const returnsData = await api.getReturns(startDate, endDate);
      
      if (returnsData.count < 20) {
        alert(`Not enough data points (${returnsData.count}). Need at least 20 days. Please select a longer date range.`);
        setLoading(false);
        return;
      }
      
      if (returnsData.count < 60) {
        const proceed = window.confirm(`You have ${returnsData.count} data points. GARCH models work better with 60+ days. Continue anyway?`);
        if (!proceed) {
          setLoading(false);
          return;
        }
      }

      const modelResult = await api.fitModel({
        model_type: 'GARCH',
        p: 1,
        q: 1,
        dist: 'normal',
        start_date: startDate,
        end_date: endDate,
      });
      const forecast = await api.getForecast(5);

      setResult({
        returns: returnsData,
        model: modelResult,
        forecast: forecast,
      });
    } catch (error: any) {
      let errorMsg = 'Failed to calculate volatility';
      
      if (error.message) {
        errorMsg = error.message;
      }
      
      // Check if it's a date range issue
      if (datasetInfo && (new Date(endDate) > new Date(datasetInfo.end_date))) {
        errorMsg = `Selected end date (${endDate}) is beyond dataset range. Dataset ends on ${new Date(datasetInfo.end_date).toLocaleDateString()}.`;
      }
      
      alert(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center text-xl">
                ₿
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Crypto Volatility Explorer</h1>
                <p className="text-gray-600 dark:text-gray-400 text-sm">
                  BTC-USD GARCH Analysis 
                  {datasetInfo && ` (${new Date(datasetInfo.start_date).getFullYear()}-${new Date(datasetInfo.end_date).getFullYear()})`}
                </p>
              </div>
            </div>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              aria-label="Toggle dark mode"
            >
              {darkMode ? (
                <span className="text-xl">☀️</span>
              ) : (
                <span className="text-xl">🌙</span>
              )}
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6 grid-container">
          {/* Date Selection Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span>📅</span>
                Select Date Range
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Start Date</label>
                  <input
                    type="date"
                    className="w-full p-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-gray-500 dark:focus:border-gray-400 focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-600 transition-all"
                    value={startDate}
                    min={datasetInfo?.start_date?.split('T')[0]}
                    max={endDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">End Date</label>
                  <input
                    type="date"
                    className="w-full p-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-gray-500 dark:focus:border-gray-400 focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-600 transition-all"
                    value={endDate}
                    min={startDate}
                    max={datasetInfo?.end_date?.split('T')[0]}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
                <div className="flex items-end">
                  <Button 
                    onClick={calculateVolatility} 
                    disabled={loading}
                    className="w-full"
                  >
                    {loading ? 'Calculating...' : 'Calculate Volatility'}
                  </Button>
                </div>
              </div>
              <div className="mt-4 p-3 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg">
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  <strong>Tip:</strong> Minimum 20 days required. For best results, use 60+ days (2-3 months) or longer periods.
                </p>
              </div>
            </CardContent>
          </Card>

          {result && (
            <>
              {/* Volatility Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <span>📈</span>
                      Realized Volatility
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
                      {result.returns.stats.std.toFixed(2)}%
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Historical standard deviation
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <span>🎯</span>
                      GARCH Forecast
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
                      {result.forecast.volatility_forecast[0].toFixed(2)}%
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      1-day ahead prediction
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <span>📊</span>
                      5-Day Avg Forecast
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
                      {(result.forecast.volatility_forecast.reduce((a: number, b: number) => a + b, 0) / 5).toFixed(2)}%
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Average next 5 days
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Returns Chart */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span>📉</span>
                    Returns Time Series (EDA)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ReturnSeriesChart data={result.returns.data} />
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-3">
                    Visualization of Bitcoin daily returns over time. Shows volatility patterns and trends.
                  </p>
                </CardContent>
              </Card>

              {/* Model Parameters */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span>⚙️</span>
                    GARCH(1,1) Model Parameters
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {Object.entries(result.model.parameters).map(([key, value]: [string, any]) => (
                      <div key={key} className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                        <p className="text-xs text-gray-600 dark:text-gray-400 font-mono uppercase">{key}</p>
                        <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{value.toFixed(6)}</p>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">AIC</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">{result.model.aic.toFixed(2)}</p>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">BIC</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">{result.model.bic.toFixed(2)}</p>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Observations</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">{result.model.num_obs}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${result.model.convergence ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}>
                      <p className={`text-sm font-medium ${result.model.convergence ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                        Convergence
                      </p>
                      <p className={`text-lg font-bold ${result.model.convergence ? 'text-green-900 dark:text-green-300' : 'text-red-900 dark:text-red-300'}`}>
                        {result.model.convergence ? '✓ Success' : '✗ Failed'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Summary Statistics */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span>📊</span>
                    Summary Statistics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                      <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Mean Return</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{result.returns.stats.mean.toFixed(4)}%</p>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                      <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Min Return</p>
                      <p className="text-xl font-bold text-red-600 dark:text-red-400 mt-1">{result.returns.stats.min.toFixed(2)}%</p>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                      <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Max Return</p>
                      <p className="text-xl font-bold text-green-600 dark:text-green-400 mt-1">{result.returns.stats.max.toFixed(2)}%</p>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                      <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Skewness</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{result.returns.stats.skew.toFixed(2)}</p>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                      <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Kurtosis</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{result.returns.stats.kurtosis.toFixed(2)}</p>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                      <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Data Points</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{result.returns.count}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
