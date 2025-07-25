"use client";
import { useState, useRef } from "react";

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

export default function ImageCompressPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [originalSize, setOriginalSize] = useState<number | null>(null);
  const [compressedSize, setCompressedSize] = useState<number | null>(null);
  const [compressionLevel, setCompressionLevel] = useState<number>(1); // 0: Low, 1: Medium, 2: High
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showToast, setShowToast] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setResultUrl(null);
    setCompressedSize(null);
    setError(null);
    if (selected) {
      setOriginalSize(selected.size);
      setPreview(URL.createObjectURL(selected));
    } else {
      setOriginalSize(null);
      setPreview(null);
    }
  };

  const handleClear = () => {
    setFile(null);
    setOriginalSize(null);
    setCompressedSize(null);
    setResultUrl(null);
    setError(null);
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Estimate output size based on level (very rough heuristic)
  const getEstimatedSize = () => {
    if (!originalSize) return null;
    let factor = [0.8, 0.6, 0.4][compressionLevel];
    return Math.round(originalSize * factor);
  };

  const handleCompress = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResultUrl(null);
    setCompressedSize(null);
    setShowWarning(false);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("level", String(compressionLevel));
    try {
      const response = await fetch("http://127.0.0.1:8000/image/compress", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Compression failed");
      const blob = await response.blob();
      setCompressedSize(blob.size);
      const url = window.URL.createObjectURL(blob);
      setResultUrl(url);
      if (originalSize && blob.size / originalSize > 0.9) {
        setShowWarning(true);
      }
    } catch (err) {
      setError("Failed to compress image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2500);
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gradient-to-br from-green-50 via-white to-blue-50">
      <div className="w-full max-w-lg bg-white/80 rounded-2xl shadow-xl flex flex-col items-center p-10">
        <h1 className="text-3xl font-extrabold mb-3 text-gray-900">Compress Image</h1>
        <p className="mb-8 text-lg text-gray-600 text-center">Reduce image file size while keeping good quality.</p>
        <input
          id="image-upload"
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="mb-4 block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
          ref={fileInputRef}
        />
        {preview && (
          <div className="flex flex-col items-center mb-4">
            <img src={preview} alt="Preview" className="w-40 h-40 object-contain rounded border shadow mb-2" />
            {file && (
              <span className="text-xs text-gray-500">{file.name} ({file.type})</span>
            )}
          </div>
        )}
        {file && (
          <div className="mb-4 w-full flex flex-col items-center">
            <span className="text-xs text-gray-500 mb-2">Original Size: {originalSize !== null ? formatBytes(originalSize) : "-"}</span>
            <label className="w-full flex flex-col items-center mb-2">
              <span className="text-xs text-gray-700 mb-1">Compression Level: <b>{["Low", "Medium", "High"][compressionLevel]}</b></span>
              <input
                type="range"
                min={0}
                max={2}
                step={1}
                value={compressionLevel}
                onChange={e => setCompressionLevel(Number(e.target.value))}
                className="w-2/3 accent-green-600"
              />
              <div className="flex w-2/3 justify-between text-xs text-gray-400 mt-1">
                <span>Low</span><span>Medium</span><span>High</span>
              </div>
            </label>
            {getEstimatedSize() && (
              <span className="text-xs text-green-600 mb-2">Estimated Output Size: {formatBytes(getEstimatedSize()!)}*</span>
            )}
            {compressedSize !== null && (
              <span className="text-xs text-blue-600 mb-2">Compressed Size: {formatBytes(compressedSize)}</span>
            )}
            <div className="flex gap-4 mt-6 w-full">
              <button
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg text-xl font-semibold shadow hover:bg-green-700 transition flex items-center justify-center"
                onClick={handleCompress}
                disabled={loading || (originalSize !== null && originalSize < 20 * 1024)}
              >
                {loading ? (
                  <svg className="animate-spin h-6 w-6 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path></svg>
                ) : null}
                {loading ? "Compressing..." : "Compress"}
              </button>
              <button
                className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg text-xl font-semibold shadow hover:bg-gray-300 transition"
                onClick={handleClear}
                disabled={loading}
                type="button"
              >
                Clear
              </button>
            </div>
          </div>
        )}
        {error && <div className="mt-4 text-red-600 text-sm font-medium">{error}</div>}
        {showWarning && (
          <div className="mt-2 text-yellow-700 bg-yellow-100 border border-yellow-300 rounded px-3 py-2 text-xs font-medium">
            Warning: The compressed image is not significantly smaller than the original.
          </div>
        )}
        {resultUrl && (
          <div className="mt-4 text-green-700 text-sm font-medium flex items-center gap-2">
            Compression successful! <a href={resultUrl} download="compressed.jpg" className="underline" onClick={handleDownload}>Download Compressed Image</a>
            {originalSize && compressedSize && (
              <span className="ml-2 text-gray-600">(
                Reduced by {Math.max(0, (100 - Math.round((compressedSize / originalSize) * 100)))}%
              )</span>
            )}
          </div>
        )}
      </div>
      {showToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-fade-in">
          Download started!
        </div>
      )}
      <style jsx global>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.4s ease;
        }
      `}</style>
    </main>
  );
} 