import axios from "axios";
import { getAddress, signMessage } from "./wallet";

const BASE_URL = "https://api.hyperliquid-testnet.xyz";

export const placeLimitOrder = async (): Promise<any> => {
  const subaccount = getAddress();
  const nonce = Date.now();

  const order = {
    coin: "ETH",
    isBuy: true,
    sz: "0.01",
    limitPx: "2500",
    orderType: "limit",
    reduceOnly: false,
    tif: "Gtc",
  };

  const payload = {
    action: "place",
    type: "order",
    group: "default",
    order,
    nonce,
    subaccount,
  };

  const signature = await signMessage(JSON.stringify(payload));

  const res = await axios.post(`${BASE_URL}/exchange`, {
    ...payload,
    signature,
  });

  return res.data;
};
