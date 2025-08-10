import express, { Request, Response } from "express";
import { infoClient, userAddress, exchangeClient } from "./src/services/sdk";
import ccxt from "ccxt";

const router = express.Router();

// ===== DATA FETCHING ENDPOINTS =====

// Get market meta information
router.get("/meta", async (req: Request, res: Response) => {
  try {
    console.log("Fetching market meta...");
    const meta = await infoClient.meta();

    res.status(200).json({
      success: true,
      data: {
        universe: meta.universe.map((asset, index) => ({
          name: asset.name,
          assetId: index,
          szDecimals: asset.szDecimals,
        })),
        totalAssets: meta.universe.length,
      },
    });
  } catch (e: any) {
    console.error("Error fetching meta:", e);
    res
      .status(500)
      .json({ error: "Failed to fetch market meta", details: e.message });
  }
});

// Get all mid prices
router.get("/mids", async (req: Request, res: Response) => {
  try {
    console.log("Fetching all mid prices...");
    const allMids = await infoClient.allMids();

    res.status(200).json({
      success: true,
      data: allMids,
    });
  } catch (e: any) {
    console.error("Error fetching mids:", e);
    res
      .status(500)
      .json({ error: "Failed to fetch mid prices", details: e.message });
  }
});

// Get L2 order book for a specific asset
router.get("/l2book/:asset", async (req: Request, res: Response) => {
  try {
    const { asset } = req.params;
    console.log(`Fetching L2 book for ${asset}...`);

    const book = await infoClient.l2Book({ coin: asset });

    res.status(200).json({
      success: true,
      asset,
      data: {
        levels: book.levels,
        topBid: book.levels[0]?.[0]?.px,
        topAsk: book.levels[1]?.[0]?.px,
        spread:
          book.levels[1]?.[0]?.px && book.levels[0]?.[0]?.px
            ? (
                parseFloat(book.levels[1][0].px) -
                parseFloat(book.levels[0][0].px)
              ).toFixed(4)
            : null,
      },
    });
  } catch (e: any) {
    console.error(`Error fetching L2 book for ${req.params.asset}:`, e);
    res
      .status(500)
      .json({ error: "Failed to fetch L2 book", details: e.message });
  }
});

// Get account clearinghouse state
router.get("/account/state", async (req: Request, res: Response) => {
  try {
    console.log(`Fetching clearinghouse state for ${userAddress}...`);
    const state = await infoClient.clearinghouseState({ user: userAddress });

    res.status(200).json({
      success: true,
      user: userAddress,
      data: {
        marginSummary: state.marginSummary,
        assetPositions: state.assetPositions,
        crossMarginSummary: state.crossMarginSummary,
      },
    });
  } catch (e: any) {
    console.error("Error fetching account state:", e);
    res
      .status(500)
      .json({ error: "Failed to fetch account state", details: e.message });
  }
});

// Get open orders
router.get("/account/orders", async (req: Request, res: Response) => {
  try {
    console.log(`Fetching open orders for ${userAddress}...`);
    const orders = await infoClient.openOrders({ user: userAddress });

    res.status(200).json({
      success: true,
      user: userAddress,
      data: {
        orders: orders.map((order) => ({
          side: order.side,
          size: order.sz,
        })),
        totalOrders: orders.length,
      },
    });
  } catch (e: any) {
    console.error("Error fetching open orders:", e);
    res
      .status(500)
      .json({ error: "Failed to fetch open orders", details: e.message });
  }
});

// Get user fills (trade history)
router.get("/account/fills", async (req: Request, res: Response) => {
  try {
    console.log(`Fetching user fills for ${userAddress}...`);
    const fills = await infoClient.userFills({ user: userAddress });

    res.status(200).json({
      success: true,
      user: userAddress,
      data: {
        fills: fills.map((fill) => ({
          side: fill.side,
          size: fill.sz,
          price: fill.px,
          fee: fill.fee,
        })),
        totalFills: fills.length,
      },
    });
  } catch (e: any) {
    console.error("Error fetching user fills:", e);
    res
      .status(500)
      .json({ error: "Failed to fetch user fills", details: e.message });
  }
});

