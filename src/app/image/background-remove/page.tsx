"use client";

import { useState, useRef } from "react";

export default function RemoveBackgroundPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files && e.target.files[0] ? e.target.files[0] : null;
    setFile(selected);
    setResultUrl(null);
    setError(null);
    if (selected) {
      setPreview(URL.createObjectURL(selected));
    } else {
      setPreview(null);
    }
  };

  const handleClear = () => {
    setFile(null);
    setPreview(null);
    setResultUrl(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemoveBg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);
    setResultUrl(null);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const response = await fetch("http://127.0.0.1:8000/image/background-remove", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Background removal failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      setResultUrl(url);
    } catch (err) {
      setError("Failed to remove background. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gradient-to-br from-green-50 via-white to-green-100 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
      <div className="w-full max-w-lg bg-white/80 dark:bg-gray-900/80 rounded-2xl shadow-xl flex flex-col items-center p-10">
        <h1 className="text-3xl font-extrabold mb-3 text-green-700 dark:text-green-300">Remove Image Background</h1>
        <p className="mb-8 text-lg text-gray-600 dark:text-gray-300 text-center">Upload an image to remove its background. Download the result as a PNG with transparency.</p>
        <form className="flex flex-col gap-4 w-full items-center" onSubmit={handleRemoveBg}>
          <input type="file" accept="image/*" onChange={handleFileChange} ref={fileInputRef} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100 transition" />
          {preview && (
            <img src={preview} alt="Preview" className="w-48 h-48 object-contain rounded border mb-2 bg-white" />
          )}
          <div className="flex gap-4 w-full">
            <button type="submit" className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg text-xl font-semibold shadow hover:bg-green-700 transition" disabled={!file || loading}>{loading ? "Processing..." : "Remove Background"}</button>
            <button type="button" className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg text-xl font-semibold shadow hover:bg-gray-300 transition" onClick={handleClear} disabled={!file || loading}>Clear</button>
          </div>
        </form>
        {loading && (
          <div className="w-full mt-4">
            <div className="h-2 bg-gray-200 rounded">
              <div className="h-2 bg-green-600 rounded animate-pulse w-1/2"></div>
            </div>
            <div className="text-center text-sm text-gray-500 mt-1">Processing image, please wait...</div>
          </div>
        )}
        {error && <div className="mt-4 text-red-600 text-sm font-medium">{error}</div>}
        {resultUrl && (
          <div className="mt-6 w-full flex flex-col items-center">
            <img src={resultUrl} alt="Result" className="w-48 h-48 object-contain rounded border bg-white" />
            <a href={resultUrl} download="no-bg.png" className="mt-4 px-6 py-3 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 transition">Download PNG</a>
          </div>
        )}
      </div>
    </main>
  );
} 