import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import Layout from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Eye, MessageSquare, ThumbsUp } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function DiscussionDetail({ user }) {
  const { discussionId } = useParams();
  const [discussion, setDiscussion] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDiscussion();
    fetchComments();
  }, [discussionId]);

  const fetchDiscussion = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BACKEND_URL}/api/discussions/${discussionId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setDiscussion(data);
      }
    } catch (error) {
      toast.error("Error loading discussion");
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BACKEND_URL}/api/discussions/${discussionId}/comments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setComments(data);
      }
    } catch (error) {
      console.error("Error loading comments:", error);
    }
  };

  const likeDiscussion = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${BACKEND_URL}/api/discussions/${discussionId}/like`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (response.ok) {
        setDiscussion({ ...discussion, likes: discussion.likes + 1 });
        toast.success("Liked!");
      }
    } catch (error) {
      toast.error("Error liking discussion");
    }
  };

  const postComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams({ content: newComment }).toString();
      const response = await fetch(
        `${BACKEND_URL}/api/discussions/${discussionId}/comments?${params}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.ok) {
        const comment = await response.json();
        setComments([comment, ...comments]);
        setNewComment("");
        toast.success("Comment posted!");
      } else {
        toast.error("Failed to post comment");
      }
    } catch (error) {
      toast.error("Error posting comment");
    }
  };

  const categoryColors = {
    stocks: "bg-cyan-100 text-cyan-700",
    crypto: "bg-purple-100 text-purple-700",
    forex: "bg-emerald-100 text-emerald-700",
    options: "bg-orange-100 text-orange-700",
    general: "bg-slate-100 text-slate-700",
  };

  if (loading) {
    return (
      <Layout user={user}>
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600"></div>
        </div>
      </Layout>
    );
  }

  if (!discussion) {
    return (
      <Layout user={user}>
        <Card className="glass-card p-12 text-center">
          <h3 className="text-xl font-semibold mb-2">Discussion not found</h3>
        </Card>
      </Layout>
    );
  }

  return (
    <Layout user={user}>
      <div className="max-w-4xl mx-auto space-y-6" data-testid="discussion-detail">
        {/* Discussion */}
        <Card className="glass-card">
          <CardContent className="p-8">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h1 className="text-3xl font-bold mb-4" style={{ fontFamily: 'Space Grotesk' }}>
                  {discussion.title}
                </h1>
                <div className="flex items-center space-x-3 mb-4">
                  <span className="font-medium text-cyan-600">{discussion.username}</span>
                  {discussion.stock_symbol && (
                    <span className="px-2 py-1 bg-cyan-100 text-cyan-700 rounded-full text-xs font-semibold">
                      ${discussion.stock_symbol}
                    </span>
                  )}
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${categoryColors[discussion.category]}`}>
                    {discussion.category}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-slate-700 text-lg leading-relaxed mb-6 whitespace-pre-wrap">
              {discussion.content}
            </p>

            <div className="flex items-center justify-between pt-4 border-t">
              <div className="flex items-center space-x-6 text-sm text-slate-500">
                <div className="flex items-center space-x-1">
                  <Eye className="w-4 h-4" />
                  <span>{discussion.views} views</span>
                </div>
                <div className="flex items-center space-x-1">
                  <MessageSquare className="w-4 h-4" />
                  <span>{comments.length} comments</span>
                </div>
              </div>
              <Button
                onClick={likeDiscussion}
                variant="outline"
                className="flex items-center space-x-2"
                data-testid="like-discussion-button"
              >
                <ThumbsUp className="w-4 h-4" />
                <span>{discussion.likes}</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Add Comment */}
        <Card className="glass-card">
          <CardContent className="p-6">
            <h3 className="font-semibold text-lg mb-4">Add Comment</h3>
            <form onSubmit={postComment} className="space-y-4">
              <Textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Share your thoughts..."
                rows={4}
                data-testid="comment-textarea"
              />
              <Button type="submit" className="btn-primary" data-testid="post-comment-button">
                Post Comment
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Comments */}
        <div className="space-y-4">
          <h3 className="text-xl font-bold">Comments ({comments.length})</h3>
          {comments.map((comment) => (
            <Card key={comment.id} className="glass-card" data-testid={`comment-${comment.id}`}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-3">
                  <span className="font-medium text-cyan-600">{comment.username}</span>
                  <span className="text-sm text-slate-500">
                    {new Date(comment.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-slate-700 whitespace-pre-wrap">{comment.content}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </Layout>
  );
}