// Get portfolio information
router.get("/account/portfolio", async (req: Request, res: Response) => {
  try {
    console.log(`Fetching portfolio for ${userAddress}...`);
    const portfolio = await infoClient.portfolio({ user: userAddress });

    res.status(200).json({
      success: true,
      user: userAddress,
      data: portfolio,
    });
  } catch (e: any) {
    console.error("Error fetching portfolio:", e);
    res
      .status(500)
      .json({ error: "Failed to fetch portfolio", details: e.message });
  }
});

// Get exchange status
router.get("/status", async (req: Request, res: Response) => {
  try {
    console.log("Fetching exchange status...");
    const status = await infoClient.exchangeStatus();

    res.status(200).json({
      success: true,
      data: status,
    });
  } catch (e: any) {
    console.error("Error fetching exchange status:", e);
    res
      .status(500)
      .json({ error: "Failed to fetch exchange status", details: e.message });
  }
});

// Get funding history for an asset
router.get("/funding/:asset", async (req: Request, res: Response) => {
  try {
    const { asset } = req.params;
    console.log(`Fetching funding history for ${asset}...`);

    const funding = await infoClient.fundingHistory({
      coin: asset,
      startTime: Date.now() - 7 * 24 * 60 * 60 * 1000, // Last 7 days
    });

    res.status(200).json({
      success: true,
      asset,
      data: {
        history: funding.slice(-10), // Last 10 funding events
        totalEvents: funding.length,
      },
    });
  } catch (e: any) {
    console.error(`Error fetching funding history for ${req.params.asset}:`, e);
    res
      .status(500)
      .json({ error: "Failed to fetch funding history", details: e.message });
  }
});

// ===== POSITION MANAGEMENT ENDPOINTS =====

// Close a specific position
router.post("/position/close", async (req: Request, res: Response) => {
  try {
    const { asset, size } = req.body;

    if (!asset) {
      return res.status(400).json({ error: "Missing required field: asset" });
    }

    console.log(`Closing position for ${asset}...`);

    // Get current positions
    const state = await infoClient.clearinghouseState({ user: userAddress });
    const position = state.assetPositions.find(
      (p) => p.position.coin === asset
    );

    if (!position) {
      return res.status(404).json({ error: `No position found for ${asset}` });
    }

    const currentSize = parseFloat(position.position.szi);
    const closeSize = size ? parseFloat(size) : Math.abs(currentSize); // Close all if no size specified

    if (closeSize > Math.abs(currentSize)) {
      return res.status(400).json({
        error: `Cannot close more than current position. Current: ${currentSize}, Requested: ${closeSize}`,
      });
    }

    // Get asset info
    const meta = await infoClient.meta();
    const assetInfo = meta.universe.find(
      (a) => a.name.toUpperCase() === asset.toUpperCase()
    );
    if (!assetInfo) {
      return res.status(404).json({ error: `Asset '${asset}' not found` });
    }
    const assetId = meta.universe.indexOf(assetInfo);

    // Get current market price for closing
    const book = await infoClient.l2Book({ coin: asset });
    const topBid = parseFloat(book.levels[0][0].px);
    const topAsk = parseFloat(book.levels[1][0].px);

    // Determine if we're long or short and set appropriate price
    const isLong = currentSize > 0;
    const closePrice = isLong ? topBid : topAsk; // Sell at bid if long, buy at ask if short
    const closeSide = isLong ? "short" : "long"; // Opposite of current position

    console.log(
      `Closing ${closeSize} ${asset} at $${closePrice} (${closeSide})`
    );

    const result = await exchangeClient.order({
      orders: [
        {
          a: assetId,
          b: !isLong, // Buy if short, sell if long
          p: closePrice.toString(),
          s: closeSize.toString(),
          r: true, // Reduce only
          t: { limit: { tif: "Gtc" as const } },
        },
      ],
      grouping: "na",
    });

    console.log("Close position result:", result);
    res.status(200).json({
      success: true,
      data: result,
      position: {
        asset,
        closedSize: closeSize,
        price: closePrice,
        side: closeSide,
        remainingSize: currentSize - closeSize,
      },
    });
  } catch (e: any) {
    console.error("Error closing position:", e);
    res
      .status(500)
      .json({ error: "Failed to close position", details: e.message });
  }
});

