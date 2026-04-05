require("dotenv").config();
const http    = require("http");
const dns     = require("dns");
const app     = require("./app");
const connectDB = require("./config/db");
const setupSocket = require("./config/socket");
const chatSocket  = require("./sockets/chatSocket");

if (dns.setDefaultResultOrder) dns.setDefaultResultOrder("ipv4first");
try { dns.setServers(["8.8.8.8", "8.8.4.4"]); } catch (_) {}

const start = async () => {
  // Connect to MongoDB
  await connectDB();

  const server = http.createServer(app);
  const io     = setupSocket(server);
  chatSocket(io);

  let port = parseInt(process.env.PORT, 10) || 5000;
  const maxAttempts = 10;
  let attempts = 0;

  const listen = () => {
    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        attempts += 1;
        if (attempts >= maxAttempts) {
          console.error(`❌ Port ${port} in use, and no free port found.`);
          process.exit(1);
        }
        port += 1;
        console.warn(`⚠️  Port in use. Retrying on port ${port}...`);
        server.listen(port);
        return;
      }
      throw err;
    });

    server.listen(port, () => {
      console.log(`🚀 GRAVITY Engine running on port ${port}`);
    });
  };

  listen();
};

start().catch((err) => { console.error("Fatal:", err.message); process.exit(1); });
