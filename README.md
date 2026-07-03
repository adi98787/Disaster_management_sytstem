# Real-Time Disaster Management Platform

A full-stack disaster management project with separate frontend and backend folders. This version uses **Node.js + Express.js + MySQL/phpMyAdmin database** with database name **Aditya**.

## Tech Stack

### Frontend
- HTML5
- CSS3
- JavaScript
- Leaflet Map
- Socket.io Client

### Backend
- Node.js
- Express.js
- MySQL / phpMyAdmin
- JWT Authentication
- Socket.io

## Folder Structure

```text
real-time-disaster-management-platform/
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── css/style.css
│   ├── js/config.js
│   └── js/app.js
├── backend/
│   ├── database/schema.sql
│   ├── src/config/db.js
│   ├── src/middleware/auth.js
│   ├── src/routes/
│   ├── src/server.js
│   ├── .env.example
│   └── package.json
├── .gitignore
├── package.json
└── README.md
```

## phpMyAdmin Database Setup

1. Start **XAMPP**.
2. Start **Apache** and **MySQL**.
3. Open phpMyAdmin.
4. Create database name:

```text
Aditya
```

5. Go to **Import** and import this file:

```text
backend/database/schema.sql
```

This will create these tables:

```text
users
sos_requests
volunteers
shelters
```

## Backend Setup

```bash
cd backend
npm install
copy .env.example .env
npm run dev
```

For Mac/Linux:

```bash
cp .env.example .env
```

Backend `.env` should look like this:

```env
PORT=5000
CLIENT_URL=http://localhost:5500
SERVE_FRONTEND=false
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=Aditya
DB_PORT=3306
JWT_SECRET=change_this_secret_key
```

If your MySQL has a password, add it here:

```env
DB_PASSWORD=your_mysql_password
```

Backend URL:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/health
```

## Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL:

```text
http://localhost:5500
```

Backend URL is set in:

```text
frontend/js/config.js
```

For local development:

```js
window.BACKEND_URL = 'http://localhost:5000';
```

## GitHub Push Commands

```bash
git init
git add .
git commit -m "Initial commit - disaster management platform with MySQL"
git branch -M main
git remote add origin https://github.com/your-username/your-repo-name.git
git push -u origin main
```

## Main Features

- User registration and login
- JWT authentication
- SOS alert creation
- Live location sharing
- Volunteer registration
- Nearby shelter listing
- Emergency real-time chat
- MySQL database connection using phpMyAdmin database `Aditya`