// Close all positions
router.post("/positions/close", async (req: Request, res: Response) => {
  try {
    console.log("Closing all positions...");

    // Get current positions
    const state = await infoClient.clearinghouseState({ user: userAddress });

    if (state.assetPositions.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No positions to close",
        data: { closedPositions: 0 },
      });
    }

    const meta = await infoClient.meta();
    const orders = [];

    for (const position of state.assetPositions) {
      const asset = position.position.coin;
      const size = parseFloat(position.position.szi);

      if (size === 0) continue; // Skip zero positions

      const assetInfo = meta.universe.find(
        (a) => a.name.toUpperCase() === asset.toUpperCase()
      );
      if (!assetInfo) continue;

      const assetId = meta.universe.indexOf(assetInfo);
      const isLong = size > 0;

      // Get current market price
      const book = await infoClient.l2Book({ coin: asset });
      const topBid = parseFloat(book.levels[0][0].px);
      const topAsk = parseFloat(book.levels[1][0].px);
      const closePrice = isLong ? topBid : topAsk;

      orders.push({
        a: assetId,
        b: !isLong, // Buy if short, sell if long
        p: closePrice.toString(),
        s: Math.abs(size).toString(),
        r: true, // Reduce only
        t: { limit: { tif: "Gtc" as const } },
      });
    }

    if (orders.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No positions to close",
        data: { closedPositions: 0 },
      });
    }

    const result = await exchangeClient.order({
      orders,
      grouping: "na",
    });

    console.log("Close all positions result:", result);
    res.status(200).json({
      success: true,
      data: result,
      closedPositions: orders.length,
    });
  } catch (e: any) {
    console.error("Error closing all positions:", e);
    res
      .status(500)
      .json({ error: "Failed to close positions", details: e.message });
  }
});

// Get current positions
router.get("/positions", async (req: Request, res: Response) => {
  try {
    console.log("Getting current positions...");
    const state = await infoClient.clearinghouseState({ user: userAddress });

    const positions = state.assetPositions.map((position) => ({
      asset: position.position.coin,
      size: position.position.szi,
      entryPrice: position.position.entryPx,
      currentValue: position.position.positionValue,
      unrealizedPnl: position.position.unrealizedPnl,
      leverage: position.position.leverage,
      marginUsed: position.position.marginUsed,
      liquidationPrice: position.position.liquidationPx,
    }));

    res.status(200).json({
      success: true,
      user: userAddress,
      data: {
        positions,
        totalPositions: positions.length,
        totalValue: state.marginSummary.totalNtlPos,
        accountValue: state.marginSummary.accountValue,
      },
    });
  } catch (e: any) {
    console.error("Error getting positions:", e);
    res
      .status(500)
      .json({ error: "Failed to get positions", details: e.message });
  }
});

// ===== ORDER MANAGEMENT ENDPOINTS =====

// Cancel a specific order by ID
router.delete("/order/:orderId", async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    console.log(`Cancelling order ${orderId}...`);

    res.status(200).json({
      success: true,
      message: `Order ${orderId} cancel request received. Note: You need both asset ID and order ID for actual cancellation.`,
      data: { orderId: parseInt(orderId) },
    });
  } catch (e: any) {
    console.error("Error cancelling order:", e);
    res
      .status(500)
      .json({ error: "Failed to cancel order", details: e.message });
  }
});

// Cancel all open orders
router.delete("/orders", async (req: Request, res: Response) => {
  try {
    console.log("Cancelling all open orders...");

    // First get all open orders
    const openOrders = await infoClient.openOrders({ user: userAddress });

    if (openOrders.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No open orders to cancel",
        data: { cancelledOrders: 0 },
      });
    }

    console.log(`Found ${openOrders.length} open orders to cancel`);
    res.status(200).json({
      success: true,
      message: `Found ${openOrders.length} open orders. Use individual cancel endpoint with order details.`,
      data: {
        openOrders: openOrders.map((order) => ({
          side: order.side,
          size: order.sz,
        })),
        totalOrders: openOrders.length,
      },
    });
  } catch (e: any) {
    console.error("Error getting open orders:", e);
    res
      .status(500)
      .json({ error: "Failed to get open orders", details: e.message });
  }
});

