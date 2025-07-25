"use client";
import { useState, useRef } from "react";

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

export default function ImageConvertPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [originalSize, setOriginalSize] = useState<number | null>(null);
  const [format, setFormat] = useState<'jpeg' | 'png' | 'webp'>('jpeg');
  const [quality, setQuality] = useState<number>(85);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [convertedSize, setConvertedSize] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setResultUrl(null);
    setConvertedSize(null);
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
    setPreview(null);
    setResultUrl(null);
    setError(null);
    setConvertedSize(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleConvert = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResultUrl(null);
    setConvertedSize(null);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("format", format);
    formData.append("quality", String(quality));
    try {
      const response = await fetch("http://127.0.0.1:8000/image/convert", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Conversion failed");
      const blob = await response.blob();
      setConvertedSize(blob.size);
      const url = window.URL.createObjectURL(blob);
      setResultUrl(url);
    } catch (err) {
      setError("Failed to convert image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gradient-to-br from-green-50 via-white to-blue-50">
      <div className="w-full max-w-lg bg-white/80 rounded-2xl shadow-xl flex flex-col items-center p-10">
        <h1 className="text-3xl font-extrabold mb-3 text-gray-900">Convert Image</h1>
        <p className="mb-8 text-lg text-gray-600 text-center">Convert your image to JPEG, PNG, or WEBP format.</p>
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
            <div className="mb-2 w-full flex items-center gap-3">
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
            {(format === 'jpeg' || format === 'webp') && (
              <div className="mb-2 w-full flex items-center gap-3">
                <label className="text-xs text-gray-700">Quality:</label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={1}
                  value={quality}
                  onChange={e => setQuality(Number(e.target.value))}
                  className="w-2/3 accent-green-600"
                />
                <span className="text-xs text-gray-500">{quality}</span>
              </div>
            )}
            {convertedSize !== null && (
              <span className="text-xs text-blue-600 mb-2">Converted Size: {formatBytes(convertedSize)}</span>
            )}
            <div className="flex gap-4 mt-6 w-full">
              <button
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg text-xl font-semibold shadow hover:bg-green-700 transition"
                onClick={handleConvert}
                disabled={loading}
              >
                {loading ? "Converting..." : "Convert"}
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
        {resultUrl && (
          <div className="mt-4 text-green-700 text-sm font-medium">
            Conversion successful! <a href={resultUrl} download={`converted.${format}`} className="underline">Download Converted Image</a>
          </div>
        )}
      </div>
    </main>
  );
} 