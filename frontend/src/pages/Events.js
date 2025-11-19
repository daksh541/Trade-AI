import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, Users, Video } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function Events({ user }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BACKEND_URL}/api/events`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setEvents(data);
      }
    } catch (error) {
      toast.error("Error loading events");
    } finally {
      setLoading(false);
    }
  };

  // Mock events for initial display
  const mockEvents = [
    {
      id: "1",
      title: "Market Analysis Webinar",
      description: "Join our expert analysts for a deep dive into current market trends and upcoming opportunities.",
      event_type: "webinar",
      date: new Date(Date.now() + 86400000 * 2).toISOString(),
      host: "Sarah Johnson",
      attendees: ["user1", "user2", "user3"],
      link: "https://zoom.us/example",
    },
    {
      id: "2",
      title: "Options Trading Workshop",
      description: "Learn advanced options strategies from seasoned traders. Perfect for intermediate to advanced traders.",
      event_type: "workshop",
      date: new Date(Date.now() + 86400000 * 5).toISOString(),
      host: "Michael Chen",
      attendees: ["user1", "user2"],
      link: "https://meet.google.com/example",
    },
    {
      id: "3",
      title: "Q&A with Top Traders",
      description: "Ask questions and get insights from our community's most successful traders.",
      event_type: "qa",
      date: new Date(Date.now() + 86400000 * 7).toISOString(),
      host: "David Martinez",
      attendees: ["user1"],
      link: "https://teams.microsoft.com/example",
    },
  ];

  const displayEvents = events.length > 0 ? events : mockEvents;

  const eventTypeColors = {
    webinar: "bg-cyan-100 text-cyan-700",
    workshop: "bg-purple-100 text-purple-700",
    qa: "bg-emerald-100 text-emerald-700",
    seminar: "bg-orange-100 text-orange-700",
  };

  return (
    <Layout user={user}>
      <div className="space-y-6" data-testid="events-page">
        <div>
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk' }}>
            Events & Webinars
          </h1>
          <p className="text-slate-600">Join live sessions with trading experts</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayEvents.map((event) => {
              const eventDate = new Date(event.date);
              const isUpcoming = eventDate > new Date();
              
              return (
                <Card
                  key={event.id}
                  className={`glass-card hover:shadow-lg transition-all ${
                    isUpcoming ? "border-2 border-cyan-300" : ""
                  }`}
                  data-testid={`event-card-${event.id}`}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between mb-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${eventTypeColors[event.event_type]}`}>
                        {event.event_type}
                      </span>
                      {isUpcoming && (
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                          Upcoming
                        </span>
                      )}
                    </div>
                    <CardTitle className="text-xl">{event.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-600 mb-4">{event.description}</p>

                    <div className="space-y-3 mb-4">
                      <div className="flex items-center space-x-2 text-sm">
                        <Calendar className="w-4 h-4 text-slate-500" />
                        <span>{eventDate.toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm">
                        <Clock className="w-4 h-4 text-slate-500" />
                        <span>{eventDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm">
                        <Video className="w-4 h-4 text-slate-500" />
                        <span>Hosted by {event.host}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm">
                        <Users className="w-4 h-4 text-slate-500" />
                        <span>{event.attendees?.length || 0} registered</span>
                      </div>
                    </div>

                    {isUpcoming && (
                      <Button className="w-full btn-primary" data-testid={`register-event-${event.id}`}>
                        Register Now
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {!loading && displayEvents.length === 0 && (
          <Card className="glass-card p-12 text-center">
            <Calendar className="w-16 h-16 mx-auto mb-4 text-slate-400" />
            <h3 className="text-xl font-semibold mb-2">No upcoming events</h3>
            <p className="text-slate-600">Check back soon for new webinars and workshops!</p>
          </Card>
        )}
      </div>
    </Layout>
  );
}
