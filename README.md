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
# Clone the repository
git clone https://github.com/SanayKrishna/SecureLogix.git

# Navigate into the project
cd SecureLogix

# Setup backend
cd backend

# Create virtual environment (optional but recommended)
python -m venv venv

# Activate environment:
# Windows
venv\Scripts\activate
# Linux / Mac
source venv/bin/activate

# Install backend dependencies
pip install -r requirements.txt

# Setup PostgreSQL database and configure .env file
# Example: edit backend/.env with DB credentials and other configs

# Run backend server
uvicorn app.main:app --reload

# Setup frontend
cd ../frontend

# Install frontend dependencies
npm install

# Run frontend dev server
npm run dev
# The frontend should now be available at http://localhost:5173

🏃‍♂️ Usage:
1. Open the frontend in your browser
2. Login with your credentials
3. View logs, verify suspicious entries, and monitor tamper alerts
4. Use the pagination controls to navigate large datasets
5. Switch between light and dark themes using the theme toggle

🤝 Contribution:
1. Fork the repository
2. Create your feature branch
git checkout -b feature/my-feature
3. Commit your changes
git commit -m "Add my feature"
4. Push to the branch
git push origin feature/my-feature
5. Open a Pull Request

📄 License:
This project is licensed under the MIT License.
