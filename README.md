# Hyperliquid Backend API

A Node.js/Express backend for interacting with the Hyperliquid exchange API using the `@nktkas/hyperliquid` SDK.

## 🚀 Features

### ✅ Working Data Fetching Endpoints

All the following endpoints are **fully functional** and tested:

#### Market Data

- `GET /api/meta` - Get market meta information (180 assets available on testnet)
- `GET /api/mids` - Get all mid prices for all assets
- `GET /api/l2book/:asset` - Get L2 order book for specific asset (e.g., BTC, ETH)
- `GET /api/status` - Get exchange status and timestamp

#### Account Data

- `GET /api/account/state` - Get account clearinghouse state (positions, balance, margin)
- `GET /api/account/orders` - Get open orders
- `GET /api/account/fills` - Get user fills (trade history)
- `GET /api/account/portfolio` - Get portfolio information

#### Market Information

- `GET /api/funding/:asset` - Get funding history for specific asset

### 🔄 Order Management Endpoints

- `POST /api/order` - Place orders using Hyperliquid SDK
- `DELETE /api/order/:orderId` - Cancel specific order by ID
- `DELETE /api/orders` - Cancel all open orders
- `POST /api/order-ccxt` - Place orders using CCXT library (alternative)

### 📊 Position Management Endpoints

- `GET /api/positions` - Get current positions
- `POST /api/position/close` - Close a specific position
- `POST /api/positions/close` - Close all positions

## 📊 Example Responses

### Market Meta

```json
{
  "success": true,
  "data": {
    "universe": [
      {
        "name": "BTC",
        "assetId": 0,
        "szDecimals": 5
      },
      {
        "name": "ETH",
        "assetId": 1,
        "szDecimals": 4
      }
    ],
    "totalAssets": 180
  }
}
```

### L2 Order Book (BTC)

```json
{
  "success": true,
  "asset": "BTC",
  "data": {
    "topBid": "115000.0",
    "topAsk": "115004.0",
    "spread": "4.0000",
    "levels": [...]
  }
}
```

### Account State (with positions)

```json
{
  "success": true,
  "user": "0x02925457800afD5b7E638703248B23C2aa002049",
  "data": {
    "marginSummary": {
      "accountValue": "992.206732",
      "totalNtlPos": "19.64545",
      "totalRawUsd": "992.206732",
      "totalMarginUsed": "9.822725"
    },
    "assetPositions": [
      {
        "type": "oneWay",
        "position": {
          "coin": "ETH",
          "szi": "0.0055",
          "leverage": {
            "type": "cross",
            "value": 2
          },
          "entryPx": "3577.2",
          "positionValue": "19.64545",
          "unrealizedPnl": "-0.02915"
        }
      }
    ]
  }
}
```

## 🛠️ Setup

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Create `.env` file:**

   ```env
   HL_PRIVATE_KEY=your_private_key_here
   RPC_URL=your_rpc_url_here
   PORT=3000
   ```

3. **Start the server:**

   ```bash
   npm start
   ```

## 🔧 Configuration

The backend uses:

- **Hyperliquid SDK**: `@nktkas/hyperliquid` for direct API interaction
- **HTTP Transport**: For reliable data fetching (configured for testnet)
- **WebSocket Transport**: Available for real-time data
- **Ethers.js**: For wallet management
- **Express**: For REST API endpoints

## 📝 Complete API Usage Examples

### Market Data Commands

#### Get all available assets

```bash
curl -X GET "http://localhost:3000/api/meta" | jq .
```

#### Get all mid prices

```bash
curl -X GET "http://localhost:3000/api/mids" | jq .
```

#### Get BTC order book

```bash
curl -X GET "http://localhost:3000/api/l2book/BTC" | jq .
```

#### Get ETH order book

```bash
curl -X GET "http://localhost:3000/api/l2book/ETH" | jq .
```

#### Get exchange status

```bash
curl -X GET "http://localhost:3000/api/status" | jq .
```

#### Get funding history for BTC

```bash
curl -X GET "http://localhost:3000/api/funding/BTC" | jq .
```

### Account Data Commands

#### Get account state (positions, balance, margin)

```bash
curl -X GET "http://localhost:3000/api/account/state" | jq .
```

#### Get account balance only

```bash
curl -X GET "http://localhost:3000/api/account/state" | jq '.data.marginSummary'
```

#### Get positions only

```bash
curl -X GET "http://localhost:3000/api/account/state" | jq '.data.assetPositions'
```

#### Get open orders

```bash
curl -X GET "http://localhost:3000/api/account/orders" | jq .
```

#### Get trade history (fills)

```bash
curl -X GET "http://localhost:3000/api/account/fills" | jq .
```

#### Get portfolio information

```bash
curl -X GET "http://localhost:3000/api/account/portfolio" | jq .
```

### Order Management Commands

#### Place a buy order (long position)

```bash
curl -X POST "http://localhost:3000/api/order" \
  -H "Content-Type: application/json" \
  -d '{
    "asset": "ETH",
    "side": "long",
    "size": "0.001"
  }'
```

#### Place a sell order (short position)

```bash
curl -X POST "http://localhost:3000/api/order" \
  -H "Content-Type: application/json" \
  -d '{
    "asset": "BTC",
    "side": "short",
    "size": "0.0001"
  }'
```

