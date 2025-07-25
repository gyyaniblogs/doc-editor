"use client";

import { useState, useRef } from "react";

export default function RotatePDFPage() {
  const [file, setFile] = useState<File | null>(null);
  const [thumbnail, setThumbnail] = useState<string>("");
  const [angle, setAngle] = useState<number>(0);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files && e.target.files[0] ? e.target.files[0] : null;
    setFile(selected);
    setResultUrl(null);
    setError(null);
    setSuccess(false);
    setAngle(0);
    setThumbnail("");
    if (selected) {
      const formData = new FormData();
      formData.append("file", selected);
      try {
        const response = await fetch("http://127.0.0.1:8000/pdf/thumbnail", {
          method: "POST",
          body: formData,
        });
        if (response.ok) {
          const blob = await response.blob();
          setThumbnail(URL.createObjectURL(blob));
        }
      } catch (err) {
        setThumbnail("");
      }
    }
  };

  const handleClear = () => {
    setFile(null);
    setResultUrl(null);
    setError(null);
    setSuccess(false);
    setAngle(0);
    setThumbnail("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRotateClick = () => {
    setAngle((prev) => (prev + 90) % 360);
  };

  const handleDelete = () => {
    handleClear();
  };

  const handleRotate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);
    setSuccess(false);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("angle", String(angle));
    try {
      const response = await fetch("http://127.0.0.1:8000/pdf/rotate", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Rotate failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      setResultUrl(url);
      setSuccess(true);
    } catch (err) {
      setError("Failed to rotate PDF. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gradient-to-br from-blue-50 via-white to-blue-100 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
      <div className="w-full max-w-lg bg-white/80 dark:bg-gray-900/80 rounded-2xl shadow-xl flex flex-col items-center p-10">
        <h1 className="text-3xl font-extrabold mb-3 text-gray-900 dark:text-white">Rotate PDF</h1>
        <p className="mb-8 text-lg text-gray-600 dark:text-gray-300 text-center">Upload a PDF, preview the first page, and rotate it as needed.</p>
        <form className="flex flex-col gap-4 w-full items-center" onSubmit={handleRotate}>
          <input type="file" accept="application/pdf" onChange={handleFileChange} ref={fileInputRef} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
          {file && (
            <div className="relative w-32 h-40 mb-2 flex flex-col items-center justify-center">
              {thumbnail && (
                <img src={thumbnail} alt={file.name} className="w-32 h-40 object-contain rounded border transition-transform duration-300" style={{ transform: `rotate(${(angle + 90) % 360}deg)` }} />
              )}
              {/* Rotate button */}
              <button
                className="absolute top-1 left-1 z-20 bg-blue-500 bg-opacity-80 text-white rounded-full w-7 h-7 flex items-center justify-center text-xs hover:bg-blue-700 transition-all duration-200 shadow"
                onClick={e => { e.preventDefault(); handleRotateClick(); }}
                type="button"
                aria-label={`Rotate ${(angle + 90) % 360} degrees`}
                title={`Rotate: ${angle}°`}
                style={{ transform: `rotate(${angle}deg)` }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                  <path fillRule="evenodd" d="M10 2a8 8 0 1 0 8 8h-1.5a6.5 6.5 0 1 1-1.9-4.6l-1.1 1.1A.75.75 0 0 0 15 8.75V4.5a.5.5 0 0 0-.5-.5h-4.25a.75.75 0 0 0-.53 1.28l1.1 1.1A8 8 0 0 0 10 2z" clipRule="evenodd" />
                </svg>
              </button>
              {/* Delete button */}
              <button
                className="absolute top-1 right-1 z-20 bg-red-500 bg-opacity-70 text-white rounded-full w-7 h-7 flex items-center justify-center text-xs hover:bg-opacity-100 hover:bg-red-700 transition-all duration-200 shadow"
                onClick={e => { e.preventDefault(); handleDelete(); }}
                type="button"
                aria-label="Remove PDF"
              >
                &times;
              </button>
              <span className="truncate text-xs text-center max-w-[120px] mt-2">{file.name}</span>
            </div>
          )}
          <div className="flex gap-4 w-full">
            <button type="submit" className="flex-1 px-6 py-3 bg-blue-600 dark:bg-blue-800 text-white rounded-lg text-xl font-semibold shadow hover:bg-blue-700 dark:hover:bg-blue-900 transition" disabled={!file || loading}>{loading ? "Rotating..." : "Rotate PDF"}</button>
            <button type="button" className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg text-xl font-semibold shadow hover:bg-gray-300 dark:hover:bg-gray-800 transition" onClick={handleClear} disabled={!file || loading}>Clear</button>
          </div>
        </form>
        {error && <div className="mt-4 text-red-600 text-sm font-medium">{error}</div>}
        {success && resultUrl && (
          <div className="mt-4 text-green-700 text-sm font-medium">
            Rotation successful! <a href={resultUrl} download="rotated.pdf" className="underline">Download Rotated PDF</a>
          </div>
        )}
      </div>
    </main>
  );
} 