from fastapi import FastAPI, APIRouter, HTTPException, Depends, WebSocket, WebSocketDisconnect
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import requests
from emergentintegrations.llm.chat import LlmChat, UserMessage
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Config
ALPHA_VANTAGE_API_KEY = os.environ.get('ALPHA_VANTAGE_API_KEY')
OPENAI_API_KEY = os.environ.get('OPENAI_API_KEY')
JWT_SECRET = os.environ.get('JWT_SECRET')
JWT_ALGORITHM = "HS256"

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, room_id: str):
        await websocket.accept()
        if room_id not in self.active_connections:
            self.active_connections[room_id] = []
        self.active_connections[room_id].append(websocket)

    def disconnect(self, websocket: WebSocket, room_id: str):
        if room_id in self.active_connections:
            self.active_connections[room_id].remove(websocket)

    async def broadcast(self, message: dict, room_id: str):
        if room_id in self.active_connections:
            for connection in self.active_connections[room_id]:
                try:
                    await connection.send_json(message)
                except:
                    pass

manager = ConnectionManager()

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    username: str
    password_hash: str = ""
    reputation: int = 0
    badges: List[str] = []
    bio: Optional[str] = None
    avatar: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    username: str
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    username: str
    reputation: int
    badges: List[str]
    bio: Optional[str]
    avatar: Optional[str]

