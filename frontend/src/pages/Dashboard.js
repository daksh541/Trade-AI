import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TrendingUp, TrendingDown, MessageSquare, Users, BookOpen, Search } from "lucide-react";
import { toast } from "sonner";
import StockChart from "@/components/StockChart";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function Dashboard({ user }) {
  const [symbol, setSymbol] = useState("AAPL");
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(false);
  const [news, setNews] = useState([]);
  const [discussions, setDiscussions] = useState([]);
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    fetchQuote(symbol);
    fetchNews();
    fetchDiscussions();
  }, []);

  const fetchQuote = async (sym) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BACKEND_URL}/api/market/quote/${sym}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setQuote(data);
      } else {
        toast.error("Failed to fetch stock quote");
      }
    } catch (error) {
      toast.error("Error fetching stock data");
    } finally {
      setLoading(false);
    }
  };

  const fetchNews = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BACKEND_URL}/api/market/news`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setNews(data);
      }
    } catch (error) {
      console.error("Error fetching news:", error);
    }
  };

  const fetchDiscussions = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BACKEND_URL}/api/discussions?limit=5`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setDiscussions(data);
      }
    } catch (error) {
      console.error("Error fetching discussions:", error);
    }
  };

  const getAiAnalysis = async () => {
    if (!symbol) return;
    setAiLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${BACKEND_URL}/api/ai/analyze?symbol=${symbol}&question=Provide a brief analysis of this stock's current performance and outlook`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (response.ok) {
        const data = await response.json();
        setAiAnalysis(data.analysis);
      } else {
        toast.error("Failed to get AI analysis");
      }
    } catch (error) {
      toast.error("Error getting AI analysis");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchQuote(symbol.toUpperCase());
  };

  const isPositive = quote?.change >= 0;

  return (
    <Layout user={user}>
      <div className="space-y-6" data-testid="dashboard">
        {/* Welcome Section */}
        <div className="glass-card p-6 rounded-2xl">
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk' }}>
            Welcome back, {user.username}!
          </h1>
          <p className="text-slate-600">Here's what's happening in the markets today</p>
        </div>

        {/* Stock Search */}
        <Card className="glass-card" data-testid="stock-search-card">
          <CardHeader>
            <CardTitle>Market Data</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="flex space-x-2 mb-6">
              <Input
                type="text"
                placeholder="Enter stock symbol (e.g., AAPL)"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                className="flex-1"
                data-testid="stock-symbol-input"
              />
              <Button type="submit" disabled={loading} data-testid="search-stock-button">
                <Search className="w-4 h-4 mr-2" />
                Search
              </Button>
            </form>

            {loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600"></div>
              </div>
            ) : quote ? (
              <div className="space-y-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-3xl font-bold mb-2">{quote.symbol}</h2>
                    <p className="text-5xl font-bold mb-2">${quote.price?.toFixed(2)}</p>
                    <div className={`flex items-center space-x-2 ${isPositive ? 'text-emerald-600' : 'text-red-600'}`}>
                      {isPositive ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                      <span className="text-xl font-semibold">
                        {isPositive ? '+' : ''}{quote.change?.toFixed(2)} ({quote.changePercent})
                      </span>
                    </div>
                  </div>
                  <Button onClick={getAiAnalysis} disabled={aiLoading} data-testid="ai-analysis-button">
                    {aiLoading ? "Analyzing..." : "AI Analysis"}
                  </Button>
                </div>

                {aiAnalysis && (
                  <div className="bg-gradient-to-br from-cyan-50 to-blue-50 p-4 rounded-lg border border-cyan-200" data-testid="ai-analysis-result">
                    <h3 className="font-semibold mb-2 flex items-center">
                      <span className="mr-2">AI Analysis</span>
                    </h3>
                    <p className="text-slate-700 whitespace-pre-wrap">{aiAnalysis}</p>
                  </div>
                )}

                <StockChart symbol={symbol} />
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="glass-card hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Active Discussions</p>
                  <p className="text-3xl font-bold">{discussions.length}</p>
                </div>
                <div className="p-3 bg-cyan-100 rounded-xl">
                  <MessageSquare className="w-6 h-6 text-cyan-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Your Reputation</p>
                  <p className="text-3xl font-bold">{user.reputation}</p>
                </div>
                <div className="p-3 bg-emerald-100 rounded-xl">
                  <Users className="w-6 h-6 text-emerald-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Learning Resources</p>
                  <p className="text-3xl font-bold">50+</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-xl">
                  <BookOpen className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* News and Discussions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Market News</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {news.map((item) => (
                  <div key={item.id} className="p-4 bg-white rounded-lg border border-slate-200 hover:border-cyan-300 transition-colors">
                    <h4 className="font-semibold mb-1">{item.title}</h4>
                    <p className="text-sm text-slate-600 mb-2">{item.summary}</p>
                    <p className="text-xs text-slate-500">{item.source}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Recent Discussions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {discussions.map((disc) => (
                  <div key={disc.id} className="p-4 bg-white rounded-lg border border-slate-200 hover:border-cyan-300 transition-colors cursor-pointer"
                    onClick={() => window.location.href = `/discussions/${disc.id}`}>
                    <h4 className="font-semibold mb-1">{disc.title}</h4>
                    <div className="flex items-center space-x-4 text-sm text-slate-500">
                      <span>{disc.username}</span>
                      <span>•</span>
                      <span>{disc.views} views</span>
                      <span>•</span>
                      <span>{disc.comments_count} comments</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