#### Place a BTC order

```bash
curl -X POST "http://localhost:3000/api/order" \
  -H "Content-Type: application/json" \
  -d '{
    "asset": "BTC",
    "side": "long",
    "size": "0.0001"
  }'
```

#### Cancel a specific order by ID

```bash
curl -X DELETE "http://localhost:3000/api/order/12345" | jq .
```

#### Cancel all open orders

```bash
curl -X DELETE "http://localhost:3000/api/orders" | jq .
```

### Position Management Commands

#### Get current positions

```bash
curl -X GET "http://localhost:3000/api/positions" | jq .
```

#### Close a specific position (close all)

```bash
curl -X POST "http://localhost:3000/api/position/close" \
  -H "Content-Type: application/json" \
  -d '{
    "asset": "ETH"
  }'
```

#### Close a specific position (partial close)

```bash
curl -X POST "http://localhost:3000/api/position/close" \
  -H "Content-Type: application/json" \
  -d '{
    "asset": "ETH",
    "size": "0.002"
  }'
```

#### Close all positions

```bash
curl -X POST "http://localhost:3000/api/positions/close" | jq .
```

### Alternative Order Placement (CCXT)

#### Place order using CCXT library

```bash
curl -X POST "http://localhost:3000/api/order-ccxt" \
  -H "Content-Type: application/json" \
  -d '{
    "asset": "ETH",
    "side": "long",
    "size": "0.001"
  }'
```

### Asset Information Commands

#### Get available assets with prices

```bash
curl -X GET "http://localhost:3000/api/assets" | jq .
```

#### Get CCXT markets

```bash
curl -X GET "http://localhost:3000/api/markets-ccxt" | jq .
```

## 🎯 Quick Start Examples

### 1. Check Your Account

```bash
# Get account overview
curl -X GET "http://localhost:3000/api/account/state" | jq .

# Check if you have any positions
curl -X GET "http://localhost:3000/api/account/state" | jq '.data.assetPositions'

# Check your balance
curl -X GET "http://localhost:3000/api/account/state" | jq '.data.marginSummary.accountValue'
```

### 2. Place and Cancel an Order

```bash
# Place a small ETH order
curl -X POST "http://localhost:3000/api/order" \
  -H "Content-Type: application/json" \
  -d '{"asset": "ETH", "side": "long", "size": "0.001"}'

# Check if order was placed
curl -X GET "http://localhost:3000/api/account/orders" | jq .

# Cancel all orders (if any)
curl -X DELETE "http://localhost:3000/api/orders" | jq .
```

### 3. Monitor Market Data

```bash
# Get current ETH price
curl -X GET "http://localhost:3000/api/mids" | jq '.data.ETH'

# Get ETH order book
curl -X GET "http://localhost:3000/api/l2book/ETH" | jq '.data.topBid, .data.topAsk'

# Get ETH funding rate
curl -X GET "http://localhost:3000/api/funding/ETH" | jq '.data.history[-1]'
```

### 4. Manage Positions

```bash
# Check your current positions
curl -X GET "http://localhost:3000/api/positions" | jq .

# Close your ETH position completely
curl -X POST "http://localhost:3000/api/position/close" \
  -H "Content-Type: application/json" \
  -d '{"asset": "ETH"}'

# Close all positions at once
curl -X POST "http://localhost:3000/api/positions/close" | jq .
```

## 🧪 Testing

Run the test script to verify all endpoints:

```bash
node test_endpoints.js
```

## 📚 Documentation

This implementation is based on the official Hyperliquid documentation:

- [Hyperliquid FAQ](https://hyperliquid.gitbook.io/hyperliquid/)
- [@nktkas/hyperliquid SDK](https://www.npmjs.com/package/@nktkas/hyperliquid)

## 🔍 Key Insights

1. **Data Fetching Works Perfectly**: All market data, account data, and exchange information endpoints are functioning correctly.

2. **Order Placement Challenges**: The POST order endpoint may have issues due to:

   - Insufficient margin in testnet account
   - Wallet configuration requirements
   - Chain ID requirements (Hyperliquid requires chain 1337 for L1 actions)

3. **Testnet Environment**: Currently configured for Hyperliquid testnet. For mainnet, update the transport configuration.

## 🚨 Important Notes

- **Testnet Only**: Currently configured for Hyperliquid testnet
- **Wallet Funding**: Testnet accounts need to be funded at https://app.hyperliquid.xyz/testnet
- **Chain Requirements**: L1 actions require chain 1337
- **Minimum Order Size**: Orders must be worth at least $5
- **Correct URLs**: Using proper testnet URLs (`https://api.hyperliquid-testnet.xyz`)

## 🔄 Next Steps

1. **Fund Testnet Account**: Add funds to test order placement
2. **Test Order Placement**: Verify order placement with funded account
3. **Add Error Handling**: Improve error messages and validation
4. **Add WebSocket Subscriptions**: Real-time data streaming
5. **Add Authentication**: Secure endpoints with API keys

## 📞 Support

For issues with the Hyperliquid API, refer to:

- [Hyperliquid Discord](https://discord.gg/hyperliquid)
- [Hyperliquid Documentation](https://hyperliquid.gitbook.io/hyperliquid/)
