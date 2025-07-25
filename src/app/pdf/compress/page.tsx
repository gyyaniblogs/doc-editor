"use client";
import { useState, useRef } from "react";

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

export default function PDFCompressPage() {
  const [file, setFile] = useState<File | null>(null);
  const [originalSize, setOriginalSize] = useState<number | null>(null);
  const [compressedSize, setCompressedSize] = useState<number | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [compressionLevel, setCompressionLevel] = useState<number>(1); // 0: Low, 1: Medium, 2: High
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [showToast, setShowToast] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [showLevelInfo, setShowLevelInfo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setResultUrl(null);
    setCompressedSize(null);
    setError(null);
    setThumbnail(null);
    if (selected) {
      setOriginalSize(selected.size);
      // Fetch thumbnail from backend
      const formData = new FormData();
      formData.append("file", selected);
      try {
        const res = await fetch("http://127.0.0.1:8000/pdf/thumbnail", {
          method: "POST",
          body: formData,
        });
        if (res.ok) {
          const blob = await res.blob();
          setThumbnail(URL.createObjectURL(blob));
        }
      } catch {}
    } else {
      setOriginalSize(null);
    }
  };

  const handleClear = () => {
    setFile(null);
    setOriginalSize(null);
    setCompressedSize(null);
    setResultUrl(null);
    setError(null);
    setThumbnail(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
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
      const response = await fetch("http://127.0.0.1:8000/pdf/compress", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Compression failed");
      const blob = await response.blob();
      setCompressedSize(blob.size);
      const url = window.URL.createObjectURL(blob);
      setResultUrl(url);
      // Show warning if not at least 10% smaller
      if (originalSize && blob.size / originalSize > 0.9) {
        setShowWarning(true);
      }
    } catch (err) {
      setError("Failed to compress PDF. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2500);
  };

  // Estimate output size based on level and mode (very rough heuristic)
  const getEstimatedSize = () => {
    if (!originalSize) return null;
    let factor = [0.7, 0.55, 0.4][compressionLevel];
    return Math.round(originalSize * factor);
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-8 w-full max-w-2xl flex flex-col items-center">
        <h1 className="text-3xl font-bold mb-10 text-gray-900 dark:text-white">Document Editor - Compress PDF</h1>
        <input
          id="pdf-upload"
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          className="mb-4 block w-full text-sm text-gray-700 dark:text-gray-200 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 dark:file:bg-gray-800 file:text-blue-700 dark:file:text-blue-200 hover:file:bg-blue-100 dark:hover:file:bg-gray-700"
          ref={fileInputRef}
        />
        {file && (
          <div className="mb-4 w-full flex flex-col items-center">
            {thumbnail && (
              <img
                src={thumbnail}
                alt="PDF thumbnail"
                className="w-20 h-28 object-contain rounded border mb-2 shadow"
              />
            )}
            <span className="text-xs text-gray-500 mb-2">Original Size: {originalSize !== null ? formatBytes(originalSize) : "-"}</span>
            {/* Compression level slider with info icon */}
            <label className="w-full flex flex-col items-center mb-2 relative">
              <span className="text-xs text-gray-700 mb-1 flex items-center gap-1">
                Compression Level: <b>{["Low", "Medium", "High"][compressionLevel]}</b>
                <button
                  type="button"
                  className="ml-1 text-blue-500 hover:text-blue-700 focus:outline-none"
                  onClick={() => setShowLevelInfo((v) => !v)}
                  aria-label="Compression level info"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/><path strokeLinecap="round" strokeLinejoin="round" d="M12 16v-4m0-4h.01" /></svg>
                </button>
              </span>
              {showLevelInfo && (
                <div className="absolute top-8 left-1/2 -translate-x-1/2 bg-white border border-gray-300 rounded shadow-lg p-3 text-xs text-gray-700 z-20 w-64">
                  <b>Low:</b> Least compression, best quality.<br/>
                  <b>Medium:</b> Balanced compression and quality.<br/>
                  <b>High:</b> Maximum compression, smallest file, lower quality.
                </div>
              )}
              <input
                type="range"
                min={0}
                max={2}
                step={1}
                value={compressionLevel}
                onChange={e => setCompressionLevel(Number(e.target.value))}
                className="w-2/3 accent-blue-600"
              />
              <div className="flex w-2/3 justify-between text-xs text-gray-400 mt-1">
                <span>Low</span><span>Medium</span><span>High</span>
              </div>
            </label>
            {/* Estimated output size */}
            {getEstimatedSize() && (
              <span className="text-xs text-blue-600 mb-2">Estimated Output Size: {formatBytes(getEstimatedSize()!)}*</span>
            )}
            {compressedSize !== null && (
              <span className="text-xs text-green-600 mb-2">Compressed Size: {formatBytes(compressedSize)}</span>
            )}
            <div className="flex gap-4 w-full">
              <button
                className="flex-1 px-6 py-3 bg-blue-600 dark:bg-blue-800 text-white rounded-lg text-xl font-semibold shadow hover:bg-blue-700 dark:hover:bg-blue-900 transition"
                onClick={handleCompress}
                disabled={!file || loading}
              >
                {loading ? (
                  <svg className="animate-spin h-6 w-6 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path></svg>
                ) : null}
                {loading ? "Compressing..." : "Compress"}
              </button>
              <button
                className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg text-xl font-semibold shadow hover:bg-gray-300 dark:hover:bg-gray-800 transition"
                onClick={handleClear}
                disabled={!file || loading}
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
            Warning: The compressed file is not significantly smaller than the original.
          </div>
        )}
        {resultUrl && (
          <div className="mt-4 text-green-700 text-sm font-medium flex items-center gap-2">
            Compression successful! <a href={resultUrl} download="compressed.pdf" className="underline" onClick={handleDownload}>Download Compressed PDF</a>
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
    </main>
  );
}

// Add fade-in animation
<style jsx global>{`
  @keyframes fade-in {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .animate-fade-in {
    animation: fade-in 0.4s ease;
  }
`}</style> 