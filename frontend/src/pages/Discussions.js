import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Eye, MessageSquare, ThumbsUp } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function Discussions({ user }) {
  const [discussions, setDiscussions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    category: "stocks",
    stock_symbol: "",
    tags: "",
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetchDiscussions();
  }, []);

  const fetchDiscussions = async (search = "") => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const url = search
        ? `${BACKEND_URL}/api/discussions?search=${encodeURIComponent(search)}`
        : `${BACKEND_URL}/api/discussions`;
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setDiscussions(data);
      }
    } catch (error) {
      toast.error("Error loading discussions");
    } finally {
      setLoading(false);
    }
  };

  const createDiscussion = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const tags = formData.tags ? formData.tags.split(",").map(t => t.trim()) : [];
      const params = new URLSearchParams({
        title: formData.title,
        content: formData.content,
        category: formData.category,
        stock_symbol: formData.stock_symbol || "",
        tags: JSON.stringify(tags),
      }).toString();

      const response = await fetch(`${BACKEND_URL}/api/discussions?${params}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        toast.success("Discussion created!");
        setOpen(false);
        setFormData({ title: "", content: "", category: "stocks", stock_symbol: "", tags: "" });
        fetchDiscussions();
      } else {
        toast.error("Failed to create discussion");
      }
    } catch (error) {
      toast.error("Error creating discussion");
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchDiscussions(searchTerm);
  };

  const categoryColors = {
    stocks: "bg-cyan-100 text-cyan-700",
    crypto: "bg-purple-100 text-purple-700",
    forex: "bg-emerald-100 text-emerald-700",
    options: "bg-orange-100 text-orange-700",
    general: "bg-slate-100 text-slate-700",
  };

  return (
    <Layout user={user}>
      <div className="space-y-6" data-testid="discussions-page">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk' }}>
              Discussions
            </h1>
            <p className="text-slate-600">Share insights and ask questions</p>
          </div>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="btn-primary" data-testid="create-discussion-button">
                <Plus className="w-4 h-4 mr-2" />
                New Discussion
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl" data-testid="create-discussion-dialog">
              <DialogHeader>
                <DialogTitle>Create Discussion</DialogTitle>
              </DialogHeader>
              <form onSubmit={createDiscussion} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Title</label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="What's your discussion about?"
                    required
                    data-testid="discussion-title-input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Content</label>
                  <Textarea
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    placeholder="Share your thoughts..."
                    rows={6}
                    required
                    data-testid="discussion-content-input"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Category</label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => setFormData({ ...formData, category: value })}
                    >
                      <SelectTrigger data-testid="discussion-category-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="stocks">Stocks</SelectItem>
                        <SelectItem value="crypto">Crypto</SelectItem>
                        <SelectItem value="forex">Forex</SelectItem>
                        <SelectItem value="options">Options</SelectItem>
                        <SelectItem value="general">General</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Stock Symbol (optional)</label>
                    <Input
                      value={formData.stock_symbol}
                      onChange={(e) => setFormData({ ...formData, stock_symbol: e.target.value.toUpperCase() })}
                      placeholder="e.g., AAPL"
                      data-testid="discussion-symbol-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Tags (comma separated)</label>
                  <Input
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                    placeholder="e.g., analysis, earnings, technical"
                    data-testid="discussion-tags-input"
                  />
                </div>

                <Button type="submit" className="w-full" data-testid="submit-discussion-button">
                  Create Discussion
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <Card className="glass-card">
          <CardContent className="p-4">
            <form onSubmit={handleSearch} className="flex space-x-2">
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search discussions..."
                className="flex-1"
                data-testid="search-discussions-input"
              />
              <Button type="submit" data-testid="search-discussions-button">
                <Search className="w-4 h-4 mr-2" />
                Search
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Discussions list */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600"></div>
          </div>
        ) : (
          <div className="space-y-4">
            {discussions.map((disc) => (
              <Card
                key={disc.id}
                className="glass-card hover:shadow-lg transition-all cursor-pointer"
                onClick={() => navigate(`/discussions/${disc.id}`)}
                data-testid={`discussion-card-${disc.id}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold mb-2">{disc.title}</h3>
                      <p className="text-slate-600 line-clamp-2 mb-3">{disc.content}</p>
                      <div className="flex items-center space-x-4 text-sm">
                        <span className="font-medium text-cyan-600">{disc.username}</span>
                        {disc.stock_symbol && (
                          <span className="px-2 py-1 bg-cyan-100 text-cyan-700 rounded-full text-xs font-semibold">
                            ${disc.stock_symbol}
                          </span>
                        )}
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${categoryColors[disc.category]}`}>
                          {disc.category}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-6 text-sm text-slate-500">
                    <div className="flex items-center space-x-1">
                      <Eye className="w-4 h-4" />
                      <span>{disc.views}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <MessageSquare className="w-4 h-4" />
                      <span>{disc.comments_count}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <ThumbsUp className="w-4 h-4" />
                      <span>{disc.likes}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {!loading && discussions.length === 0 && (
          <Card className="glass-card p-12 text-center">
            <MessageSquare className="w-16 h-16 mx-auto mb-4 text-slate-400" />
            <h3 className="text-xl font-semibold mb-2">No discussions found</h3>
            <p className="text-slate-600 mb-4">Start a discussion to get the conversation going!</p>
            <Button onClick={() => setOpen(true)}>Create Discussion</Button>
          </Card>
        )}
      </div>
    </Layout>
  );
}
