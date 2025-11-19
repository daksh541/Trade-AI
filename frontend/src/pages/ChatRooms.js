import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Users, MessageSquare } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function ChatRooms({ user }) {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "stocks",
    stock_symbol: "",
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BACKEND_URL}/api/rooms`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setRooms(data);
      }
    } catch (error) {
      toast.error("Error loading chat rooms");
    } finally {
      setLoading(false);
    }
  };

  const createRoom = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams(formData).toString();
      const response = await fetch(`${BACKEND_URL}/api/rooms?${params}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const newRoom = await response.json();
        toast.success("Chat room created!");
        setOpen(false);
        setFormData({ name: "", description: "", category: "stocks", stock_symbol: "" });
        fetchRooms();
      } else {
        toast.error("Failed to create room");
      }
    } catch (error) {
      toast.error("Error creating room");
    }
  };

  const joinRoom = async (roomId) => {
    try {
      const token = localStorage.getItem("token");
      await fetch(`${BACKEND_URL}/api/rooms/${roomId}/join`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      navigate(`/chat/${roomId}`);
    } catch (error) {
      toast.error("Error joining room");
    }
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
      <div className="space-y-6" data-testid="chat-rooms-page">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk' }}>
              Chat Rooms
            </h1>
            <p className="text-slate-600">Connect with traders in real-time discussions</p>
          </div>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="btn-primary" data-testid="create-room-button">
                <Plus className="w-4 h-4 mr-2" />
                Create Room
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="create-room-dialog">
              <DialogHeader>
                <DialogTitle>Create Chat Room</DialogTitle>
              </DialogHeader>
              <form onSubmit={createRoom} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Room Name</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., AAPL Bulls"
                    required
                    data-testid="room-name-input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Description</label>
                  <Input
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="What's this room about?"
                    required
                    data-testid="room-description-input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Category</label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger data-testid="room-category-select">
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
                    data-testid="room-symbol-input"
                  />
                </div>

                <Button type="submit" className="w-full" data-testid="submit-room-button">
                  Create Room
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => (
              <Card
                key={room.id}
                className="glass-card hover:shadow-lg transition-all cursor-pointer"
                onClick={() => joinRoom(room.id)}
                data-testid={`room-card-${room.id}`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <CardTitle className="text-xl">{room.name}</CardTitle>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${categoryColors[room.category]}`}>
                      {room.category}
                    </span>
                  </div>
                  {room.stock_symbol && (
                    <div className="text-sm font-semibold text-cyan-600">${room.stock_symbol}</div>
                  )}
                </CardHeader>
                <CardContent>
                  <p className="text-slate-600 text-sm mb-4">{room.description}</p>
                  <div className="flex items-center space-x-4 text-sm text-slate-500">
                    <div className="flex items-center space-x-1">
                      <Users className="w-4 h-4" />
                      <span>{room.participants?.length || 0}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <MessageSquare className="w-4 h-4" />
                      <span>Active</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {!loading && rooms.length === 0 && (
          <Card className="glass-card p-12 text-center">
            <MessageSquare className="w-16 h-16 mx-auto mb-4 text-slate-400" />
            <h3 className="text-xl font-semibold mb-2">No chat rooms yet</h3>
            <p className="text-slate-600 mb-4">Be the first to create one!</p>
            <Button onClick={() => setOpen(true)}>Create Chat Room</Button>
          </Card>
        )}
      </div>
    </Layout>
  );
}
