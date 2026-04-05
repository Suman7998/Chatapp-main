/**
 * Shared Whiteboard — Canvas-based drawing tool for collaboration
 * Uses Socket.IO to sync strokes in real-time
 */
import { useRef, useState, useEffect, useCallback } from "react";
import { useSocket } from "../../context/SocketContext";

const COLORS = ["#7c6af7","#10b981","#f59e0b","#ef4444","#3b82f6","#ec4899","#ffffff","#6b7280"];

export default function WhiteboardPanel({ isOpen, onClose, roomId }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const lastPos = useRef(null);
  const { socket } = useSocket();

  const [color, setColor] = useState("#7c6af7");
  const [size, setSize]   = useState(4);
  const [mode, setMode]   = useState("draw"); // "draw" | "erase"

  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches?.[0];
    const clientX = touch?.clientX ?? e.clientX;
    const clientY = touch?.clientY ?? e.clientY;
    return {
      x: (clientX - rect.left) * (canvas.width  / rect.width),
      y: (clientY - rect.top)  * (canvas.height / rect.height),
    };
  };

  const drawStroke = useCallback((ctx, from, to, strokeColor, strokeSize, erase) => {
    ctx.globalCompositeOperation = erase ? "destination-out" : "source-over";
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth   = strokeSize;
    ctx.lineCap     = "round";
    ctx.lineJoin    = "round";
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }, []);

  // Receive remote draw events
  useEffect(() => {
    if (!socket || !isOpen) return;
    const onDraw = ({ from, to, color: c, size: s, erase }) => {
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) drawStroke(ctx, from, to, c, s, erase);
    };
    const onClear = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    socket.on("whiteboard:draw",  onDraw);
    socket.on("whiteboard:clear", onClear);
    return () => {
      socket.off("whiteboard:draw",  onDraw);
      socket.off("whiteboard:clear", onClear);
    };
  }, [socket, isOpen, drawStroke]);

  const onPointerDown = (e) => {
    drawing.current = true;
    const canvas = canvasRef.current;
    lastPos.current = getPos(e, canvas);
  };

  const onPointerMove = (e) => {
    if (!drawing.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const pos = getPos(e, canvas);
    const from = lastPos.current;
    const erase = mode === "erase";

    drawStroke(ctx, from, pos, color, size, erase);
    socket?.emit("whiteboard:draw", { roomId, from, to: pos, color, size, erase });
    lastPos.current = pos;
  };

  const onPointerUp = () => { drawing.current = false; };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    socket?.emit("whiteboard:clear", { roomId });
  };

  const downloadCanvas = () => {
    const canvas = canvasRef.current;
    const link = document.createElement("a");
    link.download = "whiteboard.png";
    link.href = canvas.toDataURL();
    link.click();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-surface-900/95 backdrop-blur">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-4 py-3 bg-surface-800 border-b border-surface-600 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-lg">🎨</span>
          <span className="text-sm font-semibold text-gray-200">Whiteboard</span>
        </div>

        {/* Colors */}
        <div className="flex gap-1.5 ml-2">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => { setColor(c); setMode("draw"); }}
              style={{ background: c }}
              className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 ${color === c && mode === "draw" ? "border-white scale-110" : "border-transparent"}`}
            />
          ))}
        </div>

        {/* Brush size */}
        <input
          type="range" min="1" max="20" value={size}
          onChange={(e) => setSize(parseInt(e.target.value))}
          className="w-20 accent-accent"
        />
        <span className="text-xs text-gray-500 w-4">{size}</span>

        {/* Eraser */}
        <button
          onClick={() => setMode(mode === "erase" ? "draw" : "erase")}
          className={`btn-ghost text-xs gap-1 ${mode === "erase" ? "text-accent bg-accent/10" : ""}`}
        >
          ✏️ {mode === "erase" ? "Drawing" : "Eraser"}
        </button>

        <div className="ml-auto flex gap-2">
          <button onClick={clearCanvas} className="btn-ghost text-xs text-red-400 hover:text-red-300">🗑 Clear</button>
          <button onClick={downloadCanvas} className="btn-ghost text-xs">💾 Save</button>
          <button onClick={onClose} className="btn-ghost text-xs">✕ Close</button>
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 overflow-hidden bg-white cursor-crosshair">
        <canvas
          ref={canvasRef}
          width={1920}
          height={1080}
          className="w-full h-full object-contain"
          onMouseDown={onPointerDown}
          onMouseMove={onPointerMove}
          onMouseUp={onPointerUp}
          onMouseLeave={onPointerUp}
          onTouchStart={(e) => { e.preventDefault(); onPointerDown(e); }}
          onTouchMove={(e) => { e.preventDefault(); onPointerMove(e); }}
          onTouchEnd={onPointerUp}
          style={{ touchAction: "none" }}
        />
      </div>
    </div>
  );
}
