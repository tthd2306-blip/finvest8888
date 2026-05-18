import { useState, useMemo, useEffect, useRef } from "react";
import { Header } from "../components/Header";
import { useFilteredData, formatCurrency } from "../hooks/useMetrics";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  LineChart, Line, XAxis, YAxis, CartesianGrid, AreaChart, Area
} from "recharts";
import { Calculator, TrendingUp, Wallet, Landmark, Banknote, 
  Coins, DollarSign, Layers, Info, History, Save, 
  ArrowRightLeft, Sparkles, Star,
  Activity, BarChart2, X, Plus, Search, Loader2, AlertCircle } from "lucide-react";
import { FinancialNewsWidget } from "../components/FinancialNewsWidget";

const formatVNPrice = (price: number | undefined, isIndex = false) => {
    if (price === undefined) return "---";
    // For stocks, 24hmoney already returns price in scale 1000 (e.g. 82.5 instead of 82500)
    // We want to show 82,50
    const value = price;
    return value.toLocaleString('vi-VN', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
    });
};

const formatVNVolume = (vol: number | undefined) => {
    if (vol === undefined) return "---";
    if (vol >= 1_000_000) return (vol / 1_000_000).toFixed(2).replace('.', ',') + "M";
    if (vol >= 1_000) return (vol / 1_000).toFixed(1).replace('.', ',').replace(',0', '') + "K";
    return vol.toLocaleString('vi-VN');
};

const formatVNValue = (val: number | undefined) => {
    if (val === undefined) return "---";
    if (val >= 1_000_000_000) return (val / 1_000_000_000).toFixed(2).replace('.', ',') + " tỷ";
    if (val >= 1_000_000) return (val / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '') + " triệu";
    return val.toLocaleString('vi-VN');
};

// Asset Configuration
const VN_STOCKS: Record<string, string> = {
  // VN30
  'VCB': 'Vietcombank',
  'VIC': 'Vingroup',
  'VHM': 'Vinhomes',
  'VRE': 'Vincom Retail',
  'GAS': 'PV GAS',
  'VNM': 'Vinamilk',
  'HPG': 'Hòa Phát',
  'FPT': 'FPT Corporation',
  'MSN': 'Masan Group',
  'MWG': 'Thế Giới Di Động',
  'TCB': 'Techcombank',
  'VPB': 'VPBank',
  'MBB': 'MB Bank',
  'ACB': 'ACB Bank',
  'STB': 'Sacombank',
  'HDB': 'HDBank',
  'VIB': 'VIB Bank',
  'TPB': 'TPBank',
  'CTG': 'VietinBank',
  'BID': 'BIDV',
  'BVH': 'Bảo Việt',
  'POW': 'PV Power',
  'PLX': 'Petrolimex',
  'SAB': 'Sabeco',
  'SSI': 'SSI Securities',
  'VJC': 'Vietjet Air',
  'GVR': 'VRG',
  'BCM': 'Becamex',
  'SSB': 'SeABank',
  'SHB': 'SHB Bank',
  // VN70 & Significant others in VN100
  'PNJ': 'Vàng bạc Đá quý Phú Nhuận',
  'REE': 'Cơ điện lạnh REE',
  'VND': 'VNDirect',
  'PDR': 'Phát Đạt',
  'KDH': 'Khang Điền',
  'NLG': 'Nam Long',
  'DIG': 'DIC Corp',
  'DXG': 'Đất Xanh',
  'GEX': 'Gelex',
  'KBC': 'Kinh Bắc City',
  'HSG': 'Hoa Sen Group',
  'DCM': 'Đạm Cà Mau',
  'DPM': 'Đạm Phú Mỹ',
  'VGC': 'Viglacera',
  'PC1': 'Tập đoàn PC1',
  'ASM': 'Tập đoàn Sao Mai',
  'ANV': 'Nam Việt',
  'DBC': 'Dabaco',
  'FRT': 'FPT Retail',
  'DGW': 'Digiworld',
  'VHC': 'Vĩnh Hoàn',
  'MPC': 'Minh Phú',
  'PAN': 'The PAN Group',
  'TCH': 'Hoàng Huy',
  'AAA': 'Nhựa An Phát Xanh',
  'BCG': 'Bamboo Capital',
  'BSI': 'Chứng khoán BSC',
  'CTS': 'Chứng khoán Vietinbank',
  'DGC': 'Hóa chất Đức Giang',
  'EIB': 'Eximbank',
  'FTS': 'Chứng khoán FPT',
  'GMD': 'Gemadept',
  'HCM': 'Chứng khoán HSC',
  'IDV': 'IDICO',
  'ITA': 'Itaco',
  'LPB': 'LPBank',
  'MSB': 'MSB Bank',
  'NKG': 'Thép Nam Kim',
  'OCB': 'OCB Bank',
  'SBT': 'Thành Thành Công',
  'SCS': 'Sài Gòn Cargo',
  'STG': 'Sotrans',
  'SZC': 'Sonadezi Châu Đức',
  'VCI': 'Chứng khoán Vietcap',
  'VCS': 'Viconship',
  'VPI': 'Văn Phú - Invest'
};

const DEFAULT_ALLOCATION = [
  { name: 'Chứng khoán', key: 'stock', weight: 0.5, icon: TrendingUp, color: '#3b82f6', defaultRate: 18 },
  { name: 'Vàng', key: 'gold', weight: 0.1, icon: Coins, color: '#eab308', defaultRate: 8 },
  { name: 'Tiền gửi tiết kiệm', key: 'savings', weight: 0.1, icon: Landmark, color: '#f97316', defaultRate: 6 },
  { name: 'USD', key: 'usd', weight: 0.1, icon: DollarSign, color: '#10b981', defaultRate: 3 },
  { name: 'Tiền mặt', key: 'cash', weight: 0.2, icon: Banknote, color: '#ec4899', defaultRate: 0 },
];

const STOCK_PORTFOLIO = [
  { symbol: 'VNM', name: 'Vinamilk', weight: 0.2, rate: 18 },
  { symbol: 'FPT', name: 'FPT Corporation', weight: 0.2, rate: 18 },
  { symbol: 'HPG', name: 'Hòa Phát', weight: 0.2, rate: 18 },
  { symbol: 'MWG', name: 'Thế Giới Di Động', weight: 0.2, rate: 18 },
  { symbol: 'ACB', name: 'ACB Bank', weight: 0.2, rate: 18 },
];

// Calculation helper
const calculateFV = (PV: number, PMT: number, annualRate: number, years: number) => {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  if (r === 0) return PV + (PMT * n);
  const compoundedPV = PV * Math.pow(1 + r, n);
  const compoundedPMT = PMT * ((Math.pow(1 + r, n) - 1) / r);
  return compoundedPV + compoundedPMT;
};

function RealTimeClock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatOutput = (d: Date) => {
    const hh = d.getHours().toString().padStart(2, '0');
    const mm = d.getMinutes().toString().padStart(2, '0');
    const dd = d.getDate().toString().padStart(2, '0');
    const mo = (d.getMonth() + 1).toString().padStart(2, '0');
    const yy = d.getFullYear();
    return `${hh}:${mm} - ${dd}/${mo}/${yy}`;
  };

  return (
    <div className="flex flex-col items-end justify-center bg-slate-900/40 p-1.5 md:p-2.5 rounded-xl border border-white/5 backdrop-blur-md h-[36px] md:h-11">
      <div className="text-[7.5px] text-slate-500 uppercase tracking-[0.2em] font-black leading-none mb-1 flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
        Thời điểm hiện tại
      </div>
      <div className="text-[12px] font-bold text-slate-200 tabular-nums leading-none tracking-tight">
        {formatOutput(time)}
      </div>
    </div>
  );
}