class ChatRoom(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    stock_symbol: Optional[str] = None
    category: str
    created_by: str
    participants: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Message(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    room_id: str
    user_id: str
    username: str
    content: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Discussion(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    content: str
    user_id: str
    username: str
    stock_symbol: Optional[str] = None
    category: str
    tags: List[str] = []
    views: int = 0
    likes: int = 0
    comments_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Comment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    discussion_id: str
    user_id: str
    username: str
    content: str
    likes: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Event(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    event_type: str
    date: datetime
    host: str
    attendees: List[str] = []
    link: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Resource(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    content: str
    category: str
    tags: List[str] = []
    difficulty: str
    views: int = 0
    likes: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    type: str
    title: str
    message: str
    read: bool = False
    link: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MarketAlert(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    symbol: str
    condition: str
    target_price: float
    active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), password_hash.encode('utf-8'))

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Auth endpoints
@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        email=user_data.email,
        username=user_data.username,
        password_hash=hash_password(user_data.password)
    )
    
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.users.insert_one(doc)
    
    token = create_access_token(user.id, user.email)
    return {"token": token, "user": UserResponse(**user.model_dump())}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token(user["id"], user["email"])
    return {"token": token, "user": UserResponse(**user)}

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(**current_user)

# User endpoints
@api_router.get("/users/{user_id}", response_model=UserResponse)
async def get_user(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse(**user)

@api_router.put("/users/profile")
async def update_profile(bio: Optional[str] = None, avatar: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    update_data = {}
    if bio is not None:
        update_data["bio"] = bio
    if avatar is not None:
        update_data["avatar"] = avatar
    
    await db.users.update_one({"id": current_user["id"]}, {"$set": update_data})
    return {"message": "Profile updated"}

# Chat room endpoints
@api_router.post("/rooms")
async def create_room(name: str, description: str, category: str, stock_symbol: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    room = ChatRoom(
        name=name,
        description=description,
        stock_symbol=stock_symbol,
        category=category,
        created_by=current_user["id"],
        participants=[current_user["id"]]
    )
    doc = room.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.rooms.insert_one(doc)
    return room

@api_router.get("/rooms")
async def get_rooms(category: Optional[str] = None):
    query = {}
    if category:
        query["category"] = category
    rooms = await db.rooms.find(query, {"_id": 0}).to_list(100)
    return rooms

@api_router.get("/rooms/{room_id}")
async def get_room(room_id: str):
    room = await db.rooms.find_one({"id": room_id}, {"_id": 0})
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return room

@api_router.post("/rooms/{room_id}/join")
async def join_room(room_id: str, current_user: dict = Depends(get_current_user)):
    await db.rooms.update_one(
        {"id": room_id},
        {"$addToSet": {"participants": current_user["id"]}}
    )
    return {"message": "Joined room"}

@api_router.get("/rooms/{room_id}/messages")
async def get_messages(room_id: str, limit: int = 50):
    messages = await db.messages.find({"room_id": room_id}, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return list(reversed(messages))

@api_router.post("/rooms/{room_id}/messages")
async def post_message(room_id: str, content: str, current_user: dict = Depends(get_current_user)):
    message = Message(
        room_id=room_id,
        user_id=current_user["id"],
        username=current_user["username"],
        content=content
    )
    doc = message.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.messages.insert_one(doc)
    
    # Broadcast to WebSocket
    await manager.broadcast(doc, room_id)
    return message

# WebSocket endpoint
@app.websocket("/ws/{room_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str):
    await manager.connect(websocket, room_id)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, room_id)

# Discussion endpoints
@api_router.post("/discussions")
async def create_discussion(title: str, content: str, category: str, tags: List[str] = [], stock_symbol: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    discussion = Discussion(
        title=title,
        content=content,
        user_id=current_user["id"],
        username=current_user["username"],
        stock_symbol=stock_symbol,
        category=category,
        tags=tags
    )
    doc = discussion.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.discussions.insert_one(doc)
    return discussion

@api_router.get("/discussions")
async def get_discussions(category: Optional[str] = None, search: Optional[str] = None, limit: int = 20):
    query = {}
    if category:
        query["category"] = category
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"content": {"$regex": search, "$options": "i"}}
        ]
    discussions = await db.discussions.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return discussions

@api_router.get("/discussions/{discussion_id}")
async def get_discussion(discussion_id: str):
    discussion = await db.discussions.find_one({"id": discussion_id}, {"_id": 0})
    if not discussion:
        raise HTTPException(status_code=404, detail="Discussion not found")
    
    # Increment views
    await db.discussions.update_one({"id": discussion_id}, {"$inc": {"views": 1}})
    return discussion

@api_router.post("/discussions/{discussion_id}/like")
async def like_discussion(discussion_id: str, current_user: dict = Depends(get_current_user)):
    await db.discussions.update_one({"id": discussion_id}, {"$inc": {"likes": 1}})
    return {"message": "Liked"}

@api_router.get("/discussions/{discussion_id}/comments")
async def get_comments(discussion_id: str):
    comments = await db.comments.find({"discussion_id": discussion_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return comments

@api_router.post("/discussions/{discussion_id}/comments")
async def post_comment(discussion_id: str, content: str, current_user: dict = Depends(get_current_user)):
    comment = Comment(
        discussion_id=discussion_id,
        user_id=current_user["id"],
        username=current_user["username"],
        content=content
    )
    doc = comment.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.comments.insert_one(doc)
    
    # Increment discussion comment count
    await db.discussions.update_one({"id": discussion_id}, {"$inc": {"comments_count": 1}})
    return comment

# Market data endpoints
@api_router.get("/market/quote/{symbol}")
async def get_quote(symbol: str):
    try:
        url = f"https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol={symbol}&apikey={ALPHA_VANTAGE_API_KEY}"
        response = requests.get(url, timeout=10)
        data = response.json()
        
        if "Global Quote" in data and data["Global Quote"]:
            quote = data["Global Quote"]
            return {
                "symbol": quote.get("01. symbol", symbol),
                "price": float(quote.get("05. price", 0)),
                "change": float(quote.get("09. change", 0)),
                "changePercent": quote.get("10. change percent", "0%"),
                "volume": int(quote.get("06. volume", 0)),
                "lastUpdate": quote.get("07. latest trading day", "")
            }
        else:
            raise HTTPException(status_code=404, detail="Symbol not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching quote: {str(e)}")

@api_router.get("/market/intraday/{symbol}")
async def get_intraday(symbol: str):
    try:
        url = f"https://www.alphavantage.co/query?function=TIME_SERIES_INTRADAY&symbol={symbol}&interval=5min&apikey={ALPHA_VANTAGE_API_KEY}"
        response = requests.get(url, timeout=10)
        data = response.json()
        
        if "Time Series (5min)" in data:
            series = data["Time Series (5min)"]
            chart_data = []
            for timestamp, values in list(series.items())[:60]:  # Last 5 hours
                chart_data.append({
                    "time": timestamp,
                    "open": float(values["1. open"]),
                    "high": float(values["2. high"]),
                    "low": float(values["3. low"]),
                    "close": float(values["4. close"]),
                    "volume": int(values["5. volume"])
                })
            return chart_data
        else:
            raise HTTPException(status_code=404, detail="Symbol not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching intraday data: {str(e)}")

@api_router.get("/market/news")
async def get_market_news():
    # Mock news data
    return [
        {
            "id": "1",
            "title": "Markets Rally on Strong Economic Data",
            "summary": "Stock markets surged today following positive economic indicators...",
            "source": "Financial Times",
            "timestamp": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "2",
            "title": "Tech Stocks Lead Market Gains",
            "summary": "Technology sector outperforms as investors favor growth stocks...",
            "source": "Bloomberg",
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    ]

# AI insights endpoint
@api_router.post("/ai/analyze")
async def analyze_with_ai(symbol: str, question: str, current_user: dict = Depends(get_current_user)):
    try:
        # Get market data for context
        quote_url = f"https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol={symbol}&apikey={ALPHA_VANTAGE_API_KEY}"
        response = requests.get(quote_url, timeout=10)
        quote_data = response.json()
        
        context = f"Stock: {symbol}\n"
        if "Global Quote" in quote_data:
            quote = quote_data["Global Quote"]
            context += f"Price: ${quote.get('05. price', 'N/A')}\n"
            context += f"Change: {quote.get('10. change percent', 'N/A')}\n"
        
        # Initialize AI chat
        chat = LlmChat(
            api_key=OPENAI_API_KEY,
            session_id=f"analysis_{current_user['id']}_{symbol}",
            system_message="You are a financial analysis expert. Provide insightful, accurate analysis of stocks and market trends. Keep responses concise and actionable."
        ).with_model("openai", "gpt-4o")
        
        user_message = UserMessage(
            text=f"{context}\n\nUser question: {question}"
        )
        
        analysis = await chat.send_message(user_message)
        return {"analysis": analysis}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI analysis error: {str(e)}")

# Events endpoints
@api_router.post("/events")
async def create_event(title: str, description: str, event_type: str, date: datetime, link: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    event = Event(
        title=title,
        description=description,
        event_type=event_type,
        date=date,
        host=current_user["username"],
        link=link
    )
    doc = event.model_dump()
    doc['date'] = doc['date'].isoformat()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.events.insert_one(doc)
    return event

@api_router.get("/events")
async def get_events():
    events = await db.events.find({}, {"_id": 0}).sort("date", 1).to_list(50)
    return events

# Resources endpoints
@api_router.post("/resources")
async def create_resource(title: str, content: str, category: str, difficulty: str, tags: List[str] = [], current_user: dict = Depends(get_current_user)):
    resource = Resource(
        title=title,
        content=content,
        category=category,
        difficulty=difficulty,
        tags=tags
    )
    doc = resource.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.resources.insert_one(doc)
    return resource

@api_router.get("/resources")
async def get_resources(category: Optional[str] = None, difficulty: Optional[str] = None):
    query = {}
    if category:
        query["category"] = category
    if difficulty:
        query["difficulty"] = difficulty
    resources = await db.resources.find(query, {"_id": 0}).sort("created_at", -1).to_list(50)
    return resources

@api_router.get("/resources/{resource_id}")
async def get_resource(resource_id: str):
    resource = await db.resources.find_one({"id": resource_id}, {"_id": 0})
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")
    
    # Increment views
    await db.resources.update_one({"id": resource_id}, {"$inc": {"views": 1}})
    return resource

# Notifications endpoints
@api_router.get("/notifications")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    notifications = await db.notifications.find({"user_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    return notifications

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user["id"]},
        {"$set": {"read": True}}
    )
    return {"message": "Marked as read"}

# Market alerts endpoints
@api_router.post("/alerts")
async def create_alert(symbol: str, condition: str, target_price: float, current_user: dict = Depends(get_current_user)):
    alert = MarketAlert(
        user_id=current_user["id"],
        symbol=symbol,
        condition=condition,
        target_price=target_price
    )
    doc = alert.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.alerts.insert_one(doc)
    return alert

@api_router.get("/alerts")
async def get_alerts(current_user: dict = Depends(get_current_user)):
    alerts = await db.alerts.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(50)
    return alerts

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()