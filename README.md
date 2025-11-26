# Gravity Trello-Clone

A full-stack Trello-like application built with the MERN stack (MongoDB, Express, React, Node.js).

## Prerequisites

- [Node.js](https://nodejs.org/) installed.
- [MongoDB](https://www.mongodb.com/) installed and running locally.

## Getting Started

To run the application, you need to start both the backend server and the frontend client.

### 1. Start the Backend Server

Open a terminal and run:

```bash
cd server
npm install  # Install dependencies (only needed once)
npm run dev
```

The server will start on `http://localhost:5001`.

> [!NOTE]
> If you see an error like `EADDRINUSE`, it means the port is already in use. You may need to kill the existing process or restart your terminal.

### 2. Start the Frontend Client

Open a **new** terminal window and run:

```bash
cd client
npm install  # Install dependencies (only needed once)
npm run dev
```

The client will start on `http://localhost:5173`.

## Features

- **Authentication**: JWT-based login and registration.
- **Boards**: Create and manage boards with columns and tasks.
- **Tasks**: Create, edit, delete tasks with priorities, deadlines, and comments.
- **Real-time**: Live updates for tasks and comments using Socket.io.
- **Dark Mode**: Toggle between light and dark themes.
- **File Uploads**: Attach files to tasks.
- **Analytics**: View board progress and statistics.
