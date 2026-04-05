const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer config — Local Disk Storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB limit
  fileFilter: (req, file, cb) => {
    const allowed = [
      "image/jpeg", "image/png", "image/gif", "image/webp",
      "application/pdf", "text/plain", "application/zip"
    ];
    if (allowed.includes(file.mimetype) || file.mimetype.startsWith("video/") || file.mimetype.startsWith("audio/")) {
      cb(null, true);
    } else {
      cb(new Error("File type not allowed"), false);
    }
  }
});

// ── POST /api/files/upload ────────────────────────────────────────────────────
const uploadFile = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file provided" });

    // Serve public URL (assuming the backend serves /uploads statically)
    const backendUrl = process.env.BACKEND_URL || "http://localhost:5000";
    const publicUrl = `${backendUrl}/uploads/${req.file.filename}`;

    const isImage = req.file.mimetype.startsWith("image/");
    const messageType = isImage ? "image" : "file";

    return res.json({ 
      fileUrl:     publicUrl, 
      messageType, 
      fileName:    req.file.originalname, 
      fileSize:    req.file.size 
    });
  } catch (err) {
    console.error("uploadFile:", err.message);
    return res.status(500).json({ error: "File upload failed: " + err.message });
  }
};

module.exports = { upload, uploadFile };
