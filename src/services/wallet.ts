import { ethers, JsonRpcProvider } from "ethers";
import dotenv from "dotenv";

dotenv.config();

const provider = new JsonRpcProvider(process.env.RPC_URL!);
const wallet = new ethers.Wallet(process.env.HL_PRIVATE_KEY!, provider);

export const signMessage = async (message: string): Promise<string> => {
  return await wallet.signMessage(message);
};

export const getAddress = (): string => {
  return wallet.address;
};
