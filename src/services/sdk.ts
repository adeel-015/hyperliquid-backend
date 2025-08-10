import {
  ExchangeClient,
  InfoClient,
  WebSocketTransport,
  HttpTransport,
} from "@nktkas/hyperliquid";
import { ethers } from "ethers";
import "dotenv/config";

if (!process.env.HL_PRIVATE_KEY || !process.env.RPC_URL) {
  throw new Error(
    "HL_PRIVATE_KEY and/or RPC_URL are not set in the .env file."
  );
}

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);

// Export the wallet directly
export const wallet = new ethers.Wallet(process.env.HL_PRIVATE_KEY, provider);

export const transport = new HttpTransport({
  isTestnet: true, // Ensure we are using the testnet
  timeout: 10000,
});

// Alternative WebSocket transport for testnet
export const wsTransport = new WebSocketTransport({
  url: "wss://api.hyperliquid-testnet.xyz/ws",
  timeout: 10000,
});

export const exchangeClient = new ExchangeClient({
  wallet,
  transport,
  isTestnet: true, // Ensure client knows it's testnet
});
export const infoClient = new InfoClient({ transport });
export const userAddress = wallet.address as `0x${string}`;

console.log(`SDK initialized for address: ${userAddress}`);
console.log(`Using testnet: ${transport.isTestnet ? "Yes" : "No"}`);
