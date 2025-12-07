## Environment Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (running locally or remote connection string)
- Git

### Backend Setup (`server/`)

1. **Navigate to the server directory:**
   ```bash
   cd server
   ```

2. **Copy the example environment file:**
   ```bash
   cp .env.example .env
   ```

3. **Edit `server/.env` with your configuration:**
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/farm_to_table
   JWT_SECRET=your_jwt_secret_key_here_change_this_in_production
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   ```

4. **Install dependencies:**
   ```bash
   npm install
   ```

5. **Start the development server:**
   ```bash
   npm run dev
   ```

   The backend API will be available at `http://localhost:5000`

### Frontend Setup (`client/`)

1. **Navigate to the client directory:**
   ```bash
   cd client
   ```

2. **Create a `.env` file:**
   ```bash
   touch .env
   ```

3. **Add the following to `client/.env`:**
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

4. **Install dependencies:**
   ```bash
   npm install
   ```

5. **Start the development server:**
   ```bash
   npm run dev
   ```

   The frontend will be available at `http://localhost:5173`

## Running the Application

You'll need **two terminal windows**:

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```

## Troubleshooting

**CORS Errors:**
- Verify `CLIENT_URL` in backend `.env` matches your frontend URL
- Check that both servers are running

**Connection Refused:**
- Ensure MongoDB is running
- Verify port numbers aren't being used by other applications

**Module Not Found:**
- Run `npm install` in both `server/` and `client/` directories