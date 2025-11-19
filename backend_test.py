import requests
import sys
import json
from datetime import datetime

class TradingPlatformTester:
    def __init__(self, base_url="https://tradehub-208.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params, timeout=10)
            elif method == 'POST':
                if params:
                    # For query parameters
                    response = requests.post(url, headers=headers, params=params, timeout=10)
                else:
                    # For JSON body
                    response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, headers=headers, params=params, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                self.log_test(name, False, f"Expected {expected_status}, got {response.status_code}")
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        test_user = {
            "email": f"test_{datetime.now().strftime('%H%M%S')}@example.com",
            "username": f"testuser_{datetime.now().strftime('%H%M%S')}",
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_user_login(self):
        """Test user login with existing credentials"""
        login_data = {
            "email": "test@example.com",
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_get_current_user(self):
        """Test getting current user info"""
        success, _ = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_market_data(self):
        """Test market data endpoints"""
        # Test stock quote
        success1, _ = self.run_test(
            "Get Stock Quote (AAPL)",
            "GET",
            "market/quote/AAPL",
            200
        )
        
        # Test intraday data
        success2, _ = self.run_test(
            "Get Intraday Data (TSLA)",
            "GET",
            "market/intraday/TSLA",
            200
        )
        
        # Test market news
        success3, _ = self.run_test(
            "Get Market News",
            "GET",
            "market/news",
            200
        )
        
        return success1 and success2 and success3

    def test_ai_analysis(self):
        """Test AI analysis endpoint"""
        success, _ = self.run_test(
            "AI Stock Analysis",
            "POST",
            "ai/analyze",
            200,
            params={"symbol": "AAPL", "question": "What is the outlook for this stock?"}
        )
        return success

    def test_chat_rooms(self):
        """Test chat room functionality"""
        # Create room
        room_data = {
            "name": "Test Room",
            "description": "Test room for API testing",
            "category": "stocks",
            "stock_symbol": "AAPL"
        }
        
        success1, room_response = self.run_test(
            "Create Chat Room",
            "POST",
            "rooms",
            200,
            params=room_data
        )
        
        if not success1:
            return False
            
        room_id = room_response.get('id')
        
        # Get rooms
        success2, _ = self.run_test(
            "Get Chat Rooms",
            "GET",
            "rooms",
            200
        )
        
        # Join room
        success3, _ = self.run_test(
            "Join Chat Room",
            "POST",
            f"rooms/{room_id}/join",
            200
        )
        
        # Post message
        success4, _ = self.run_test(
            "Post Message",
            "POST",
            f"rooms/{room_id}/messages",
            200,
            params={"content": "Test message"}
        )
        
        # Get messages
        success5, _ = self.run_test(
            "Get Messages",
            "GET",
            f"rooms/{room_id}/messages",
            200
        )
        
        return success1 and success2 and success3 and success4 and success5

    def test_discussions(self):
        """Test discussion functionality"""
        # Create discussion
        discussion_data = {
            "title": "Test Discussion",
            "content": "This is a test discussion for API testing",
            "category": "stocks",
            "stock_symbol": "AAPL",
            "tags": '["test", "api"]'
        }
        
        success1, disc_response = self.run_test(
            "Create Discussion",
            "POST",
            "discussions",
            200,
            params=discussion_data
        )
        
        if not success1:
            return False
            
        discussion_id = disc_response.get('id')
        
        # Get discussions
        success2, _ = self.run_test(
            "Get Discussions",
            "GET",
            "discussions",
            200
        )
        
        # Get specific discussion
        success3, _ = self.run_test(
            "Get Specific Discussion",
            "GET",
            f"discussions/{discussion_id}",
            200
        )
        
        # Like discussion
        success4, _ = self.run_test(
            "Like Discussion",
            "POST",
            f"discussions/{discussion_id}/like",
            200
        )
        
        # Post comment
        success5, _ = self.run_test(
            "Post Comment",
            "POST",
            f"discussions/{discussion_id}/comments",
            200,
            params={"content": "Test comment"}
        )
        
        # Get comments
        success6, _ = self.run_test(
            "Get Comments",
            "GET",
            f"discussions/{discussion_id}/comments",
            200
        )
        
        return success1 and success2 and success3 and success4 and success5 and success6

    def test_resources(self):
        """Test resources endpoints"""
        # Get all resources
        success1, _ = self.run_test(
            "Get All Resources",
            "GET",
            "resources",
            200
        )
        
        # Get resources by category
        success2, _ = self.run_test(
            "Get Resources by Category",
            "GET",
            "resources",
            200,
            params={"category": "basics"}
        )
        
        return success1 and success2

    def test_events(self):
        """Test events endpoints"""
        success, _ = self.run_test(
            "Get Events",
            "GET",
            "events",
            200
        )
        return success

    def test_profile_update(self):
        """Test profile update"""
        success, _ = self.run_test(
            "Update Profile",
            "PUT",
            "users/profile",
            200,
            params={"bio": "Updated bio for testing", "avatar": "https://example.com/avatar.jpg"}
        )
        return success

def main():
    print("🚀 Starting TradeHub API Testing...")
    print("=" * 50)
    
    tester = TradingPlatformTester()
    
    # Test authentication first
    print("\n📝 Testing Authentication...")
    if not tester.test_user_registration():
        print("❌ Registration failed, trying login...")
        if not tester.test_user_login():
            print("❌ Both registration and login failed, stopping tests")
            return 1
    
    tester.test_get_current_user()
    
    # Test core features
    print("\n📊 Testing Market Data...")
    tester.test_market_data()
    
    print("\n🤖 Testing AI Analysis...")
    tester.test_ai_analysis()
    
    print("\n💬 Testing Chat Rooms...")
    tester.test_chat_rooms()
    
    print("\n💭 Testing Discussions...")
    tester.test_discussions()
    
    print("\n📚 Testing Resources...")
    tester.test_resources()
    
    print("\n📅 Testing Events...")
    tester.test_events()
    
    print("\n👤 Testing Profile...")
    tester.test_profile_update()
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())