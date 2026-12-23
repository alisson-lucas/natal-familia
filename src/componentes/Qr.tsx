import QRCode from "qrcode";

export function Qr({ texto, className }: { texto: string; className?: string }) {
  const { size, data } = QRCode.create(texto, { errorCorrectionLevel: "M" }).modules;
  let d = "";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (data[y * size + x]) d += `M${x} ${y}h1v1h-1z`;
  return (
    <svg viewBox={`-3 -3 ${size + 6} ${size + 6}`} className={className} shapeRendering="crispEdges" role="img" aria-label="QR code">
      <rect x={-3} y={-3} width={size + 6} height={size + 6} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}
