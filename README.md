# FinShield AI - Financial Fraud Detection System

AI-Based Financial Fraud Detection System using Machine Learning, MERN Stack

## 🎯 Overview

FinShield AI is a full-stack web application that detects fraudulent financial transactions in real time using Artificial Intelligence. The system monitors user transactions, analyzes behavior patterns such as spending habits, device usage, and location, and assigns a fraud risk score to identify suspicious activity.

## 🏗️ Tech Stack

### Frontend
- **React.js** - Dynamic dashboard UI
- **Vite** - Fast build tool
- **Tailwind CSS** - Styling
- **Recharts** - Analytics charts
- **Lucide React** - Icons
- **Socket.io-client** - Real-time updates

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **Socket.io** - Real-time communication

### AI Model
- **Python** - ML runtime
- **Flask** - REST API
- **scikit-learn** - ML library
  - **Isolation Forest** - Anomaly detection
  - **Random Forest** - Classification

## 📁 Project Structure

```
FinShieldAI/
├── backend/               # Node.js API
│   ├── models/           # Mongoose models
│   ├── routes/           # API routes
│   ├── middleware/       # Auth middleware
│   ├── server.js         # Main server file
│   └── .env             # Environment variables
├── frontend/            # React.js app
│   ├── src/
│   │   ├── components/  # UI components
│   │   ├── pages/       # Page components
│   │   ├── context/     # React contexts
│   │   └── ...
│   └── ...
├── ai-model/            # Python ML model
│   ├── app.py          # Flask API
│   └── requirements.txt # Python dependencies
└── README.md
```

## 🚀 Features

- ✅ Real-Time Fraud Detection
- ✅ Fraud Risk Scoring (0-100)
- ✅ Explainable AI (shows reasons for detection)
- ✅ User Behavior Profiling
- ✅ Role-Based Access Control (User, Analyst, Admin)
- ✅ Live Dashboard with Real-time updates
- ✅ Transaction Management
- ✅ Alert System
- ✅ Analytics & Reporting
- ✅ Dark/Light Mode

## 👥 Roles

| Role | Description |
|------|-------------|
| **User** | Perform transactions, view own data |
| **Security Analyst** | Investigate fraud alerts, view analytics |
| **Admin** | Full system access, manage users |

## 🛠️ Installation & Setup

### Prerequisites
- Node.js (v18+)
- Python (v3.9+)
- MongoDB (local or Atlas)

### Backend Setup
```
bash
cd FinShieldAI/backend
npm install
# Make sure MongoDB is running
npm start
```

### AI Model Setup
```
bash
cd FinShieldAI/ai-model
pip install -r requirements.txt
python app.py
```

### Frontend Setup
```
bash
cd FinShieldAI/frontend
npm install
npm run dev
```

## 📝 Environment Variables

### Backend (.env)
```
env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/finshield
JWT_SECRET=your-secret-key
AI_MODEL_URL=http://localhost:5001
FRONTEND_URL=http://localhost:5173
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile

### Transactions
- `GET /api/transactions` - List transactions
- `POST /api/transactions` - Create transaction
- `GET /api/transactions/:id` - Get transaction
- `PUT /api/transactions/:id/review` - Review transaction

### Alerts
- `GET /api/alerts` - List alerts
- `PUT /api/alerts/:id` - Update alert
- `PUT /api/alerts/:id/resolve` - Resolve alert

### Users (Admin)
- `GET /api/users` - List users
- `POST /api/users` - Create user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Analytics
- `GET /api/analytics/summary` - Get summary
- `GET /api/analytics/trends` - Get trends
- `GET /api/analytics/risk-distribution` - Risk distribution

## 🎨 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@finshield.com | admin123 |
| Analyst | analyst@finshield.com | analyst123 |
| User | user@finshield.com | user123 |

## 🔄 Workflow

1. User performs a transaction
2. Backend receives transaction data
3. Data sent to AI model for analysis
4. AI calculates fraud risk score (0-100)
5. System labels transaction (Safe/Suspicious/Fraud)
6. Transaction stored in database
7. Real-time alert sent to dashboard
8. Security analyst reviews flagged transactions

## 📊 Key Features Details

### Fraud Detection Models
- **Isolation Forest**: Detects anomalies in transactions
- **Random Forest**: Classifies transactions as Safe/Suspicious/Fraud

### Explainable AI
Shows reasons for fraud detection:
- Unusual amount
- New location
- Device mismatch
- Unusual spending pattern

## 🚀 Deployment

### Production Build
```
bash
# Frontend
cd frontend
npm run build

# Backend
cd backend
npm start
```

## 📄 License

MIT License

## 👨‍💻 Author

Built with ❤️ for educational purposes

## 🎓 Learning Outcomes

This project demonstrates:
- Full-stack development with MERN
- Machine learning integration
- Real-time web applications
- Authentication & Authorization
- Data visualization
- RESTful API design
