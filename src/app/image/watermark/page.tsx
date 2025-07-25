"use client";
import { useState } from "react";

export default function ImageWatermarkPage() {
  const [file, setFile] = useState<File | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFile(e.target.files?.[0] || null);
    setResultUrl(null);
  };

  const handleWatermark = async () => {
    if (!file) return;
    setLoading(true);
    // TODO: Implement backend call
    setTimeout(() => {
      setResultUrl("/placeholder-watermark.jpg");
      setLoading(false);
    }, 1500);
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8">
      <h1 className="text-2xl font-bold mb-8">Add Watermark</h1>
      <input
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="mb-4"
      />
      <button
        className="px-6 py-3 bg-green-600 text-white rounded-lg font-semibold shadow hover:bg-green-700 transition mb-4 disabled:opacity-50"
        onClick={handleWatermark}
        disabled={!file || loading}
      >
        {loading ? "Adding..." : "Add Watermark"}
      </button>
      {resultUrl && (
        <a href={resultUrl} download className="text-green-700 underline mt-4">Download Watermarked Image</a>
      )}
    </main>
  );
} 