# 🔐 SecureLogix

SecureLogix is a blockchain-anchored logging dashboard designed to provide **tamper-evident logs**, anomaly detection, and real-time verification of critical system events. It ensures the integrity of logs while providing a **user-friendly interface** for monitoring and management.

🚀 Features:
- 📝 Blockchain-anchored logs for tamper-proof record-keeping
- 🔍 Real-time verification of log entries
- ⚠️ Highlights suspicious logs
- ❌ Highlights tampered logs
- 📄 Pagination and easy navigation for large datasets
- 🌗 Light and dark theme support

🛠️ Tech Stack:
- Frontend: React, Vite, CSS
- Backend: FastAPI, Python
- Database: PostgreSQL
- Blockchain Integration: Ethereum Smart Contracts
- Authentication: JWT

💻 Installation & Setup:

```bash
# Clone the repository
git clone https://github.com/SanayKrishna/SecureLogix.git

# Navigate into the project
cd SecureLogix

# Setup backend
cd backend

# Create virtual environment (optional)
python -m venv venv

# Activate environment
# Windows
venv\Scripts\activate
# Linux / Mac
source venv/bin/activate

# Install backend dependencies
pip install -r requirements.txt

# Setup PostgreSQL and configure .env

# Run backend
uvicorn app.main:app --reload

# Setup frontend
cd ../frontend
npm install
npm run dev

🏃‍♂️ Usage:

Open the frontend in your browser

Login with your credentials

View logs, verify suspicious entries, and monitor tamper alerts

Use pagination controls

Switch themes with the toggle


🤝 Contribution:
git checkout -b feature/my-feature
git commit -m "Add my feature"
git push origin feature/my-feature

📄 License:
This project is licensed under the MIT License.
