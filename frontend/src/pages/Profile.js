import { useState } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Trophy, TrendingUp, MessageSquare, Award } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function Profile({ user, setUser }) {
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    bio: user.bio || "",
    avatar: user.avatar || "",
  });

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams(formData).toString();
      const response = await fetch(`${BACKEND_URL}/api/users/profile?${params}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        setUser({ ...user, ...formData });
        setEditing(false);
        toast.success("Profile updated!");
      } else {
        toast.error("Failed to update profile");
      }
    } catch (error) {
      toast.error("Error updating profile");
    }
  };

  return (
    <Layout user={user}>
      <div className="max-w-4xl mx-auto space-y-6" data-testid="profile-page">
        <div>
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk' }}>
            Profile
          </h1>
          <p className="text-slate-600">Manage your account and reputation</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Profile Card */}
          <Card className="glass-card md:col-span-2">
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start space-x-6 mb-6">
                <Avatar className="w-24 h-24">
                  <AvatarFallback className="bg-gradient-to-br from-cyan-500 to-emerald-500 text-white text-3xl">
                    {user.username?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h2 className="text-2xl font-bold mb-1">{user.username}</h2>
                  <p className="text-slate-600 mb-2">{user.email}</p>
                  <div className="flex items-center space-x-2">
                    <Trophy className="w-5 h-5 text-yellow-500" />
                    <span className="font-semibold text-lg">{user.reputation} reputation points</span>
                  </div>
                </div>
              </div>

              {editing ? (
                <form onSubmit={handleUpdate} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Bio</label>
                    <Textarea
                      value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      placeholder="Tell us about yourself..."
                      rows={4}
                      data-testid="bio-textarea"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Avatar URL</label>
                    <Input
                      value={formData.avatar}
                      onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                      placeholder="https://example.com/avatar.jpg"
                      data-testid="avatar-input"
                    />
                  </div>

                  <div className="flex space-x-2">
                    <Button type="submit" className="btn-primary" data-testid="save-profile-button">
                      Save Changes
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setEditing(false)}
                      data-testid="cancel-edit-button"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <div>
                  <div className="mb-4">
                    <h3 className="font-semibold mb-2">Bio</h3>
                    <p className="text-slate-600">
                      {user.bio || "No bio yet. Click Edit Profile to add one."}
                    </p>
                  </div>
                  <Button onClick={() => setEditing(true)} data-testid="edit-profile-button">
                    Edit Profile
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Stats Card */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Your Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gradient-to-br from-cyan-50 to-blue-50 rounded-lg">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="w-5 h-5 text-cyan-600" />
                  <span className="font-medium">Reputation</span>
                </div>
                <span className="text-xl font-bold">{user.reputation}</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg">
                <div className="flex items-center space-x-2">
                  <MessageSquare className="w-5 h-5 text-purple-600" />
                  <span className="font-medium">Posts</span>
                </div>
                <span className="text-xl font-bold">0</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-gradient-to-br from-emerald-50 to-green-50 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Award className="w-5 h-5 text-emerald-600" />
                  <span className="font-medium">Badges</span>
                </div>
                <span className="text-xl font-bold">{user.badges?.length || 0}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Badges */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Badges & Achievements</CardTitle>
          </CardHeader>
          <CardContent>
            {user.badges && user.badges.length > 0 ? (
              <div className="flex flex-wrap gap-3">
                {user.badges.map((badge, index) => (
                  <Badge key={index} className="px-4 py-2 text-sm" variant="secondary">
                    {badge}
                  </Badge>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Award className="w-12 h-12 mx-auto mb-3 text-slate-400" />
                <p className="text-slate-600">No badges yet. Keep contributing to earn badges!</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
