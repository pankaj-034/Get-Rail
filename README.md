# GetRail

GetRail is a specialized railway system application designed to provide **reliable information and assistance for emergency seats**. Our mission is to ensure that critical seating availability is transparent and accessible during urgent travel needs, making the railway system more dependable for everyone.

Built with Expo (React Native) for the frontend and an Express server with Drizzle ORM for the backend.

## Features

- **Expo (React Native)**: Native mobile application support (iOS/Android) and Web support.
- **Express Server**: High-performance backend server.
- **Drizzle ORM**: Type-safe database interactions.
- **PostgreSQL**: Robust data storage.

## Prerequisites

- [Node.js](https://nodejs.org/) (LTS version recommended)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)
- [Expo CLI](https://docs.expo.dev/get-started/installation/)

## Installation

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd GetRail
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   Create a `.env` file in the root directory and add your configuration (refer to `.env.example` if available).

## Running the Project

### Frontend (Expo)

Start the Expo development server:
```bash
npm run start
```
Or for specialized development environments:
```bash
npm run expo:dev
```

### Backend (Server)

Start the backend server in development mode:
```bash
npm run server:dev
```

For production builds:
```bash
npm run server:build
npm run server:prod
```

### Database

To push your database schema with Drizzle:
```bash
npm run db:push
```

## Deployment

Refer to [Expo Deployment Documentation](https://docs.expo.dev/deployment/submit/) for mobile apps and [Express Deployment](https://expressjs.com/en/advanced/best-practice-performance.html) for the server.

---

Built with ❤️ using Expo, Express, and Drizzle.
