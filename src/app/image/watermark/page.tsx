"use client";
import { useState } from "react";

export default function ImageWatermarkPage() {
  const [file, setFile] = useState<File | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [watermarkText, setWatermarkText] = useState<string>("Sample Watermark");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFile(e.target.files?.[0] || null);
    setResultUrl(null);
  };

  const handleWatermark = async () => {
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("text", watermarkText);
    try {
      const response = await fetch("http://127.0.0.1:8000/image/watermark", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Failed to add watermark");
      const blob = await response.blob();
      setResultUrl(URL.createObjectURL(blob));
    } catch (err) {
      alert("Failed to add watermark. Please try again.");
    } finally {
      setLoading(false);
    }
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
      <input
        type="text"
        value={watermarkText}
        onChange={e => setWatermarkText(e.target.value)}
        placeholder="Watermark text"
        className="mb-4 px-3 py-2 border rounded"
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
      {resultUrl && (
        <img src={resultUrl} alt="Watermarked" className="mt-4 max-w-xs rounded shadow" />
      )}
    </main>
  );
} 