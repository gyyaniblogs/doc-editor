"use client";
import { useState, useRef } from "react";

export default function PDFWatermarkPage() {
  const [file, setFile] = useState<File | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [watermarkText, setWatermarkText] = useState<string>("Sample Watermark");
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFile(e.target.files?.[0] || null);
    setResultUrl(null);
    setError(null);
  };

  const handleWatermark = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("text", watermarkText);
    try {
      const response = await fetch("http://127.0.0.1:8000/pdf/watermark", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Failed to add watermark");
      const blob = await response.blob();
      setResultUrl(URL.createObjectURL(blob));
    } catch (err) {
      setError("Failed to add watermark. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setResultUrl(null);
    setError(null);
    setWatermarkText("Sample Watermark");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-8 w-full max-w-2xl flex flex-col items-center">
        <h1 className="text-3xl font-bold mb-10 text-gray-900 dark:text-white">Add Watermark to PDF</h1>
        <input
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileChange}
          className="mb-4"
          ref={fileInputRef}
        />
        <input
          type="text"
          value={watermarkText}
          onChange={e => setWatermarkText(e.target.value)}
          placeholder="Watermark text"
          className="mb-4 px-3 py-2 border rounded w-full"
        />
        <div className="flex gap-4 w-full">
          <button
            className="flex-1 px-6 py-3 bg-blue-600 dark:bg-blue-800 text-white rounded-lg text-xl font-semibold shadow hover:bg-blue-700 dark:hover:bg-blue-900 transition"
            onClick={handleWatermark}
            disabled={!file || loading}
          >
            {loading ? "Adding..." : "Add Watermark"}
          </button>
          <button
            className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg text-xl font-semibold shadow hover:bg-gray-300 dark:hover:bg-gray-800 transition"
            onClick={handleClear}
            disabled={loading}
            type="button"
          >
            Clear
          </button>
        </div>
        {error && <div className="mt-4 text-red-600 text-sm font-medium">{error}</div>}
        {resultUrl && (
          <div className="mt-4 text-green-700 text-sm font-medium flex flex-col items-center gap-2">
            Watermark added! <a href={resultUrl} download="watermarked.pdf" className="underline">Download Watermarked PDF</a>
          </div>
        )}
      </div>
    </main>
  );
} 