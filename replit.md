# SmartRail

A comprehensive mobile train booking app built with Expo React Native.

## Features

- **Phone OTP Authentication**: Login with mobile number + 6-digit OTP verification
- **Train Search**: Search trains by From/To station, date, and class
- **Train Results**: View trains with real-time availability (AVAILABLE/WL/REGRET) per class
- **Ticket Booking**: Multi-passenger booking with PNR generation
- **My Tickets**: View all booked tickets with status badges and fare breakdown
- **Emergency Seat Exchange**: Peer-to-peer seat transfer marketplace with:
  - Sellers list unwanted seats with custom pricing
  - GST (18%) + Platform fee (₹49) auto-calculated
  - Name automatically transfers on approval
  - PNR remains the same after exchange
- **Profile**: User profile with travel stats

## Tech Stack

- **Frontend**: Expo Router (file-based routing), React Native, TypeScript
- **State**: React Context (AuthContext, DataContext) + AsyncStorage for persistence
- **UI**: expo-linear-gradient, @expo/vector-icons, expo-haptics
- **Backend**: Express (minimal, serves API routes + landing page)

## Architecture

```
app/
  _layout.tsx          # Root layout with providers (Auth, Data)
  (auth)/              # Auth flow (phone → OTP)
  (tabs)/              # Main tabs (Home, Search, Exchange, Tickets, Profile)
  train-results.tsx    # Train search results
  booking.tsx          # Ticket booking flow
  ticket-detail.tsx    # Ticket detail + list for exchange
  exchange-detail.tsx  # Exchange listing detail + approve/reject

context/
  AuthContext.tsx      # User authentication state
  DataContext.tsx      # Tickets + Exchange listings state

constants/
  colors.ts            # Railway blue color theme
  trainData.ts         # Train database + mock data + helper functions
```

## Color Theme

- Primary: #1A3C8F (Railway Blue)
- Accent: #E8721A (Orange for Exchange)
- Success: #16A34A, Warning: #D97706, Error: #DC2626

## Data Flow

- All data stored in AsyncStorage (no backend DB required)
- Ticket booking generates PNR + seat number locally
- Exchange: seller price + 18% GST + ₹49 platform fee = buyer total
- Name transfer happens in DataContext.completeExchange()

## Workflows

- `Start Backend`: Runs Express server on port 5000
- `Start Frontend`: Runs Expo Metro bundler on port 8081
