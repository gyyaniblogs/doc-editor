"use client";
import { useState, useRef } from "react";

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

export default function ImageResizePage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [originalSize, setOriginalSize] = useState<number | null>(null);
  const [originalWidth, setOriginalWidth] = useState<number | null>(null);
  const [originalHeight, setOriginalHeight] = useState<number | null>(null);
  const [newWidth, setNewWidth] = useState<number | null>(null);
  const [newHeight, setNewHeight] = useState<number | null>(null);
  const [aspectLocked, setAspectLocked] = useState(true);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resizedSize, setResizedSize] = useState<number | null>(null);
  const [resizeMode, setResizeMode] = useState<'dimensions' | 'percentage'>('dimensions');
  const [percentage, setPercentage] = useState<number>(100);
  const [format, setFormat] = useState<'jpeg' | 'png' | 'webp'>('jpeg');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showToast, setShowToast] = useState(false);
  const [showWarning, setShowWarning] = useState(false);

  const presetSizes = [
    { label: '800×600', width: 800, height: 600 },
    { label: '1024×768', width: 1024, height: 768 },
    { label: '1920×1080', width: 1920, height: 1080 },
    { label: 'Instagram (1080×1080)', width: 1080, height: 1080 },
    { label: 'Facebook Cover (820×312)', width: 820, height: 312 },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setResultUrl(null);
    setResizedSize(null);
    setError(null);
    if (selected) {
      setOriginalSize(selected.size);
      setPreview(URL.createObjectURL(selected));
      const img = new window.Image();
      img.onload = () => {
        setOriginalWidth(img.width);
        setOriginalHeight(img.height);
        setNewWidth(img.width);
        setNewHeight(img.height);
      };
      img.src = URL.createObjectURL(selected);
    } else {
      setOriginalSize(null);
      setPreview(null);
      setOriginalWidth(null);
      setOriginalHeight(null);
      setNewWidth(null);
      setNewHeight(null);
    }
  };

  const handleClear = () => {
    setFile(null);
    setOriginalSize(null);
    setPreview(null);
    setOriginalWidth(null);
    setOriginalHeight(null);
    setNewWidth(null);
    setNewHeight(null);
    setResultUrl(null);
    setError(null);
    setResizedSize(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleWidthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    if (!originalWidth || !originalHeight) return;
    setNewWidth(value);
    if (aspectLocked && value > 0) {
      setNewHeight(Math.round((value / originalWidth) * originalHeight));
    }
  };

  const handleHeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    if (!originalWidth || !originalHeight) return;
    setNewHeight(value);
    if (aspectLocked && value > 0) {
      setNewWidth(Math.round((value / originalHeight) * originalWidth));
    }
  };

  // Estimate output size (very rough, proportional to pixel count)
  const getEstimatedSize = () => {
    if (!originalSize || !originalWidth || !originalHeight || !newWidth || !newHeight) return null;
    const origPixels = originalWidth * originalHeight;
    const newPixels = newWidth * newHeight;
    return Math.round(originalSize * (newPixels / origPixels));
  };

  const handleResize = async () => {
    if (!file || !newWidth || !newHeight) return;
    setLoading(true);
    setError(null);
    setResultUrl(null);
    setResizedSize(null);
    setShowWarning(false);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("width", String(newWidth));
    formData.append("height", String(newHeight));
    formData.append("format", format);
    try {
      const response = await fetch("http://127.0.0.1:8000/image/resize", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Resize failed");
      const blob = await response.blob();
      setResizedSize(blob.size);
      const url = window.URL.createObjectURL(blob);
      setResultUrl(url);
      if (originalSize && blob.size / originalSize > 0.9) {
        setShowWarning(true);
      }
    } catch (err) {
      setError("Failed to resize image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2500);
  };

  // Update newWidth/newHeight when percentage changes
  const handlePercentageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    setPercentage(value);
    if (originalWidth && originalHeight) {
      setNewWidth(Math.round(originalWidth * value / 100));
      setNewHeight(Math.round(originalHeight * value / 100));
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gradient-to-br from-green-50 via-white to-blue-50">
      <div className="w-full max-w-lg bg-white/80 rounded-2xl shadow-xl flex flex-col items-center p-10">
        <h1 className="text-3xl font-extrabold mb-3 text-gray-900">Resize Image</h1>
        <p className="mb-8 text-lg text-gray-600 text-center">Change the dimensions of your image while keeping its quality.</p>
        <input
          id="image-upload"
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="mb-4 block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
          ref={fileInputRef}
        />
        {/* Format selection */}
        <div className="mb-4 w-full flex items-center gap-3">
          <label className="text-xs text-gray-700">Output Format:</label>
          <select
            value={format}
            onChange={e => setFormat(e.target.value as 'jpeg' | 'png' | 'webp')}
            className="px-2 py-1 border rounded text-sm"
          >
            <option value="jpeg">JPEG</option>
            <option value="png">PNG</option>
            <option value="webp">WEBP</option>
          </select>
        </div>
        {/* Resize mode toggle */}
        <div className="mb-4 w-full flex items-center gap-4">
          <label className="flex items-center gap-1 text-xs cursor-pointer">
            <input
              type="radio"
              name="resizeMode"
              value="dimensions"
              checked={resizeMode === 'dimensions'}
              onChange={() => setResizeMode('dimensions')}
              className="accent-green-600"
            />
            By Dimensions
          </label>
          <label className="flex items-center gap-1 text-xs cursor-pointer">
            <input
              type="radio"
              name="resizeMode"
              value="percentage"
              checked={resizeMode === 'percentage'}
              onChange={() => setResizeMode('percentage')}
              className="accent-green-600"
            />
            By Percentage
          </label>
        </div>
        {preview && (
          <div className="flex flex-col items-center mb-4">
            <img src={preview} alt="Preview" className="w-40 h-40 object-contain rounded border shadow mb-2" />
            {file && (
              <span className="text-xs text-gray-500">{file.name} ({file.type})</span>
            )}
          </div>
        )}
        {file && originalWidth && originalHeight && (
          <div className="mb-4 w-full flex flex-col items-center">
            <span className="text-xs text-gray-500 mb-2">Original Size: {originalSize !== null ? formatBytes(originalSize) : "-"}</span>
            <span className="text-xs text-gray-500 mb-2">Original Dimensions: {originalWidth} × {originalHeight}</span>
            {/* Preset sizes */}
            {resizeMode === 'dimensions' && (
              <div className="flex flex-wrap gap-2 mb-2">
                {presetSizes.map((preset) => (
                  <button
                    key={preset.label}
                    className="px-3 py-1 bg-blue-100 text-blue-700 rounded shadow text-xs hover:bg-blue-200 transition"
                    onClick={() => {
                      setNewWidth(preset.width);
                      setNewHeight(preset.height);
                    }}
                    type="button"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}
            {/* Resize by dimensions or percentage */}
            {resizeMode === 'dimensions' ? (
              <div className="flex items-center gap-2 mb-2">
                <label className="text-xs text-gray-700">Width:</label>
                <input
                  type="number"
                  min={1}
                  value={newWidth ?? ''}
                  onChange={handleWidthChange}
                  className="w-20 px-2 py-1 border rounded text-sm"
                />
                <span className="text-gray-400">×</span>
                <label className="text-xs text-gray-700">Height:</label>
                <input
                  type="number"
                  min={1}
                  value={newHeight ?? ''}
                  onChange={handleHeightChange}
                  className="w-20 px-2 py-1 border rounded text-sm"
                />
                <label className="flex items-center gap-1 ml-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aspectLocked}
                    onChange={() => setAspectLocked((v) => !v)}
                    className="accent-green-600"
                  />
                  Lock aspect ratio
                </label>
              </div>
            ) : (
              <div className="flex items-center gap-2 mb-2">
                <label className="text-xs text-gray-700">Scale:</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={percentage}
                  onChange={handlePercentageChange}
                  className="w-20 px-2 py-1 border rounded text-sm"
                />
                <span className="text-xs text-gray-500">%</span>
              </div>
            )}
            {getEstimatedSize() && (
              <span className="text-xs text-green-600 mb-2">Estimated Output Size: {formatBytes(getEstimatedSize()!)}*</span>
            )}
            {resizedSize !== null && (
              <span className="text-xs text-blue-600 mb-2">Resized Size: {formatBytes(resizedSize)}</span>
            )}
            <div className="flex gap-4 mt-6 w-full">
              <button
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg text-xl font-semibold shadow hover:bg-green-700 transition flex items-center justify-center"
                onClick={handleResize}
                disabled={loading || !newWidth || !newHeight || (originalWidth === newWidth && originalHeight === newHeight) || (originalSize !== null && originalSize < 20 * 1024)}
              >
                {loading ? (
                  <svg className="animate-spin h-6 w-6 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path></svg>
                ) : null}
                {loading ? "Resizing..." : "Resize"}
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
            Warning: The resized image is not significantly smaller than the original.
          </div>
        )}
        {resultUrl && (
          <div className="mt-4 text-green-700 text-sm font-medium flex items-center gap-2">
            Resize successful! <a href={resultUrl} download={`resized.${format}`} className="underline" onClick={handleDownload}>Download Resized Image</a>
            {originalSize && resizedSize && (
              <span className="ml-2 text-gray-600">(
                Reduced by {Math.max(0, (100 - Math.round((resizedSize / originalSize) * 100)))}%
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