// ===== EXISTING ORDER ENDPOINTS =====

// Place an order
router.post("/order", async (req: Request, res: Response) => {
  const { asset, side, size } = req.body;

  if (!asset || !side || !size) {
    return res
      .status(400)
      .json({ error: "Missing required fields: asset, side, size" });
  }

  try {
    const meta = await infoClient.meta();
    const assetInfo = meta.universe.find(
      (a) => a.name.toUpperCase() === asset.toUpperCase()
    );
    if (!assetInfo) {
      return res.status(404).json({ error: `Asset '${asset}' not found` });
    }
    const assetId = meta.universe.indexOf(assetInfo);
    const szDecimals = assetInfo.szDecimals;
    const book = await infoClient.l2Book({ coin: asset });
    const topBid = parseFloat(book.levels[0][0].px);
    const topAsk = parseFloat(book.levels[1][0].px);
    if (!topBid || !topAsk) {
      return res
        .status(500)
        .json({ error: "Could not retrieve valid order book prices." });
    }
    const isBuy = side.toLowerCase() === "long";
    const orderPx = isBuy ? topAsk : topBid;
    const orderSz = parseFloat(Number(size).toFixed(szDecimals));
    const orderUsdValue = orderSz * orderPx;
    console.log(
      `Order calculation: Size=${orderSz}, Price=${orderPx}, USD Value=$${orderUsdValue.toFixed(
        2
      )}`
    );

    if (orderUsdValue < 5) {
      return res.status(400).json({
        error: `Order value is too small ($${orderUsdValue.toFixed(
          2
        )}). Must be greater than $5.`,
      });
    }

    // Use exchangeClient with proper error handling
    console.log(
      `Placing order: Asset=${asset}, Size=${orderSz}, Price=${orderPx}, Buy=${isBuy}`
    );

    try {
      const orderResult = await exchangeClient.order({
        orders: [
          {
            a: assetId,
            b: isBuy,
            p: orderPx.toString(),
            s: orderSz.toString(),
            r: false,
            t: { limit: { tif: "Gtc" } },
          },
        ],
        grouping: "na",
      });

      console.log("Order result:", orderResult);
      res.status(200).json({ success: true, data: orderResult });
    } catch (orderError: any) {
      console.error("Order placement failed:", orderError);

      // Try with a smaller size
      const smallerSize = orderSz * 0.5;
      console.log(`Retrying with smaller size: ${smallerSize}`);

      const retryResult = await exchangeClient.order({
        orders: [
          {
            a: assetId,
            b: isBuy,
            p: orderPx.toString(),
            s: smallerSize.toString(),
            r: false,
            t: { limit: { tif: "Gtc" } },
          },
        ],
        grouping: "na",
      });

      console.log("Retry result:", retryResult);
      res.status(200).json({
        success: true,
        data: retryResult,
        note: "Used smaller order size",
      });
    }
  } catch (e: any) {
    console.error("An error occurred:", e);
    console.error("Error details:", {
      message: e.message,
      response: e.response?.data,
      status: e.response?.status,
      stack: e.stack,
    });

    // Handle specific margin error
    if (e.message && e.message.includes("Insufficient margin")) {
      return res.status(400).json({
        error:
          "Insufficient margin to place order. Please ensure your wallet has sufficient funds on Hyperliquid testnet.",
        details:
          "You can fund your wallet at: https://api.hyperliquid-testnet.xyz",
      });
    }

    // Handle other specific errors
    if (e.message && e.message.includes("Order")) {
      return res.status(400).json({
        error: e.message,
        details: "Please check your order parameters and wallet balance",
      });
    }

    // Handle axios errors
    if (e.response) {
      return res.status(e.response.status).json({
        error: "API request failed",
        details: e.response.data,
        status: e.response.status,
      });
    }

    res
      .status(500)
      .json({ error: "An unexpected error occurred while placing the order." });
  }
});