export default function InvestmentSimulation() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const { totalIncome, totalExpense, netCashFlow } = useFilteredData();
  const initialBalance = 0;
  const [rates, setRates] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('finvest-simulation-rates');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    const initialRates: Record<string, number> = {};
    DEFAULT_ALLOCATION.forEach(a => initialRates[a.key] = a.defaultRate);
    return initialRates;
  });
  const [allocations, setAllocations] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('finvest-simulation-allocations');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    const initialAlloc: Record<string, number> = {};
    DEFAULT_ALLOCATION.forEach(a => initialAlloc[a.key] = 0);
    return initialAlloc;
  });

  useEffect(() => {
    localStorage.setItem('finvest-simulation-rates', JSON.stringify(rates));
    window.dispatchEvent(new Event('finvest-simulation-update'));
  }, [rates]);

  useEffect(() => {
    localStorage.setItem('finvest-simulation-allocations', JSON.stringify(allocations));
    window.dispatchEvent(new Event('finvest-simulation-update'));
  }, [allocations]);

  const [stockPortfolio, setStockPortfolio] = useState(() => {
    const saved = localStorage.getItem('finvest-simulation-stock-portfolio');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return STOCK_PORTFOLIO;
  });

  const [newStockSymbol, setNewStockSymbol] = useState('');
  const [expandedStock, setExpandedStock] = useState<string | null>('MWG');
  const [marketData, setMarketData] = useState<Record<string, any>>({});
  const [loadingStocks, setLoadingStocks] = useState<Record<string, boolean>>({});
  const [errorStocks, setErrorStocks] = useState<Record<string, boolean>>({});
  const [stockCharts, setStockCharts] = useState<Record<string, any[]>>({});

  const marketDataCache = useRef<Record<string, {data: any, timestamp: number}>>({});

  const isTradingHour = () => {
    const vnTime = new Date(Date.now() + 7 * 3600 * 1000);
    const day = vnTime.getUTCDay();
    const hour = vnTime.getUTCHours();
    const min = vnTime.getUTCMinutes();
    
    if (day === 0 || day === 6) return false;
    const time = hour * 60 + min;
    return time >= 9 * 60 && time <= 14 * 60 + 45;
  };

  const fetchStockData = async (symbol: string, force = false) => {
    const cache = marketDataCache.current[symbol];
    if (!force && cache && Date.now() - cache.timestamp < 15000) {
      setMarketData(prev => ({ ...prev, [symbol]: cache.data }));
      return;
    }

    setLoadingStocks(prev => ({ ...prev, [symbol]: true }));
    try {
      const res = await fetch(`/api/stock/${symbol}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      marketDataCache.current[symbol] = { data, timestamp: Date.now() };
      setMarketData(prev => ({ ...prev, [symbol]: data }));
      setErrorStocks(prev => ({ ...prev, [symbol]: false }));
    } catch (e) {
      if (!cache) {
        setErrorStocks(prev => ({ ...prev, [symbol]: true }));
      }
    } finally {
      setLoadingStocks(prev => ({ ...prev, [symbol]: false }));
    }
  };

  const fetchStockChart = async (symbol: string) => {
    try {
      const res = await fetch(`/api/stock/${symbol}/chart`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      // DNSE chart data is often in candles or points
      // We expect data.points or similar. 
      // For simplicity, we just take what it gives and format if it's an array
      if (Array.isArray(data)) {
        setStockCharts(prev => ({ ...prev, [symbol]: data }));
      } else if (data.data && Array.isArray(data.data)) {
        setStockCharts(prev => ({ ...prev, [symbol]: data.data }));
      }
    } catch (e) {
      console.error("Chart fetch failed", e);
    }
  };

  // Initial fetch and refresh timer
  useEffect(() => {
    const symbolsToFetch = ['VNINDEX', ...stockPortfolio.map(s => s.symbol)];
    symbolsToFetch.forEach(s => fetchStockData(s));
  }, [stockPortfolio]);

  useEffect(() => {
    const timer = setInterval(() => {
      // Pause if tab is inactive
      if (document.hidden) return;
      // Pause if outside trading hours
      if (!isTradingHour()) return;

      // Only refresh VNINDEX and expanded stock
      fetchStockData('VNINDEX', true);
      if (expandedStock) {
        fetchStockData(expandedStock, true);
        fetchStockChart(expandedStock);
      }
    }, 15000); // 15 seconds polling

    return () => clearInterval(timer);
  }, [expandedStock]);

  // Fetch chart when expanded
  useEffect(() => {
    if (expandedStock) {
      fetchStockData(expandedStock);
      fetchStockChart(expandedStock);
    }
  }, [expandedStock]);

  const [chartPeriod, setChartPeriod] = useState<number>(() => {
    const saved = localStorage.getItem('finvest-simulation-chart-period');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return 30;
  });

  useEffect(() => {
    localStorage.setItem('finvest-simulation-stock-portfolio', JSON.stringify(stockPortfolio));
  }, [stockPortfolio]);

  useEffect(() => {
    localStorage.setItem('finvest-simulation-chart-period', JSON.stringify(chartPeriod));
  }, [chartPeriod]);

  // Initial fetch and refresh timer
  useEffect(() => {
    // We already moved this to the new useEffect below
  }, []);

  // Handle rate changes
  const updateRate = (key: string, value: number) => {
    setRates(prev => ({ ...prev, [key]: value }));
  };

  const updateAllocation = (key: string, newWeight: number) => {
    setAllocations(prev => {
      const othersWeight = Object.keys(prev).filter(k => k !== key).reduce((sum, k) => sum + prev[k], 0);
      const maxAllowed = 1 - othersWeight;
      const actualNewWeight = Math.min(newWeight, maxAllowed);
      return { ...prev, [key]: Math.max(0, actualNewWeight) };
    });
  };

  const addStock = () => {
    if (!newStockSymbol.trim() || stockPortfolio.length >= 5) return;
    const symbol = newStockSymbol.toUpperCase();
    
    if (!VN_STOCKS[symbol]) return;

    if (stockPortfolio.find(s => s.symbol === symbol)) {
      setNewStockSymbol('');
      return;
    }
    
    const name = VN_STOCKS[symbol];
    const newStock = { symbol, name, weight: 0, rate: rates['stock'] || 18 };
    const updatedPortfolio = [...stockPortfolio, newStock];
    const evenWeight = 1 / updatedPortfolio.length;
    
    setStockPortfolio(updatedPortfolio.map(s => ({ ...s, weight: evenWeight })));
    setNewStockSymbol('');
  };

  const updateStockRate = (symbol: string, rate: number) => {
    setStockPortfolio(prev => Math.abs(prev.find(s => s.symbol === symbol)?.rate - rate) < 0.01 ? prev : prev.map(s => s.symbol === symbol ? { ...s, rate } : s));
  };

  const updateStockWeight = (symbol: string, weightPercent: number) => {
    setStockPortfolio(prev => prev.map(s => s.symbol === symbol ? { ...s, weight: weightPercent / 100 } : s));
  };

  const removeStock = (symbol: string) => {
    const updatedPortfolio = stockPortfolio.filter(s => s.symbol !== symbol);
    if (updatedPortfolio.length === 0) {
        setStockPortfolio([]);
        return;
    }
    const evenWeight = 1 / updatedPortfolio.length;
    setStockPortfolio(updatedPortfolio.map(s => ({ ...s, weight: evenWeight })));
  };

  // Simulation Calculations
  const simulation = useMemo(() => {
    const monthlyInvestment = Math.max(0, netCashFlow);
    
    // Calculate weighted average stock rate first to link Part 1 and Part 2
    const avgStockRate = stockPortfolio.length > 0 
      ? stockPortfolio.reduce((acc, s) => acc + (s.rate ?? 18) * s.weight, 0)
      : (rates['stock'] || 18);

    const stockMonthlyTotal = monthlyInvestment * (allocations['stock'] || 0);
    const stockPVTotal = initialBalance * (allocations['stock'] || 0);

    // Summary data for charts
    const allocationData = DEFAULT_ALLOCATION.map(a => {
      const weight = allocations[a.key] || 0;
      const pv = initialBalance * weight;
      const monthly = monthlyInvestment * weight;
      const rate = a.key === 'stock' ? avgStockRate : (rates[a.key] || 0);

      const fvResults = [10, 20, 30].map(y => {
        if (a.key === 'stock' && stockPortfolio.length > 0) {
          let val = 0;
          stockPortfolio.forEach(s => {
            const sMonthly = stockMonthlyTotal * s.weight;
            const sPV = stockPVTotal * s.weight;
            const sRate = s.rate ?? (rates['stock'] || 18);
            val += calculateFV(sPV, sMonthly, sRate, y);
          });
          return val;
        }
        return calculateFV(pv, monthly, rate, y);
      });

      return {
        ...a,
        weight,
        pv,
        monthly,
        rate,
        fv10: fvResults[0],
        fv20: fvResults[1],
        fv30: fvResults[2]
      };
    });

    // Future values for each asset at 10, 20, 30 years
    const periods = [10, 20, 30];
    const forecastResults = periods.map((y, idx) => {
      const data: Record<string, number> = {};
      let totalValue = 0;
      allocationData.forEach(a => {
        const val = idx === 0 ? a.fv10 : idx === 1 ? a.fv20 : a.fv30;
        data[a.key] = val;
        totalValue += val;
      });
      return { years: y, total: totalValue, ...data };
    });

    // Growth timeline
    const timeline = [];
    
    for (let y = 0; y <= chartPeriod; y += 1) {
      const step: any = { year: `Năm ${y}`, yearNum: y };
      let stepTotal = 0;
      const totalVested = initialBalance + (monthlyInvestment * 12 * y);

      allocationData.forEach(a => {
        let val;
        if (a.key === 'stock' && stockPortfolio.length > 0) {
          val = 0;
          stockPortfolio.forEach(s => {
            const monthly = stockMonthlyTotal * s.weight;
            const pv = stockPVTotal * s.weight;
            const stockRate = s.rate ?? (rates['stock'] || 18);
            val += calculateFV(pv, monthly, stockRate, y);
          });
        } else {
          val = calculateFV(a.pv, a.monthly, a.rate, y);
        }
        step[a.name] = val;
        stepTotal += val;
      });
      step['Tổng danh mục'] = stepTotal;
      step.value = stepTotal;
      step.vested = totalVested;
      timeline.push(step);
    }

    // Stock details
    const stockDetails = stockPortfolio.map(s => {
      const monthly = stockMonthlyTotal * s.weight;
      const pv = stockPVTotal * s.weight;
      const stockRate = s.rate ?? (rates['stock'] || 18);
      return {
        ...s,
        monthly,
        pv,
        fv10: calculateFV(pv, monthly, stockRate, 10),
        fv20: calculateFV(pv, monthly, stockRate, 20),
        fv30: calculateFV(pv, monthly, stockRate, 30),
      };
    });

    const totalVested = initialBalance + (monthlyInvestment * 30 * 12);
    const finalTotal = forecastResults[2].total;
    const growthRatio = totalVested > 0 ? (finalTotal / totalVested).toFixed(1) : '0';

    // Mock Indices for global view
    const indices = [
      { name: 'VN Index', symbol: 'VNI', sub: 'Chỉ số chính HOSE', change: marketData['VNINDEX']?.percentChange || -1.04, isUp: (marketData['VNINDEX']?.percentChange || 0) >= 0, value: marketData['VNINDEX']?.close || 1280, type: 'index' },
    ];

    // Portfolio stock snapshots
    const portfolioMarketData = stockPortfolio.map(s => {
      // Simulation: generate semi-random changes for visual variety
      const hash = s.symbol.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      const change = parseFloat(((hash % 50) / 10 - 2).toFixed(2)); // Range -2 to +3
      const isUp = change >= 0;
      return {
        name: s.symbol,
        symbol: s.symbol,
        sub: s.name,
        change,
        isUp,
        value: 100 + (hash % 200), // Random simulated price
        type: 'stock'
      };
    });

    const marketSnapshot = [...indices, ...portfolioMarketData];

    const stockForecast = periods.map(y => {
      const vested = stockPVTotal + (stockMonthlyTotal * y * 12);
      const total = calculateFV(stockPVTotal, stockMonthlyTotal, avgStockRate, y);
      return {
        year: y,
        vested,
        total,
        profit: total - vested
      };
    });

    // Stock-specific growth timeline for 10-20-30 years chart
    const stockTimeline = [];
    for (let y = 0; y <= chartPeriod; y += 1) {
      const step: any = { year: y, yearLabel: `Năm ${y}` };
      let stepTotal = 0;
      stockPortfolio.forEach(s => {
        const stockRate = s.rate ?? (rates['stock'] || 18);
        const monthly = stockMonthlyTotal * s.weight;
        const pv = stockPVTotal * s.weight;
        const val = calculateFV(pv, monthly, stockRate, y);
        step[s.symbol] = val;
        stepTotal += val;
      });
      step['Tổng danh mục'] = stepTotal;
      stockTimeline.push(step);
    }

    const xAxisTicks = [];
    const tickStep = chartPeriod === 30 ? 5 : (chartPeriod === 20 ? 2 : 1);
    for (let i = 0; i <= chartPeriod; i += tickStep) {
        xAxisTicks.push(i);
    }

    return {
      monthlyInvestment,
      allocationData,
      forecastResults,
      timeline,
      stockDetails,
      stockForecast,
      stockTimeline,
      xAxisTicks,
      marketSnapshot,
      avgStockRate,
      summary: {
        vested: totalVested,
        final: finalTotal,
        profit: finalTotal - totalVested,
        growth: growthRatio
      }
    };
  }, [netCashFlow, initialBalance, rates, allocations, stockPortfolio, marketData, chartPeriod]);

  return (
    <div className="space-y-6 pb-20">
      <Header 
        title="Mô phỏng đầu tư" 
        subtitle="Dự báo tăng trưởng tài sản dựa trên dòng tiền ròng hàng tháng với chiến lược đầu tư khoa học." 
        hideFilter 
        icon={<Calculator className="h-7 w-7 text-blue-400" />}
      >
        <RealTimeClock />
      </Header>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Dòng tiền ròng hàng tháng', value: formatCurrency(simulation.monthlyInvestment), sub: `Thu nhập: ${(totalIncome/1000000).toFixed(1)} tr - Chi phí: ${(totalExpense/1000000).toFixed(1)} tr`, icon: Wallet, color: 'text-[#ffd700]', bg: 'bg-[#ffd700]/10' },
          { label: 'Đầu tư hàng tháng', value: formatCurrency(simulation.monthlyInvestment), sub: '100% dòng tiền ròng', icon: TrendingUp, color: 'text-purple-400', bg: 'bg-purple-500/10' },
          { label: 'Tổng vốn sau 30 năm', value: (simulation.summary.vested / 1000000000).toFixed(2) + ' tỷ', sub: 'Tổng vốn đầu tư định kỳ', icon: Banknote, color: 'text-amber-400', bg: 'bg-amber-500/10' },
          { label: 'Tổng tài sản dự báo sau 30 năm', value: (simulation.summary.final / 1000000000).toFixed(2) + ' tỷ', sub: '(Bao gồm lãi kép)', icon: Activity, color: 'text-[#00f5ff]', bg: 'bg-[#00f5ff]/10' },
          { label: 'Tổng lợi nhuận dự kiến sau 30 năm', value: (simulation.summary.profit / 1000000000).toFixed(2) + ' tỷ', sub: 'Lợi nhuận ròng', icon: Sparkles, color: 'text-[#00ff9d]', bg: 'bg-[#00ff9d]/10' },
        ].map((card, i) => (
          <div key={i} className="glass-panel p-3.5 rounded-2xl border-white/5 relative overflow-hidden group">
            <div className={`absolute top-0 right-0 w-12 h-12 ${card.bg} rounded-bl-full opacity-50 group-hover:scale-110 transition-transform`} />
            <card.icon className={`h-4 w-4 ${card.color} mb-2.5`} />
            <div className={`text-[9px] ${card.color} opacity-80 uppercase tracking-wider mb-1 font-bold`}>{card.label}</div>
            <div className={`text-lg font-black ${card.color} mb-0.5 whitespace-nowrap truncate`}>{card.value}</div>
            <div className="text-[9px] text-slate-500 truncate">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Main Content Sections */}
      <div className="space-y-8">
        
        {/* Section 1: Overview Allocation */}
        <div className="glass-panel rounded-3xl overflow-hidden">
          <div className="p-6 border-b border-white/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <h2 className="text-sm font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-2">
                1. Tổng quan phân bổ đầu tư
            </h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
             {/* Left: Donut */}
             <div className="lg:col-span-2 xl:col-span-2 p-2 flex flex-col items-center justify-center border-r border-white/5 relative">
                <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={simulation.allocationData.filter(d => d.weight > 0)}
                                innerRadius={45}
                                outerRadius={60}
                                paddingAngle={5}
                                dataKey="weight"
                                labelLine={false}
                                onMouseEnter={(_, index) => setActiveIndex(index)}
                                onMouseLeave={() => setActiveIndex(null)}
                                onClick={(_, index) => setActiveIndex(index)}
                                stroke="none"
                            >
                                {simulation.allocationData.filter(d => d.weight > 0).map((entry, index) => (
                                    <Cell 
                                        key={`cell-${index}`} 
                                        fill={entry.color} 
                                        stroke="none"
                                        style={{ 
                                            filter: activeIndex === index ? `drop-shadow(0 0 8px ${entry.color}80)` : 'none',
                                            transition: 'all 0.3s ease',
                                            cursor: 'pointer'
                                        }}
                                    />
                                ))}
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-1 text-center px-4">
                    {activeIndex !== null && simulation.allocationData.filter(d => d.weight > 0)[activeIndex] ? (
                        <div className="flex flex-col items-center animate-in fade-in zoom-in duration-300">
                            <span className="text-[8px] font-black uppercase tracking-widest leading-none mb-1 opacity-60" style={{ color: simulation.allocationData.filter(d => d.weight > 0)[activeIndex].color }}>
                                {simulation.allocationData.filter(d => d.weight > 0)[activeIndex].name}
                            </span>
                            <span className="text-xl font-black text-white leading-none">
                                {(simulation.allocationData.filter(d => d.weight > 0)[activeIndex].weight * 100).toFixed(0)}%
                            </span>
                            <span className="text-[7px] text-emerald-400 font-mono font-bold tracking-tighter mt-1 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                                {formatCurrency(simulation.allocationData.filter(d => d.weight > 0)[activeIndex].monthly)}
                            </span>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center">
                            <span className="text-lg font-black text-white tracking-tighter leading-none">
                                {(simulation.allocationData.reduce((sum, item) => sum + item.weight, 0) * 100).toFixed(0)}%
                            </span>
                            <span className="text-[8px] text-slate-500 uppercase tracking-widest font-bold leading-none mt-1.5">
                                Phân bổ tổng
                            </span>
                        </div>
                    )}
                </div>
             </div>
             {/* Right: Table */}
             <div className="lg:col-span-10 xl:col-span-10 p-0 overflow-x-hidden border-l border-white/5">
                <table className="w-full text-left text-[10px] whitespace-nowrap border-collapse">
                    <thead>
                        <tr className="text-slate-500 uppercase text-[8px] tracking-widest border-b border-white/5">
                            <th rowSpan={2} className="px-1.5 py-3 font-bold border-r border-white/5" style={{ marginLeft: '12px', paddingLeft: '50px' }}>Danh mục</th>
                            <th colSpan={2} className="px-1.5 py-1 font-bold text-center border-r border-white/5 bg-white/[0.02]">Mục tiêu</th>
                            <th colSpan={2} className="px-1.5 py-1 font-bold text-center border-r border-white/5 bg-indigo-500/5">Thực tế</th>
                            <th rowSpan={2} className="px-1.5 py-3 font-bold text-center border-b border-white/5">Lãi suất kì vọng</th>
                        </tr>
                        <tr className="text-slate-500 uppercase text-[7px] tracking-widest border-b border-white/5">
                            <th className="px-1.5 py-2 font-bold text-center border-r border-white/5 bg-white/[0.02]">Tỷ trọng</th>
                            <th className="px-1.5 py-2 font-bold text-center border-r border-white/5 bg-white/[0.02]">Số tiền đầu tư/tháng</th>
                            <th className="px-1.5 py-2 font-bold text-center border-r border-white/5 bg-indigo-500/5">Tỷ trọng</th>
                            <th className="px-1.5 py-2 font-bold text-center border-r border-white/5 bg-indigo-500/5">Số tiền đầu tư/tháng</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {simulation.allocationData.map((item, i) => {
                            const targetWeight = DEFAULT_ALLOCATION.find(a => a.key === item.key)?.weight || 0;
                            const targetAmount = simulation.monthlyInvestment * targetWeight;
                            return (
                                <tr key={i} className="group hover:bg-white/[0.01] transition-colors">
                                    <td className="px-1.5 py-2 border-r border-white/5">
                                        <div className="flex items-center gap-1.5">
                                            <div className="p-1 rounded-md bg-slate-900 border border-white/5 shrink-0">
                                                <item.icon className="w-2.5 h-2.5" style={{ color: item.color }} />
                                            </div>
                                            <span className="font-bold text-slate-200 text-[10px]">{item.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-1.5 py-2 font-medium text-white text-[10px] text-center border-r border-white/5 bg-white/[0.01]">
                                        {(targetWeight * 100).toFixed(0)}%
                                    </td>
                                    <td className="px-1.5 py-2 font-sans text-purple-400 text-[10px] text-center border-r border-white/5 bg-white/[0.01]">
                                        {formatCurrency(targetAmount)}
                                    </td>
                                    <td className="px-1.5 py-2 border-r border-white/5" style={{ backgroundColor: `${item.color}05` }}>
                                        <div className="flex items-center gap-2 justify-center">
                                            <span className="font-bold w-7 text-center text-[10px]" style={{ color: item.color }}>{(item.weight * 100).toFixed(0)}%</span>
                                            <input 
                                              type="range" 
                                              min="0" 
                                              max="100" 
                                              step="1"
                                              value={Math.round(item.weight * 100)}
                                              onChange={(e) => updateAllocation(item.key, Number(e.target.value) / 100)}
                                              className="w-16 md:w-24 h-1 cursor-pointer shrink-0"
                                              style={{ accentColor: item.color }}
                                            />
                                        </div>
                                    </td>
                                    <td className="px-1.5 py-2 font-sans font-bold text-[10px] text-center border-r border-white/5" style={{ backgroundColor: `${item.color}05`, color: item.color }}>
                                        {formatCurrency(item.monthly)}
                                    </td>
                                    <td className="px-1.5 py-2 text-center border-r border-white/5">
                                        <div className="flex items-center justify-center gap-1">
                                            <input 
                                                type="number"
                                                step="0.1"
                                                value={item.key === 'stock' ? simulation.avgStockRate.toFixed(1) : rates[item.key]}
                                                disabled={item.key === 'stock'}
                                                onChange={(e) => updateRate(item.key, Number(e.target.value))}
                                                className={`w-[60px] bg-slate-950 border border-white/10 rounded-md px-0.5 py-0.5 text-center transition-all font-sans text-[10px] ${item.key === 'stock' ? 'text-emerald-400 font-bold border-emerald-500/30 cursor-not-allowed' : 'text-white focus:border-cyan-500 focus:outline-none'}`}
                                            />
                                            <span className="text-slate-600 text-[9px]">%</span>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                    <tfoot>
                        <tr className="bg-slate-900/40 font-bold border-t border-white/10 text-white">
                            <td className="px-1.5 py-3 border-r border-white/5 text-[9px] uppercase font-black tracking-widest" style={{ paddingLeft: '39px' }}>Tổng cộng</td>
                            <td className="px-1.5 py-3 text-[10px] text-center border-r border-white/5 bg-white/[0.02] text-white">100%</td>
                            <td className="px-1.5 py-3 font-sans text-[10px] text-center border-r border-white/5 bg-white/[0.02]" style={{ color: '#e2dee6' }}>{formatCurrency(simulation.monthlyInvestment)}</td>
                            <td className="px-1.5 py-3 text-[10px] text-center border-r border-white/5 bg-indigo-500/5">
                                {(simulation.allocationData.reduce((sum, item) => sum + item.weight, 0) * 100).toFixed(0)}%
                            </td>
                            <td className="px-1.5 py-3 font-sans text-[10px] text-center border-r border-white/5 bg-indigo-500/5">
                                {formatCurrency(simulation.monthlyInvestment * simulation.allocationData.reduce((sum, item) => sum + item.weight, 0))}
                            </td>
                            <td className="bg-slate-900/40 border-r border-white/5"></td>
                        </tr>
                    </tfoot>
                </table>
             </div>
          </div>
        </div>

        {/* Section 2: Unified Stock Investment Container */}
        <div className="space-y-8">
            {/* Header / Summary */}
            <div className="glass-panel rounded-3xl overflow-hidden p-8 bg-white/[0.01]">
                <div className="space-y-6">
                    <h2 className="text-sm font-bold text-[#ec4899] uppercase tracking-[0.2em] flex items-center gap-2">
                        2. Chi tiết đầu tư cổ phiếu
                    </h2>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="flex items-center gap-3 p-4 bg-slate-900/60 border border-white/10 rounded-2xl shadow-xl shadow-black/20">
                            <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                                <BarChart2 className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="text-[10px] text-slate-500 uppercase font-bold tracking-tight">Tổng đầu tư / tháng</div>
                                <div className="text-base font-bold text-cyan-400">{formatCurrency(simulation.monthlyInvestment * (simulation.allocationData.find(a => a.key === 'stock')?.weight || 0))}</div>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-4 bg-slate-900/60 border border-white/10 rounded-2xl shadow-xl shadow-black/20">
                            <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400">
                                <Layers className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="text-[10px] text-slate-500 uppercase font-bold tracking-tight">Số mã cổ phiếu</div>
                                <div className="text-base font-bold text-cyan-400">{stockPortfolio.length} mã</div>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-4 bg-slate-900/60 border border-white/10 rounded-2xl shadow-xl shadow-black/20">
                            <div className="p-2 bg-emerald-500/20 rounded-lg text-emerald-400">
                                <TrendingUp className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="text-[10px] text-slate-500 uppercase font-bold tracking-tight">Lãi suất kỳ vọng</div>
                                <div className="text-base font-bold text-emerald-400">{simulation.avgStockRate.toFixed(1)}% /năm</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Stock List Panel - Full Width */}
                    <div className="flex flex-col glass-panel rounded-3xl overflow-hidden">
                        {/* Custom Selection Bar */}
                        <div className="p-4 bg-slate-900/40 border-b border-white/5 flex flex-col gap-3 px-6">
                            <div className="flex flex-wrap items-center gap-4">
                                <div className="flex items-center gap-2 bg-slate-950/50 border border-white/10 rounded-xl px-4 py-2 shadow-inner">
                                    <span className="text-[11px] text-slate-300 whitespace-nowrap">Đã chọn: <span className="text-emerald-400 font-black">{stockPortfolio.length}</span> / 5 mã</span>
                                </div>
                                
                                <div className="flex-1 flex items-center gap-2 relative">
                                    <div className="relative flex-1 group">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-[#ec4899] transition-colors">
                                            <Search className="w-3.5 h-3.5" />
                                        </div>
                                        <input 
                                            type="text"
                                            placeholder="Tìm mã hoặc tên cổ phiếu..."
                                            value={newStockSymbol}
                                            onChange={(e) => setNewStockSymbol(e.target.value.toUpperCase())}
                                            onKeyDown={(e) => e.key === 'Enter' && addStock()}
                                            disabled={stockPortfolio.length >= 5}
                                            className="w-full bg-slate-950/50 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-[11px] text-white focus:border-[#ec4899] focus:outline-none transition-all placeholder:text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
                                        />
                                        {newStockSymbol && (
                                            <div className="absolute left-0 top-full mt-1 w-full z-50">
                                                {VN_STOCKS[newStockSymbol.toUpperCase()] ? (
                                                    stockPortfolio.find(s => s.symbol === newStockSymbol.toUpperCase()) ? (
                                                        <div className="w-full bg-slate-900 border border-amber-500/30 rounded-xl p-3 shadow-2xl animate-in fade-in slide-in-from-top-1">
                                                            <div className="text-[8px] text-amber-500 font-bold uppercase tracking-wider mb-0.5">Trạng thái:</div>
                                                            <div className="text-[10px] font-bold text-amber-400">Mã này đã có trong danh mục</div>
                                                        </div>
                                                    ) : (
                                                        <button 
                                                            onClick={() => addStock()}
                                                            className="w-full text-left bg-slate-900 border border-emerald-500/30 rounded-xl p-3 shadow-2xl animate-in fade-in slide-in-from-top-1 hover:bg-slate-800 transition-all group"
                                                        >
                                                            <div className="text-[8px] text-emerald-400 font-bold uppercase tracking-wider mb-0.5">Phát hiện mã hợp lệ:</div>
                                                            <div className="flex items-center justify-between">
                                                                <div className="text-[10px] font-bold text-white uppercase">{VN_STOCKS[newStockSymbol.toUpperCase()]}</div>
                                                                <div className="flex items-center gap-1.5 text-[9px] text-emerald-400 font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                                                                    <span>Click để thêm</span>
                                                                    <Plus className="w-3 h-3" />
                                                                </div>
                                                            </div>
                                                        </button>
                                                    )
                                                ) : (
                                                    <div className="w-full bg-slate-900 border border-rose-500/30 rounded-xl p-3 shadow-2xl animate-in fade-in slide-in-from-top-1">
                                                        <div className="text-[8px] text-rose-500 font-bold uppercase tracking-wider mb-0.5">Cảnh báo:</div>
                                                        <div className="text-[10px] font-bold text-rose-400 italic">Mã không hợp lệ hoặc không thuộc VN100</div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    <button 
                                        onClick={addStock}
                                        disabled={!newStockSymbol.trim() || stockPortfolio.length >= 5}
                                        className="p-2 bg-gradient-to-br from-[#ec4899] to-[#8b5cf6] hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 text-white rounded-xl shadow-lg shadow-pink-500/20 transition-all active:scale-95 shrink-0"
                                    >
                                        <Plus className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                            
                            {/* Target weight info line */}
                            <div className="flex items-center gap-3 px-1 text-[10px] font-bold">
                                <div className="flex items-center gap-1.5 opacity-80">
                                    <span className="text-slate-500 uppercase tracking-wider">Tỷ trọng mục tiêu (mỗi mã):</span>
                                    <span className="text-[#ec4899]">20%</span>
                                </div>
                                <div className="w-1 h-1 bg-slate-700 rounded-full" />
                                <div className="flex items-center gap-1.5">
                                    <span className="text-slate-500 uppercase tracking-wider">Lãi suất kì vọng:</span>
                                    <span className="text-cyan-400 font-black">{simulation.avgStockRate.toFixed(1)}%</span>
                                </div>
                                <div className="w-1 h-1 bg-slate-700 rounded-full" />
                                <div className="flex items-center gap-1.5">
                                    <span className="text-slate-500 uppercase tracking-wider">Đầu tư / tháng (mỗi mã):</span>
                                    <span className="text-emerald-400 font-black">
                                        {formatCurrency(simulation.monthlyInvestment * (simulation.allocationData.find(a => a.key === 'stock')?.weight || 0) * 0.2)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto custom-scrollbar min-w-0 pb-2">
                            <table className="w-full max-w-4xl mx-auto text-left text-[11px] whitespace-nowrap border-collapse">
                                <thead>
                                    <tr className="text-slate-500 uppercase text-[9px] tracking-widest bg-white/[0.02] border-b border-white/5">
                                        <th className="px-2 py-3 font-bold border-r border-white/5 text-center">Mã</th>
                                        <th className="px-2 py-3 font-bold border-r border-white/5 text-center">Tên Công Ty</th>
                                        <th className="px-2 py-3 font-bold text-center border-r border-white/5">Lãi suất (%)</th>
                                        <th className="px-2 py-3 font-bold text-center border-r border-white/5">Tỷ trọng</th>
                                        <th className="px-2 py-3 font-bold border-r border-white/5 text-center">Đầu tư / tháng</th>
                                        <th className="px-2 py-3 font-bold border-r border-white/5 text-center relative group/slcp">
                                            <div className="flex items-center justify-center gap-1">
                                                <span>SL CP</span>
                                                <Info className="w-2.5 h-2.5 opacity-40 ml-0.5" />
                                            </div>
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-slate-900 border border-white/10 rounded-lg shadow-2xl opacity-0 group-hover/slcp:opacity-100 pointer-events-none transition-all z-50">
                                                <div className="text-[8px] text-slate-400 font-bold uppercase mb-1">Công thức tính:</div>
                                                <div className="text-[9px] text-white font-mono">SL CP = Đầu tư/tháng ÷ Giá hiện tại</div>
                                            </div>
                                        </th>
                                        <th className="px-2 py-3 font-bold text-center w-10">Xóa</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {simulation.stockDetails.map((stock: any, i: number) => {
                                        const colors = ['#00d1ff', '#ff9900', '#00ff94', '#ffcc00', '#8b5cf6'];
                                        const bgColor = colors[i % colors.length];
                                        const marketItem = marketData[stock.symbol];
                                        const currentPrice = marketItem?.price || marketItem?.close || 0;
                                        const percentChange = marketItem?.percentChange || 0;
                                        const slcp = currentPrice > 0 ? Math.floor(stock.monthly / (currentPrice * 1000)) : 0;
                                        
                                        return (
                                            <tr key={i} className="hover:bg-white/[0.03] transition-colors group">
                                                <td className="px-2 py-2 border-r border-white/5">
                                                    <div className="flex items-center gap-2 justify-center">
                                                        <div className="w-6 h-6 rounded-lg border border-white/10 flex items-center justify-center bg-slate-950 shrink-0 relative overflow-hidden group-hover:border-white/20 transition-all">
                                                            <div className="absolute inset-0 opacity-20" style={{ backgroundColor: bgColor }} />
                                                            <span className="text-[7px] font-black relative z-10" style={{ color: bgColor }}>{stock.symbol.substring(0, 3)}</span>
                                                        </div>
                                                        <span className="font-bold tracking-widest text-[11px]" style={{ color: bgColor }}>{stock.symbol}</span>
                                                    </div>
                                                </td>
                                                <td className="truncate max-w-[120px] border-r border-white/5 text-[10px] px-2 py-2 text-center font-bold" style={{ color: bgColor }}>{stock.name}</td>
                                                <td className="px-2 py-2 text-center border-r border-white/5">
                                                    <div className="flex items-center justify-center gap-0.5">
                                                        <input 
                                                            type="number"
                                                            step="0.1"
                                                            value={stock.rate ?? 18}
                                                            onChange={(e) => updateStockRate(stock.symbol, Number(e.target.value))}
                                                            className="w-12 bg-slate-950 border border-white/10 rounded-md px-1 py-0.5 text-center text-white text-[11px] font-bold focus:border-pink-500 focus:outline-none transition-all"
                                                        />
                                                    </div>
                                                </td>
                                                <td className="px-2 py-2 text-center border-r border-white/5">
                                                    <div className="flex items-center justify-center gap-0.5">
                                                        <input 
                                                            type="number"
                                                            step="1"
                                                            value={Number((stock.weight * 100).toFixed(1))}
                                                            onChange={(e) => updateStockWeight(stock.symbol, Number(e.target.value))}
                                                            className="w-12 bg-slate-950 border border-white/10 rounded-md px-1 py-0.5 text-center text-emerald-400 text-[11px] font-bold focus:border-cyan-500 focus:outline-none transition-all"
                                                        />
                                                        <span className="text-slate-600 text-[10px]">%</span>
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2 font-mono border-r border-white/5 text-[11px] text-center font-bold" style={{ color: bgColor + 'cc' }}>{formatCurrency(stock.monthly)}</td>
                                                <td className="px-3 py-2 border-r border-white/5 text-center align-middle">
                                                    <div className={`flex flex-col items-center justify-center transition-all duration-500 ${percentChange < 0 ? 'scale-105' : 'scale-100'}`}>
                                                        <span 
                                                            className={`text-[13px] font-bold font-mono tracking-tight transition-all duration-500 tabular-nums shadow-sm`}
                                                            style={{ 
                                                                fontVariantNumeric: 'tabular-nums',
                                                                color: bgColor,
                                                                textShadow: percentChange < 0 ? `0 0 10px ${bgColor}66` : 'none'
                                                            }}
                                                        >
                                                            {slcp === 0 ? "---" : slcp.toLocaleString('vi-VN')}
                                                        </span>
                                                        <span className={`text-[8px] font-bold uppercase tracking-tighter opacity-60 mt-0.5`} style={{ color: bgColor }}>
                                                            Cổ Phiếu
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-2 py-2 text-center">
                                                    <button 
                                                        onClick={() => removeStock(stock.symbol)}
                                                        className="p-1.5 hover:bg-rose-500/20 text-slate-600 hover:text-rose-400 rounded-md transition-colors inline-flex items-center justify-center"
                                                    >
                                                        <X className="w-3.5 h-3.5" />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {stockPortfolio.length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="px-5 py-8 text-center text-slate-500 italic text-[11px]">
                                                Chưa có cổ phiếu nào được chọn.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                                <tfoot>
                                    <tr className="bg-slate-900/40 font-bold border-t border-white/10">
                                        <td colSpan={3} className="px-3 py-3 text-white font-bold uppercase text-[10px] tracking-widest border-r border-white/5 text-right pr-6">Tổng cộng</td>
                                        <td className={`px-2 py-3 font-black text-center border-r border-white/5 text-[12px] ${
                                            stockPortfolio.reduce((acc, s) => acc + s.weight, 0) * 100 > 100 ? 'text-rose-400' : 'text-emerald-400'
                                        }`}>
                                            {(stockPortfolio.reduce((acc, s) => acc + s.weight, 0) * 100).toFixed(0)}%
                                        </td>
                                        <td className="px-3 py-3 text-white font-mono tracking-tight border-r border-white/5 text-[12px] text-center font-bold">{formatCurrency(simulation.monthlyInvestment * (simulation.allocationData.find(a => a.key === 'stock')?.weight || 0))}</td>
                                        <td className="px-3 py-3 border-r border-white/5"></td>
                                        <td></td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-stretch">
                        {/* Stock growth chart for the selected portfolio */}
                        <div className="lg:col-span-6 glass-panel rounded-3xl flex flex-col p-8 bg-slate-900/40 relative overflow-hidden">
                            {/* Futuristic Background accents */}
                            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none" />
                            <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/10 rounded-full blur-[100px] pointer-events-none" />

                            <div className="flex flex-col md:flex-row items-center justify-between mb-8 relative z-10 gap-4">
                                <div>
                                    <h3 className="text-sm font-black text-white uppercase tracking-[0.2em] flex items-center gap-2 drop-shadow-md">
                                        <Activity className="w-5 h-5 text-cyan-400" /> BIỂU ĐỒ MÔ PHỎNG TĂNG TRƯỞNG
                                    </h3>
                                    <p className="text-[10px] text-slate-400 font-mono mt-2 flex items-center gap-2">
                                        <span className="text-cyan-400/80">FV = PV(1+r)^n + PMT × [(1+r)^n - 1]/r</span>
                                    </p>
                                </div>
                                <div className="flex bg-[#0f172a] rounded-xl p-1.5 border border-white/10 shadow-inner shrink-0 relative z-20">
                                    {[10, 20, 30].map(period => (
                                        <button
                                            key={period}
                                            onClick={() => setChartPeriod(period)}
                                            className={`px-5 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all duration-300 ${chartPeriod === period ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.5)] scale-105' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                                        >
                                            {period} NĂM
                                        </button>
                                    ))}
                                </div>
                            </div>
                            
                            <div className="flex-1 min-h-[450px] w-full relative z-10">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={simulation.stockTimeline} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                                        <XAxis 
                                            dataKey="year" 
                                            axisLine={false} 
                                            tickLine={false} 
                                            ticks={simulation.xAxisTicks}
                                            tick={{ fill: '#475569', fontSize: 10, fontWeight: 700, fontFamily: 'monospace' }}
                                            dy={10}
                                        />
                                        <YAxis 
                                            axisLine={false} 
                                            tickLine={false} 
                                            tickCount={10}
                                            tick={{ fill: '#475569', fontSize: 10, fontFamily: 'monospace' }}
                                            tickFormatter={(v) => v >= 1000000000 ? `${(v/1000000000).toFixed(1)} Tỷ` : `${(v/1000000).toFixed(0)} Tr`}
                                            width={50}
                                        />
                                        <Tooltip 
                                            labelFormatter={(label) => `Năm ${label}`}
                                            contentStyle={{ 
                                                backgroundColor: 'rgba(15, 23, 42, 0.85)', 
                                                backdropFilter: 'blur(16px)',
                                                border: '1px solid rgba(255,255,255,0.1)', 
                                                borderRadius: '16px',
                                                boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
                                                padding: '16px'
                                            }}
                                            labelStyle={{ color: '#cbd5e1', fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', marginBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px' }}
                                            itemStyle={{ fontSize: '13px', padding: '4px 0', fontFamily: 'monospace', fontWeight: 600 }}
                                            formatter={(v: number, name: string) => [
                                                formatCurrency(v),
                                                name
                                            ]}
                                            itemSorter={(item: any) => {
                                                if (item.dataKey === 'Tổng danh mục') return -1;
                                                return 1;
                                            }}
                                        />
                                        <Legend 
                                            verticalAlign="top" 
                                            align="center" 
                                            iconType="circle" 
                                            iconSize={6} 
                                            wrapperStyle={{ fontSize: '11px', paddingBottom: '30px', fontWeight: 600, color: '#94a3b8' }} 
                                        />
                                        
                                        <Line 
                                            type="monotone" 
                                            dataKey="Tổng danh mục" 
                                            name="Tổng Danh Mục"
                                            stroke="#06b6d4" 
                                            strokeWidth={3}
                                            dot={false}
                                            activeDot={{ r: 6, fill: '#06b6d4', stroke: '#fff', strokeWidth: 2 }}
                                            style={{ filter: 'drop-shadow(0 0 8px rgba(6,182,212,0.6))' }}
                                        />
                                        {stockPortfolio.map((stock: any, i: number) => {
                                            const colors = ['#a855f7', '#ec4899', '#10b981', '#f59e0b', '#3b82f6'];
                                            const color = colors[i % colors.length];
                                            return (
                                                <Line 
                                                    key={stock.symbol}
                                                    type="monotone" 
                                                    dataKey={stock.symbol} 
                                                    name={stock.symbol}
                                                    stroke={color} 
                                                    strokeWidth={2}
                                                    strokeDasharray="4 4"
                                                    dot={false}
                                                    activeDot={{ r: 5, fill: color, stroke: '#0f172a', strokeWidth: 2 }}
                                                    style={{ filter: `drop-shadow(0 0 5px ${color}80)` }}
                                                />
                                            );
                                        })}
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                            
                            {/* Line overlap hint */}
                            {stockPortfolio.some((s1, i, arr) => arr.some((s2, j) => i !== j && s1.rate === s2.rate && s1.weight === s2.weight)) && (
                                <div className="mt-2 text-center text-[10px] text-amber-500/70 italic flex items-center justify-center gap-1.5">
                                    <Info className="w-3 h-3" />
                                    <span>Lưu ý: Các mã có kỳ vọng và tỷ trọng bằng nhau sẽ có đường tăng trưởng trùng lặp.</span>
                                </div>
                            )}
                        </div>

                        {/* Market Snapshot Column */}
                        <div className="lg:col-span-4 flex flex-col gap-6 glass-panel border-white/10 bg-[#0f172a]/40 p-6 rounded-[2.5rem] overflow-hidden">
                            {/* Header Section */}
                        <div className="flex items-center justify-between px-2">
                            <div className="flex items-center gap-3">
                                <div className="w-[30px] h-[30px] bg-[#00d1ff] rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/20 shrink-0">
                                    <Activity className="w-4 h-4 text-white" />
                                </div>
                                <div className="flex flex-col">
                                    <div className="flex items-center gap-2">
                                        <h2 className="text-[13px] font-black text-white uppercase tracking-tight">THỊ TRƯỜNG & TIN TỨC</h2>
                                        <Info className="w-3.5 h-3.5 text-slate-500 cursor-help" />
                                    </div>
                                    <div className="flex items-center gap-2 opacity-60">
                                        <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">DỮ LIỆU TRADINGVIEW</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* VN INDEX Special Card */}
                        <a 
                            href="https://vn.tradingview.com/symbols/HOSE-VNINDEX/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="glass-panel border-white/10 bg-[#0f172a]/60 p-4 rounded-3xl flex items-center justify-between group hover:bg-white/5 transition-all cursor-pointer relative overflow-hidden"
                        >
                            <div className="flex flex-col min-w-0">
                                <span className="text-[11px] font-bold text-white tracking-widest truncate">VN INDEX</span>
                                <span className="text-[8px] text-slate-500 font-medium truncate">Chỉ số chính HOSE</span>
                            </div>
                            <div className="flex items-center gap-2">
                                {loadingStocks['VNINDEX'] && !marketData['VNINDEX'] ? (
                                    <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                                ) : errorStocks['VNINDEX'] ? (
                                    <span className="text-[8px] text-rose-500 italic">Lỗi</span>
                                ) : (
                                    <div className="flex flex-col items-end">
                                        <span className={`text-[9px] font-bold font-mono ${(marketData['VNINDEX']?.percentChange || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                            {(marketData['VNINDEX']?.percentChange || 0) >= 0 ? '+' : ''}{(marketData['VNINDEX']?.percentChange || 0).toFixed(2)}%
                                        </span>
                                        <span className="text-sm font-bold text-white font-mono tracking-tight tabular-nums" style={{ fontVariantNumeric: 'tabular-nums' }}>
                                            {formatVNPrice(marketData['VNINDEX']?.close || marketData['VNINDEX']?.price, true)}
                                        </span>
                                    </div>
                                )}
                                <ArrowRightLeft className="w-3 h-3 text-slate-600 group-hover:text-white transition-colors rotate-90 shrink-0" />
                            </div>
                        </a>

                        {/* Selected Stocks List */}
                        <div className="space-y-2">
                            {stockPortfolio.map((stock: any) => {
                                const isExpanded = expandedStock === stock.symbol;
                                const data = marketData[stock.symbol];
                                const isLoading = loadingStocks[stock.symbol] && !data;
                                const isError = errorStocks[stock.symbol];
                                
                                const price = data?.price || data?.close || 0;
                                const change = data?.percentChange || 0;
                                const isUp = change > 0;
                                const isDown = change < 0;
                                const colorClass = isUp ? 'text-emerald-400' : isDown ? 'text-rose-400' : 'text-amber-500';

                                // Use real chart data if available, otherwise mock a flat line
                                const chartPoints = stockCharts[stock.symbol] || [];
                                const chartData = chartPoints.length > 0 ? chartPoints.map((p: any, idx: number) => ({
                                    time: p.time || idx.toString(),
                                    price: p.close || p.price || price
                                })) : [
                                    { time: '09:00', price: price * 0.99 },
                                    { time: '14:45', price: price },
                                ];

                                return (
                                    <div 
                                        key={stock.symbol}
                                        className={`glass-panel transition-all duration-300 overflow-hidden rounded-3xl ${isExpanded ? 'border-amber-500/50 bg-[#0f172a]/80 ring-1 ring-amber-500/20 shadow-2xl shadow-amber-500/5' : 'border-white/5 bg-[#0f172a]/40 hover:bg-white/5'}`}
                                    >
                                        {/* Card Header */}
                                        <div 
                                            className="p-3 flex items-center justify-between cursor-pointer"
                                            onClick={() => setExpandedStock(isExpanded ? null : stock.symbol)}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-[10px] shadow-inner shadow-black/40 transition-colors shrink-0 ${isExpanded ? 'bg-amber-500 text-slate-900 font-black' : 'bg-indigo-600/40 text-indigo-100 uppercase'}`}>
                                                    {stock.symbol.substring(0, 3)}
                                                </div>
                                                <div className="flex flex-col min-w-0">
                                                    <div className="flex items-center gap-1">
                                                        <span className="text-xs font-black text-white tracking-widest truncate">{stock.symbol}</span>
                                                        {isLoading && <Loader2 className="w-2 h-2 text-cyan-400 animate-spin shrink-0" />}
                                                    </div>
                                                    <span className="text-[9px] text-slate-500 font-medium truncate">{stock.name}</span>
                                                </div>
                                            </div>
                                            
                                            <div className="flex items-center gap-2 shrink-0">
                                                {!isExpanded ? (
                                                    <div className="flex items-center gap-2">
                                                        {isError ? (
                                                            <AlertCircle className="w-3 h-3 text-rose-500" />
                                                        ) : (
                                                            <div className="flex flex-col items-end">
                                                                <span className={`text-[9px] font-black font-mono leading-none ${colorClass}`}>
                                                                    {isUp ? '+' : ''}{change.toFixed(2)}%
                                                                </span>
                                                                <span className="text-[11px] font-bold text-white font-mono mt-0.5 tabular-nums" style={{ fontVariantNumeric: 'tabular-nums' }}>
                                                                    {formatVNPrice(price)}
                                                                </span>
                                                            </div>
                                                        )}
                                                        <ArrowRightLeft className="w-3.5 h-3.5 text-slate-600 rotate-90" />
                                                    </div>
                                                ) : (
                                                    <>
                                                        <div className="flex flex-col items-end">
                                                            <span className={`text-xl font-black font-mono tracking-tighter leading-none tabular-nums animate-in fade-in duration-500 ${colorClass}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                                                                {formatVNPrice(price)}
                                                            </span>
                                                            <span className={`text-[10px] font-bold mt-1 ${colorClass}`}>
                                                                {isUp ? '+' : ''}{change.toFixed(2)}%
                                                            </span>
                                                        </div>
                                                        <button className="p-1 hover:bg-white/10 rounded-full transition-colors">
                                                            <X className="w-4 h-4 text-slate-500 hover:text-white" />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        {/* Expanded Content */}
                                        {isExpanded && (
                                            <div className="px-5 pb-5 animate-in fade-in slide-in-from-top-2 duration-300">
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-2">
                                                    {/* Mini Chart */}
                                                    <div className="h-32 relative">
                                                        <div className="absolute left-0 top-0 bottom-6 flex flex-col justify-between text-[8px] text-slate-600 font-mono py-1 pointer-events-none">
                                                            <span>{formatVNPrice(data?.high || price * 1.01)}</span>
                                                            <span>{formatVNPrice(data?.low || price * 0.99)}</span>
                                                        </div>
                                                        <ResponsiveContainer width="100%" height="100%">
                                                            <AreaChart data={chartData}>
                                                                <defs>
                                                                    <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                                                                        <stop offset="5%" stopColor={isUp ? "#10b981" : "#f43f5e"} stopOpacity={0.3}/>
                                                                        <stop offset="95%" stopColor={isUp ? "#10b981" : "#f43f5e"} stopOpacity={0}/>
                                                                    </linearGradient>
                                                                </defs>
                                                                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                                                                <Area 
                                                                    type="monotone" 
                                                                    dataKey="price" 
                                                                    stroke={isUp ? "#10b981" : "#f43f5e"} 
                                                                    strokeWidth={2} 
                                                                    fill="url(#chartGradient)"
                                                                    animationDuration={1000}
                                                                />
                                                            </AreaChart>
                                                        </ResponsiveContainer>
                                                        <div className="flex justify-between text-[8px] text-slate-600 font-mono mt-1 px-1">
                                                            <span>09:00</span>
                                                            <span>{data?.lastTime || '14:45'}</span>
                                                        </div>
                                                    </div>

                                                    {/* Stats Grid */}
                                                    <div className="grid grid-cols-2 gap-y-3 gap-x-4">
                                                        {[
                                                            { label: 'Tham chiếu', value: formatVNPrice(data?.basicPrice), color: 'text-amber-500' },
                                                            { label: 'Mở cửa', value: formatVNPrice(data?.open), color: 'text-emerald-400' },
                                                            { label: 'Cao nhất', value: formatVNPrice(data?.high), color: 'text-emerald-400' },
                                                            { label: 'Thấp nhất', value: formatVNPrice(data?.low), color: 'text-rose-400' },
                                                            { label: 'Khối lượng', value: formatVNVolume(data?.accumulatedVol), color: 'text-white' },
                                                            { label: 'Giá trị', value: formatVNValue(data?.accumulatedVol ? price * 1000 * data.accumulatedVol : undefined), color: 'text-white' },
                                                        ].map((stat, idx) => (
                                                            <div key={idx} className="flex flex-col border-b border-white/5 pb-1">
                                                                <span className="text-[9px] text-slate-500 font-black uppercase tracking-tighter mb-0.5">{stat.label}</span>
                                                                <span className={`text-[11px] font-bold font-mono tracking-tight tabular-nums ${stat.color}`} style={{ fontVariantNumeric: 'tabular-nums' }}>{stat.value}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-2 gap-3 mt-6">
                                                    <button className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-white/10 hover:bg-amber-500/10 hover:border-amber-500/30 text-[10px] text-white font-black uppercase tracking-tight transition-all">
                                                        <Star className="w-3.5 h-3.5 text-amber-500" /> Thêm theo dõi
                                                    </button>
                                                    <a 
                                                        href={`https://vn.tradingview.com/symbols/HOSE-${stock.symbol}/`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 text-[10px] text-white font-black uppercase tracking-tight transition-all"
                                                    >
                                                        <TrendingUp className="w-3.5 h-3.5 text-indigo-400" /> Xem chi tiết
                                                    </a>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                        
                        <div className="flex items-center justify-center gap-2 mt-2 opacity-40">
                             <Info className="w-3 h-3 text-white" />
                             <span className="text-[9px] text-white font-medium italic">Nhấn vào mã cổ phiếu để xem giá hiện tại</span>
                        </div>
                    </div>
                </div>

                {/* Simulation Table Request (BẢNG MÔ PHỎNG) */}
                {stockPortfolio.length > 0 && (
                    <div className="glass-panel rounded-[2.5rem] overflow-hidden relative bg-[#0f172a]">
                        <div className="p-8">
                            <h3 className="text-sm font-black text-white uppercase tracking-[0.2em] flex items-center gap-2 drop-shadow-md mb-6">
                                <Layers className="w-5 h-5 text-purple-400" /> BẢNG TỔNG HỢP MÔ PHỎNG KỲ VỌNG
                            </h3>
                            <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#060b14] shadow-2xl">
                                <table className="w-full text-center text-[11px] border-collapse font-bold">
                                    <thead>
                                        <tr className="text-slate-500 uppercase text-[9px] tracking-widest bg-white/[0.03] border-b border-white/10 font-bold">
                                            <th className="px-4 py-5 font-bold">Mã</th>
                                            <th className="px-4 py-5 font-bold border-l border-white/5 flex flex-col items-center justify-center"><span className="text-emerald-400">Lãi suất</span><span>(kỳ vọng)</span></th>
                                            <th className="px-4 py-5 font-bold border-l border-white/5">Đầu tư/tháng</th>
                                            <th className="px-4 py-5 font-bold border-l border-white/5">Sau 10 năm</th>
                                            <th className="px-4 py-5 font-bold border-l border-white/5">Sau 20 năm</th>
                                            <th className="px-4 py-5 font-bold border-l border-white/5">Sau 30 năm</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {simulation.stockDetails.map((stock: any, i: number) => {
                                            const colors = ['#00d1ff', '#ff9900', '#00ff94', '#ffcc00', '#8b5cf6'];
                                            const rowColor = colors[i % colors.length];
                                            const fvFormatter = (v: number) => v >= 1_000_000_000 ? `${(v/1_000_000_000).toFixed(2)} tỷ` : `${(v/1_000_000).toFixed(1)} triệu`;
                                            return (
                                                <tr key={i} className="hover:bg-white/[0.04] transition-colors group">
                                                    <td className="px-4 py-4 font-bold tracking-widest text-[12px]" style={{ color: rowColor }}>{stock.symbol}</td>
                                                    <td className="px-4 py-4 font-mono font-bold text-emerald-400 border-l border-white/5 text-[12px]">{stock.rate ?? 18}%</td>
                                                    <td className="px-4 py-4 font-mono font-bold text-slate-200 border-l border-white/5 text-[12px]">{formatCurrency(stock.monthly)}</td>
                                                    <td className="px-4 py-4 font-mono font-bold border-l border-white/5 text-[12px]" style={{ color: `${rowColor}dd` }}>{fvFormatter(stock.fv10)}</td>
                                                    <td className="px-4 py-4 font-mono font-bold border-l border-white/5 text-[12px]" style={{ color: `${rowColor}ee` }}>{fvFormatter(stock.fv20)}</td>
                                                    <td className="px-4 py-4 font-mono font-bold border-l border-white/5 text-[12px]" style={{ color: rowColor }}>{fvFormatter(stock.fv30)}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                    <tfoot className="border-t border-white/20 bg-[#0f172a]/80">
                                        <tr>
                                            <td className="px-4 py-5 font-black uppercase tracking-widest text-cyan-400 text-[10px]">Tổng danh mục</td>
                                            <td className="px-4 py-5 font-mono text-emerald-400 font-bold border-l border-white/5 text-[11px]">
                                                {simulation.avgStockRate.toFixed(1)}%
                                            </td>
                                            <td className="px-4 py-5 font-mono text-white font-bold border-l border-white/5 text-[11px]">
                                                {formatCurrency(simulation.monthlyInvestment * (simulation.allocationData.find(a => a.key === 'stock')?.weight || 0))}
                                            </td>
                                            {(() => {
                                                let total10 = 0, total20 = 0, total30 = 0;
                                                simulation.stockDetails.forEach((s: any) => { total10 += s.fv10; total20 += s.fv20; total30 += s.fv30; });
                                                const fvFormatter = (v: number) => v >= 1_000_000_000 ? `${(v/1_000_000_000).toFixed(2)} tỷ` : `${(v/1_000_000).toFixed(1)} triệu`;
                                                return (
                                                    <>
                                                        <td className="px-4 py-5 font-mono text-cyan-400 font-bold border-l border-white/5 text-[11px]">{fvFormatter(total10)}</td>
                                                        <td className="px-4 py-5 font-mono text-amber-400 font-bold border-l border-white/5 text-[11px]">{fvFormatter(total20)}</td>
                                                        <td className="px-4 py-5 font-mono text-purple-400 font-black border-l border-white/5 text-[12px] scale-105 drop-shadow-[0_0_10px_rgba(168,85,247,0.5)]">{fvFormatter(total30)}</td>
                                                    </>
                                                );
                                            })()}
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
        </div>

        {/* Section 3: Aggregate Growth */}
        <div className="space-y-6">
            <div className="glass-panel rounded-3xl overflow-hidden">
                 <div className="p-6 border-b border-white/5 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-amber-500 uppercase tracking-widest flex items-center gap-2">
                        3. Tổng hợp đầu tư
                    </h2>
                </div>
                 {/* Line Chart */}
                 <div className="p-6">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h3 className="text-sm font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-2">
                                <TrendingUp className="w-5 h-5 text-cyan-400" /> Biểu đồ tăng trưởng tài sản
                            </h3>
                            <p className="text-[11px] text-slate-400 font-mono mt-1.5 ml-7">
                                Công thức: FV = PV(1+r)^n + PMT × [(1+r)^n - 1]/r
                            </p>
                        </div>
                        <div className="flex bg-slate-900/50 rounded-lg p-1 border border-white/5 shrink-0">
                            {[10, 20, 30].map(period => (
                                <button
                                    key={period}
                                    onClick={() => setChartPeriod(period)}
                                    className={`px-3 py-1 text-[10px] font-bold uppercase rounded-md transition-colors ${chartPeriod === period ? 'bg-cyan-500 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                                >
                                    {period} Năm
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="h-[400px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={simulation.timeline} margin={{ top: 10, right: 30, left: 20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                                <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} tickFormatter={(v) => `${(v/1000000000).toFixed(0)} tỷ`} />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)', padding: '12px' }}
                                    itemStyle={{ fontSize: '13px', padding: '4px 0' }}
                                    labelStyle={{ fontSize: '12px', color: '#94a3b8', marginBottom: '8px', fontWeight: 'bold', textTransform: 'uppercase' }}
                                    formatter={(v: number) => formatCurrency(v)}
                                    itemSorter={(item: any) => {
                                        if (!item) return 99;
                                        const order = ['Tổng danh mục', 'Chứng khoán', 'Vàng', 'Tiền gửi tiết kiệm', 'USD', 'Tiền mặt'];
                                        const index = order.indexOf(item.name || item.dataKey);
                                        return index !== -1 ? index : 99;
                                    }}
                                />
                                <Legend 
                                    {...({
                                        payload: [
                                            { value: 'Tổng danh mục', type: 'circle', id: 'Tổng danh mục', color: '#06b6d4' },
                                            ...DEFAULT_ALLOCATION.map(a => ({ value: a.name, type: 'circle', id: a.name, color: a.color }))
                                        ]
                                    } as any)}
                                    verticalAlign="top" 
                                    wrapperStyle={{ fontSize: '11px', paddingBottom: '20px' }} 
                                    iconType="circle" 
                                    iconSize={6} 
                                />
                                <Line type="monotone" dataKey="Tổng danh mục" stroke="#06b6d4" strokeWidth={2.5} dot={false} activeDot={{ r: 6, fill: '#06b6d4', stroke: '#0f172a', strokeWidth: 2 }} />
                                {DEFAULT_ALLOCATION.map((a, i) => (
                                    <Line key={i} type="monotone" dataKey={a.name} stroke={a.color} strokeWidth={2} dot={false} activeDot={{ r: 5, fill: a.color, stroke: '#0f172a', strokeWidth: 2 }} />
                                ))}
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                 </div>
            </div>
            
            {/* Grid for Forecast Table & News */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                 <div className="lg:col-span-2 glass-panel rounded-3xl overflow-hidden h-full w-full">
                    <table className="w-full text-left text-[12px]">
                            <thead>
                                <tr className="text-slate-500 uppercase text-[9px] tracking-widest border-b border-white/5">
                                    <th className="px-5 py-3 font-bold">Tài sản</th>
                                    <th className="px-5 py-3 font-bold">Lãi suất</th>
                                    <th className="px-5 py-3 font-bold">Tỷ trọng</th>
                                    <th className="px-5 py-3 font-bold">10 Năm</th>
                                    <th className="px-5 py-3 font-bold">20 Năm</th>
                                    <th className="px-5 py-3 font-bold">30 Năm</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {simulation.allocationData.map((a, i) => {
                                    const formatFV = (v: number) => v >= 1_000_000_000 ? `${(v / 1_000_000_000).toFixed(2)} tỷ` : `${(v / 1_000_000).toFixed(1)} triệu`;
                                    return (
                                        <tr key={i} className="hover:bg-white/[0.01] group">
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-2.5 pl-1">
                                                    <div className="w-1.5 h-3.5 rounded-full" style={{ backgroundColor: a.color }} />
                                                    <span className="font-bold text-slate-200 tracking-tight text-[12px]">{a.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 text-white text-[11px] font-bold">{a.rate.toFixed(1)}%/năm</td>
                                            <td className="px-5 py-3.5 text-white text-[11px]">{(a.weight * 100).toFixed(0)}%</td>
                                            <td className="px-5 py-3.5 font-sans text-[12px] font-bold text-white group-hover:text-cyan-400 transition-colors">{formatFV(a.fv10)}</td>
                                            <td className="px-5 py-3.5 font-sans text-[12px] font-bold text-white group-hover:text-emerald-400 transition-colors">{formatFV(a.fv20)}</td>
                                            <td className="px-5 py-3.5 font-sans text-[12px] font-bold text-white group-hover:text-amber-400 transition-colors">{formatFV(a.fv30)}</td>
                                        </tr>
                                    )
                                })}
                                <tr className="bg-cyan-500/5 hover:bg-cyan-500/10 transition-colors group border-t border-white/10">
                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-1.5 h-4 rounded-full bg-cyan-400" />
                                            <span className="font-black text-cyan-400 tracking-tight uppercase text-[12px]">Tổng danh mục</span>
                                        </div>
                                    </td>
                                    <td className="px-5 py-4 text-white font-bold text-[10px]"></td>
                                    <td className="px-5 py-4 text-white font-bold text-[11px]">{(simulation.allocationData.reduce((sum, item) => sum + item.weight, 0) * 100).toFixed(0)}%</td>
                                    {(() => {
                                        const formatFV = (v: number) => v >= 1_000_000_000 ? `${(v / 1_000_000_000).toFixed(2)} tỷ` : `${(v / 1_000_000).toFixed(1)} triệu`;
                                        return (
                                            <>
                                                <td className="px-5 py-4 font-sans text-[12px] text-white font-bold">{formatFV(simulation.forecastResults[0].total)}</td>
                                                <td className="px-5 py-4 font-sans text-[12px] text-white font-bold">{formatFV(simulation.forecastResults[1].total)}</td>
                                                <td className="px-5 py-4 font-sans text-[12px] text-white font-bold">{formatFV(simulation.forecastResults[2].total)}</td>
                                            </>
                                        )
                                    })()}
                                </tr>
                            </tbody>
                            <tfoot className="bg-slate-900/80 border-t border-white/10 text-[11px] italic text-[#f6f180]">
                                <tr>
                                    <td colSpan={6} className="px-6 py-3 text-center">* Dự báo dựa trên lãi suất kỳ vọng cố định và tái đầu tư lợi nhuận.</td>
                                </tr>
                            </tfoot>
                        </table>
                </div>
                <div className="lg:col-span-1">
                    <FinancialNewsWidget />
                </div>
            </div>
        </div>

        {/* Section 4: Visual Asset Growth Simulation (User Requested Image) */}
        <div className="glass-panel rounded-3xl overflow-hidden mt-8">
            <div className="p-8 bg-[#0a0f1e]">
                <h2 className="text-lg font-black text-white uppercase tracking-widest mb-8 border-l-4 border-indigo-500 pl-4">
                    MÔ PHỎNG TĂNG TRƯỞNG TÀI SẢN
                </h2>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                    {/* Left: Controls & Metrics */}
                    <div className="lg:col-span-4 space-y-8">
                        <div className="flex bg-[#161b2e] rounded-xl p-1 border border-white/5 w-fit">
                            {[10, 20, 30].map(period => (
                                <button
                                    key={period}
                                    onClick={() => setChartPeriod(period)}
                                    className={`px-6 py-2 text-xs font-black uppercase rounded-lg transition-all ${chartPeriod === period ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                                >
                                    {period} NĂM
                                </button>
                            ))}
                        </div>

                        <div className="space-y-6">
                            {(() => {
                                const years = chartPeriod;
                                const monthly = simulation.monthlyInvestment;
                                const totalVested = initialBalance + (monthly * 12 * years);
                                const stockMonthlyTotal = monthly * (allocations['stock'] || 0);
                                const stockPVTotal = initialBalance * (allocations['stock'] || 0);
                                
                                // Precise calculation by summing each asset (and each stock)
                                let portfolioValue = 0;
                                simulation.allocationData.forEach(a => {
                                    if (a.key === 'stock' && stockPortfolio.length > 0) {
                                        stockPortfolio.forEach(s => {
                                            const sMonthly = stockMonthlyTotal * s.weight;
                                            const sPV = stockPVTotal * s.weight;
                                            const stockRate = s.rate ?? (rates['stock'] || 18);
                                            portfolioValue += calculateFV(sPV, sMonthly, stockRate, years);
                                        });
                                    } else {
                                        portfolioValue += calculateFV(a.pv, monthly * a.weight, a.rate, years);
                                    }
                                });

                                const netProfit = portfolioValue - totalVested;
                                const roi = totalVested > 0 ? (netProfit / totalVested) * 100 : 0;
                                const cagr = totalVested > 0 ? (Math.pow(portfolioValue / totalVested, 1 / years) - 1) * 100 : 0;

                                return (
                                    <>
                                        <div className="flex items-center justify-between text-[11px] py-2 border-b border-white/5">
                                            <span className="text-slate-500 font-bold uppercase tracking-widest">Tổng vốn đầu tư</span>
                                            <span className="text-white font-black">{formatCurrency(totalVested)}</span>
                                        </div>
                                        <div className="flex items-center justify-between text-[11px] py-2 border-b border-white/5">
                                            <span className="text-slate-500 font-bold uppercase tracking-widest">Giá trị sau {years} năm</span>
                                            <span className="text-white font-black">{formatCurrency(portfolioValue)}</span>
                                        </div>
                                        <div className="flex items-center justify-between text-[11px] py-2 border-b border-white/5">
                                            <span className="text-slate-500 font-bold uppercase tracking-widest">Lợi nhuận ròng</span>
                                            <span className="text-emerald-400 font-black">{formatCurrency(netProfit)}</span>
                                        </div>
                                        <div className="flex items-center justify-between text-[11px] py-2">
                                            <span className="text-slate-500 font-bold uppercase tracking-widest">ROI</span>
                                            <span className="text-purple-400 font-black text-sm">{roi.toFixed(1)}%</span>
                                        </div>
                                    </>
                                );
                            })()}
                        </div>
                    </div>

                    {/* Right: Chart Area */}
                    <div className="lg:col-span-8 h-[400px] relative">
                         <div className="absolute top-0 right-0 flex items-center gap-6 z-10 text-[10px] font-bold uppercase tracking-widest">
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-1 bg-blue-500 rounded-full" />
                                <span className="text-slate-300">Tổng vốn đã đầu tư</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-1 bg-purple-500 rounded-full" />
                                <span className="text-slate-300">Giá trị danh mục</span>
                            </div>
                        </div>

                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart 
                                data={simulation.timeline}
                                margin={{ top: 40, right: 10, left: 10, bottom: 0 }}
                            >
                                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                                <XAxis 
                                    dataKey="year" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#64748b', fontSize: 10 }}
                                />
                                <YAxis 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#64748b', fontSize: 10 }}
                                    tickFormatter={(v) => v >= 1000000000 ? `${(v/1000000000).toFixed(0)}B` : `${(v/1000000).toFixed(0)}M`}
                                />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '12px' }}
                                    labelStyle={{ color: '#94a3b8', marginBottom: '8px', fontWeight: 'bold' }}
                                    itemStyle={{ padding: '2px 0' }}
                                    formatter={(v: number) => Math.round(v).toLocaleString() + ' đ'}
                                />
                                <Line 
                                    type="monotone" 
                                    name="Tổng vốn đã đầu tư"
                                    dataKey="vested" 
                                    stroke="#3b82f6" 
                                    strokeWidth={3} 
                                    dot={{ r: 4, fill: '#3b82f6' }} 
                                    activeDot={{ r: 6 }} 
                                />
                                <Line 
                                    type="monotone" 
                                    name="Giá trị danh mục"
                                    dataKey="value" 
                                    stroke="#a855f7" 
                                    strokeWidth={4} 
                                    dot={{ r: 5, fill: '#a855f7' }} 
                                    activeDot={{ r: 8 }} 
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="mt-12 p-4 bg-indigo-500/5 rounded-xl border border-indigo-500/10 flex items-center gap-4">
                    <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center">
                        <Info className="w-5 h-5 text-indigo-400" />
                    </div>
                    <p className="text-xs text-slate-400">
                        {(() => {
                           const currentFV = simulation.forecastResults.find(f => f.years === chartPeriod)?.total || 0;
                           const currentVested = initialBalance + (simulation.monthlyInvestment * 12 * chartPeriod);
                           const currentCAGR = currentVested > 0 ? (Math.pow(currentFV / currentVested, 1 / chartPeriod) - 1) * 100 : 0;
                           return (
                             <>
                               Kết quả mô phỏng dựa trên đóng góp hàng tháng <span className="text-indigo-400 font-bold">{formatCurrency(simulation.monthlyInvestment)}</span> đều đặn trong {chartPeriod} năm.
                             </>
                           );
                        })()}
                    </p>
                </div>
            </div>
        </div>

        <div className="flex items-center gap-3 p-4 bg-slate-900/50 border border-white/5 rounded-2xl text-[10px] italic text-[#f1ed8e]">
            <Info className="w-4 h-4 shrink-0 text-[#f1ed8e]/80" />
            Lưu ý: Mô phỏng dựa trên công thức toán học và lãi suất bạn cài đặt. Hiệu quả đầu tư thực tế phụ thuộc vào biến động thị trường và không được bảo đảm. Các hệ số tăng trưởng mang tính chất tham khảo cho kế hoạch dài hạn.
        </div>
      </div>
    </div>
  );
}

