import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, TrendingUp, BarChart, DollarSign } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function Resources({ user }) {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    fetchResources();
  }, []);

  const fetchResources = async (category = null) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const url = category && category !== "all"
        ? `${BACKEND_URL}/api/resources?category=${category}`
        : `${BACKEND_URL}/api/resources`;
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setResources(data);
      }
    } catch (error) {
      toast.error("Error loading resources");
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    fetchResources(category);
  };

  const difficultyColors = {
    beginner: "bg-green-100 text-green-700",
    intermediate: "bg-yellow-100 text-yellow-700",
    advanced: "bg-red-100 text-red-700",
  };

  const categoryIcons = {
    basics: BookOpen,
    technical: TrendingUp,
    fundamental: BarChart,
    risk: DollarSign,
  };

  // Mock data for initial display
  const mockResources = [
    {
      id: "1",
      title: "Introduction to Stock Trading",
      content: "Learn the fundamentals of stock trading, including market orders, limit orders, and basic strategies for beginners.",
      category: "basics",
      difficulty: "beginner",
      tags: ["stocks", "basics", "orders"],
      views: 1250,
      likes: 89,
    },
    {
      id: "2",
      title: "Technical Analysis: Chart Patterns",
      content: "Master common chart patterns like head and shoulders, double tops, triangles, and how to identify trend reversals.",
      category: "technical",
      difficulty: "intermediate",
      tags: ["technical", "charts", "patterns"],
      views: 980,
      likes: 67,
    },
    {
      id: "3",
      title: "Fundamental Analysis Guide",
      content: "Understand financial statements, P/E ratios, earnings reports, and how to evaluate a company's true value.",
      category: "fundamental",
      difficulty: "intermediate",
      tags: ["fundamental", "valuation", "earnings"],
      views: 856,
      likes: 54,
    },
    {
      id: "4",
      title: "Risk Management Strategies",
      content: "Learn how to protect your capital with stop losses, position sizing, portfolio diversification, and risk-reward ratios.",
      category: "risk",
      difficulty: "beginner",
      tags: ["risk", "management", "protection"],
      views: 745,
      likes: 61,
    },
    {
      id: "5",
      title: "Advanced Options Trading",
      content: "Deep dive into options strategies including spreads, straddles, iron condors, and volatility trading.",
      category: "technical",
      difficulty: "advanced",
      tags: ["options", "advanced", "strategies"],
      views: 623,
      likes: 45,
    },
  ];

  const displayResources = resources.length > 0 ? resources : mockResources;

  return (
    <Layout user={user}>
      <div className="space-y-6" data-testid="resources-page">
        <div>
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk' }}>
            Educational Resources
          </h1>
          <p className="text-slate-600">Learn trading strategies and market analysis</p>
        </div>

        <Tabs value={selectedCategory} onValueChange={handleCategoryChange} className="w-full">
          <TabsList className="grid w-full grid-cols-5 mb-6">
            <TabsTrigger value="all" data-testid="tab-all">All</TabsTrigger>
            <TabsTrigger value="basics" data-testid="tab-basics">Basics</TabsTrigger>
            <TabsTrigger value="technical" data-testid="tab-technical">Technical</TabsTrigger>
            <TabsTrigger value="fundamental" data-testid="tab-fundamental">Fundamental</TabsTrigger>
            <TabsTrigger value="risk" data-testid="tab-risk">Risk Mgmt</TabsTrigger>
          </TabsList>
        </Tabs>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {displayResources.map((resource) => {
              const Icon = categoryIcons[resource.category] || BookOpen;
              return (
                <Card key={resource.id} className="glass-card hover:shadow-lg transition-all" data-testid={`resource-card-${resource.id}`}>
                  <CardHeader>
                    <div className="flex items-start justify-between mb-2">
                      <div className="p-3 bg-gradient-to-br from-cyan-100 to-blue-100 rounded-xl">
                        <Icon className="w-6 h-6 text-cyan-600" />
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${difficultyColors[resource.difficulty]}`}>
                        {resource.difficulty}
                      </span>
                    </div>
                    <CardTitle className="text-xl">{resource.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-600 mb-4">{resource.content}</p>
                    
                    {resource.tags && resource.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {resource.tags.map((tag, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-4 border-t">
                      <div className="flex items-center space-x-4 text-sm text-slate-500">
                        <span>{resource.views} views</span>
                        <span>•</span>
                        <span>{resource.likes} likes</span>
                      </div>
                      <Button size="sm" variant="outline">Read More</Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