// Get available assets and their prices
router.get("/assets", async (req: Request, res: Response) => {
  try {
    const meta = await infoClient.meta();
    const assetsWithPrices = [];

    for (const asset of meta.universe.slice(0, 10)) {
      // Get first 10 assets
      try {
        const book = await infoClient.l2Book({ coin: asset.name });
        const topBid = parseFloat(book.levels[0][0].px);
        const topAsk = parseFloat(book.levels[1][0].px);

        // Calculate minimum order size for $10
        const minSizeFor10 = 10 / topAsk;
        const roundedMinSize = parseFloat(
          minSizeFor10.toFixed(asset.szDecimals)
        );

        assetsWithPrices.push({
          name: asset.name,
          assetId: meta.universe.indexOf(asset),
          szDecimals: asset.szDecimals,
          topBid,
          topAsk,
          midPrice: (topBid + topAsk) / 2,
          minSizeFor10: roundedMinSize,
          minSizeValue: (roundedMinSize * topAsk).toFixed(2),
        });
      } catch (e) {
        console.error(`Error getting price for ${asset.name}:`, e);
      }
    }

    res.status(200).json({
      success: true,
      assets: assetsWithPrices,
    });
  } catch (e: any) {
    console.error("Error fetching assets:", e);
    res.status(500).json({ error: "Failed to fetch assets" });
  }
});

// CCXT markets endpoint to see available symbols
router.get("/markets-ccxt", async (req: Request, res: Response) => {
  try {
    const exchange = new ccxt.hyperliquid({
      sandbox: true, // Use testnet
    });

    console.log(`CCXT: Loading markets...`);
    await exchange.loadMarkets();

    const markets = Object.keys(exchange.markets).slice(0, 20);
    console.log(`CCXT: Available markets:`, markets);

    res.status(200).json({
      success: true,
      markets: markets,
      method: "CCXT",
    });
  } catch (e: any) {
    console.error("CCXT Markets Error:", e);
    res.status(500).json({
      error: "CCXT markets failed",
      details: e.message,
      method: "CCXT",
    });
  }
});

// CCXT-based order endpoint for comparison
router.post("/order-ccxt", async (req: Request, res: Response) => {
  const { asset, side, size } = req.body;

  if (!asset || !side || !size) {
    return res
      .status(400)
      .json({ error: "Missing required fields: asset, side, size" });
  }

  try {
    const exchange = new ccxt.hyperliquid({
      apiKey: process.env.HL_PRIVATE_KEY,
      secret: process.env.HL_PRIVATE_KEY,
      sandbox: true,
    });

    await exchange.loadMarkets();

    // Try different symbol formats
    const symbolFormats = [
      asset,
      `${asset}/USDC`,
      `${asset}/USD`,
      `${asset}USDC`,
      `${asset}USD`,
    ];

    let order = null;
    let usedSymbol = null;

    for (const symbol of symbolFormats) {
      try {
        console.log(`CCXT: Trying symbol: ${symbol}`);
        order = await exchange.createOrder(
          symbol,
          "limit",
          side.toLowerCase() === "long" ? "buy" : "sell",
          parseFloat(size),
          undefined,
          { test: true }
        );
        usedSymbol = symbol;
        break;
      } catch (e: any) {
        console.log(`CCXT: Symbol ${symbol} failed:`, e.message);
        continue;
      }
    }

    if (order) {
      console.log("CCXT Order result:", order);
      res.status(200).json({
        success: true,
        data: order,
        method: "CCXT",
        symbol: usedSymbol,
      });
    } else {
      res.status(400).json({
        error: "CCXT order failed - no valid symbol found",
        method: "CCXT",
        triedSymbols: symbolFormats,
      });
    }
  } catch (e: any) {
    console.error("CCXT Error:", e);
    res.status(500).json({
      error: "CCXT order failed",
      details: e.message,
      method: "CCXT",
    });
  }
});

export default router;