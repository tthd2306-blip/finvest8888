import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Global logging middleware
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
  });

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/test", (req, res) => {
    res.json({ message: "API is reachable" });
  });

  app.post("/api/gen-analysis", async (req, res) => {
    try {
      const { analysisData } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      
      if (!apiKey || apiKey === "" || apiKey.includes("MY_GEMINI_API_KEY")) {
        console.warn("GEMINI_API_KEY is missing or using placeholder.");
        return res.json({ 
          error: "API key is missing. Vui lòng cấu hình GEMINI_API_KEY trong Settings > Secrets.",
          needsKey: true 
        });
      }

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Hãy phân tích dữ liệu tài chính sau của người dùng và tạo báo cáo chi tiết bằng tiếng Việt, rõ ràng, thực tế và dễ hiểu.

Yêu cầu:
- Chỉ sử dụng dữ liệu được cung cấp.
- Không bịa số liệu.
- Giải thích cụ thể ý nghĩa của từng chỉ số.
- Nêu điểm mạnh, điểm yếu, rủi ro và cơ hội cải thiện.
- Phân tích nguyên nhân chi tiêu tăng (nếu có).
- Đưa ra khuyến nghị định lượng cụ thể.
- Văn phong chuyên nghiệp nhưng thân thiện.

Dữ liệu:
${JSON.stringify(analysisData)}`,
        config: {
          systemInstruction: "Bạn là cố vấn tài chính chuyên nghiệp. Hãy phân tích dữ liệu tài chính của người dùng và trả về báo cáo theo cấu trúc JSON định sẵn (deepAnalysis, strategy). Mọi nhận xét phải dựa trên dữ liệu thực tế và có chiều sâu.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              deepAnalysis: {
                type: Type.OBJECT,
                properties: {
                  investmentAnalysis: {
                    type: Type.OBJECT,
                    properties: {
                      expectedReturn: { type: Type.NUMBER },
                      insights: { type: Type.ARRAY, items: { type: Type.STRING } }
                    },
                    required: ["expectedReturn", "insights"]
                  },
                  optimization: {
                    type: Type.OBJECT,
                    properties: {
                      potentialSaving: { type: Type.NUMBER },
                      tips: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            title: { type: Type.STRING },
                            saving: { type: Type.NUMBER }
                          },
                          required: ["title", "saving"]
                        }
                      }
                    },
                    required: ["potentialSaving", "tips"]
                  },
                  contextualInsights: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ["investmentAnalysis", "optimization", "contextualInsights"]
              },
              strategy: {
                type: Type.OBJECT,
                properties: {
                  priorityActions: { type: Type.ARRAY, items: { type: Type.STRING } },
                  expenseControls: { type: Type.ARRAY, items: { type: Type.STRING } },
                  incomeOpportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
                  suggestedSavingsRate: {
                    type: Type.OBJECT,
                    properties: {
                      rate: { type: Type.NUMBER },
                      amount: { type: Type.NUMBER }
                    },
                    required: ["rate", "amount"]
                  },
                  plan90Days: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ["priorityActions", "expenseControls", "incomeOpportunities", "suggestedSavingsRate", "plan90Days"]
              }
            },
            required: ["deepAnalysis", "strategy"]
          }
        }
      });

      const text = response.text;
      if (!text) throw new Error("Empty response from AI");
      
      res.json(JSON.parse(text));
    } catch (error: any) {
      console.error("AI Analysis error:", error);
      
      // Propagate specific permission errors but with status 200 to bypass proxy error pages
      if (error.message?.includes("PERMISSION_DENIED") || error.message?.includes("403")) {
        return res.json({ 
          error: "Permission denied. Please ensure your Gemini API key is valid and has the necessary permissions.",
          details: error.message
        });
      }

      res.json({ error: "Failed to generate analysis", details: error.message });
    }
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, text } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      
      if (!apiKey || apiKey === "" || apiKey.includes("MY_GEMINI_API_KEY")) {
        return res.json({ error: "Gemini API key is not configured." });
      }

      const model = ai.getGenerativeModel({ 
        model: "gemini-1.5-flash", 
        systemInstruction: "Bạn là cố vấn tài chính AI chuyên nghiệp của FinVest. Hãy phân tích câu hỏi và trả lời chuyên sâu, tin cậy. Luôn sử dụng danh sách gạch đầu dòng để làm rõ các ý chính trong câu trả lời."
      });

      const chat = model.startChat({
        history: messages.map((m: any) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.text }],
        })),
      });

      const result = await chat.sendMessage(text);
      const response = await result.response;
      res.json({ text: response.text() });
    } catch (error: any) {
      console.error("Chat error:", error);
      res.status(500).json({ error: "Failed to get AI response", details: error.message });
    }
  });

  // Stock Price Proxy
  app.get("/api/stock/:symbol", async (req, res) => {
    let { symbol } = req.params;
    symbol = symbol.toUpperCase();
    
    try {
      if (symbol === "VNINDEX") {
        const to = Math.floor(Date.now() / 1000);
        const from = to - 86400 * 5; // Look back 5 days
        const response = await fetch(`https://dchart-api.vndirect.com.vn/dchart/history?resolution=D&symbol=VNINDEX&from=${from}&to=${to}`);
        if (!response.ok) throw new Error("Failed to fetch VNINDEX");
        const data = await response.json();
        if (data.s === "ok" && data.c.length > 0) {
          const lastIdx = data.c.length - 1;
          const preIdx = Math.max(0, lastIdx - 1);
          const close = data.c[lastIdx];
          const prevClose = data.c[preIdx];
          const percentChange = ((close - prevClose) / prevClose) * 100;
          
          return res.json({
            price: close,
            close,
            percentChange,
            basicPrice: prevClose,
            open: data.o[lastIdx],
            high: data.h[lastIdx],
            low: data.l[lastIdx],
            accumulatedVol: data.v[lastIdx] * 1000,
            accumulatedVal: data.v[lastIdx] * close * 1000,
            lastTime: "14:45"
          });
        }
        throw new Error("No data");
      }

      const response = await fetch(`https://api-finance-t19.24hmoney.vn/v1/ios/stock/detail?symbol=${symbol}`);
      if (!response.ok) throw new Error("Failed to fetch from 24hmoney");
      const json = await response.json();
      if (json.data?.share_detail) {
        const detail = json.data.share_detail;
        return res.json({
          price: detail.match_price || detail.close_price,
          close: detail.close_price,
          percentChange: detail.change_percent,
          basicPrice: detail.basic_price,
          open: detail.open_price,
          high: detail.hieghest_price || detail.highest_price || detail.close_price,
          low: detail.lowest_price || detail.close_price,
          accumulatedVol: detail.accumylated_vol * 10,
          accumulatedVal: detail.accumulated_val * 1000000000,
          lastTime: detail.time
        });
      }
      throw new Error("Invalid format");
    } catch (error) {
      console.error(`Error fetching stock ${symbol}:`, error);
      res.status(500).json({ error: "Failed to fetch stock data" });
    }
  });

  // Stock Chart Proxy (Last Day)
  app.get("/api/stock/:symbol/chart", async (req, res) => {
    let { symbol } = req.params;
    symbol = symbol.toUpperCase();
    try {
      const to = Math.floor(Date.now() / 1000);
      const from = to - 86400 * 3; // Look back 3 days to ensure we have data
      const response = await fetch(`https://dchart-api.vndirect.com.vn/dchart/history?resolution=15&symbol=${symbol}&from=${from}&to=${to}`);
      if (!response.ok) throw new Error("Failed to fetch chart");
      const data = await response.json();
      
      if (data.s === "ok") {
        // take only the last day's data, which means the latter portion
        const points = data.t.map((timestamp: number, idx: number) => {
          const date = new Date(timestamp * 1000);
          return {
            timestamp,
            time: `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`,
            price: data.c[idx],
            open: data.o[idx],
            high: data.h[idx],
            low: data.l[idx],
          };
        });
        
        if (points.length === 0) return res.json([]);
        
        // simple heuristic: last 25 points or so forms the intraday curve (day ~ 20 bars of 15m)
        const lastDayPoints = points.slice(-30);
        return res.json(lastDayPoints);
      }
      res.json([]);
    } catch (error) {
      console.error(`Error fetching chart ${symbol}:`, error);
      res.status(500).json({ error: "Failed to fetch chart data" });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Global Error Handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("Global error handler caught:", err);
    res.status(err.status || 500).json({
      error: "Unexpected server error",
      details: err.message || String(err)
    });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
