"use client";
import { useState, useRef } from "react";

export default function PDFExtractPage() {
  const [file, setFile] = useState<File | null>(null);
  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Placeholder: handle file upload and fetch thumbnails/page count
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setResultUrl(null);
    setError(null);
    setThumbnails([]);
    setPageCount(null);
    setSelectedPages(new Set());
    if (selected) {
      try {
        // Fetch page count
        const formData = new FormData();
        formData.append("file", selected);
        const countRes = await fetch("http://127.0.0.1:8000/pdf/pagecount", {
          method: "POST",
          body: formData,
        });
        if (countRes.ok) {
          const data = await countRes.json();
          setPageCount(data.page_count);
        }
        // Fetch thumbnails
        const thumbRes = await fetch("http://127.0.0.1:8000/pdf/thumbnails", {
          method: "POST",
          body: formData,
        });
        if (thumbRes.ok) {
          const data = await thumbRes.json();
          setThumbnails(data.thumbnails);
        }
      } catch (err) {
        setError("Failed to load PDF info. Please try again.");
      }
    }
  };

  const handleSelectPage = (idx: number) => {
    setSelectedPages((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  const handleExtract = async () => {
    if (!file || selectedPages.size === 0) return;
    setLoading(true);
    setError(null);
    setResultUrl(null);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("pages", Array.from(selectedPages).map(i => i + 1).join(","));
    try {
      const response = await fetch("http://127.0.0.1:8000/pdf/extract", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Extraction failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      setResultUrl(url);
    } catch (err) {
      setError("Failed to extract pages. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setThumbnails([]);
    setPageCount(null);
    setSelectedPages(new Set());
    setLoading(false);
    setError(null);
    setResultUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-8 w-full max-w-2xl flex flex-col items-center">
        <h1 className="text-3xl font-bold mb-10 text-gray-900 dark:text-white">Document Editor - Extract Pages</h1>
        <input
          id="pdf-upload"
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          className="mb-4 block w-full text-sm text-gray-700 dark:text-gray-200 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 dark:file:bg-gray-800 file:text-blue-700 dark:file:text-blue-200 hover:file:bg-blue-100 dark:hover:file:bg-gray-700"
          ref={fileInputRef}
        />
        {file && pageCount !== null && (
          <div className="mb-4 w-full flex flex-col items-center">
            <span className="text-xs text-gray-500 mb-2">Pages: {pageCount}</span>
            <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 bg-gray-100 border rounded-lg p-4" style={{ minHeight: 300 }}>
              {thumbnails.map((thumb, idx) => (
                <li
                  key={idx}
                  className={`relative flex flex-col items-center bg-white rounded shadow p-2 border transition-all duration-150 cursor-pointer ${selectedPages.has(idx) ? "ring-2 ring-blue-400 scale-105 z-30" : ""}`}
                  onClick={() => handleSelectPage(idx)}
                >
                  <input
                    type="checkbox"
                    checked={selectedPages.has(idx)}
                    readOnly
                    className="absolute top-1 left-1 z-20 w-4 h-4 accent-blue-600"
                  />
                  <img
                    src={thumb}
                    alt={`Page ${idx + 1}`}
                    className="w-16 h-20 object-contain rounded border mb-1"
                  />
                  <span className="truncate text-xs text-center max-w-[80px]">Page {idx + 1}</span>
                </li>
              ))}
            </ul>
            <div className="flex gap-4 w-full">
              <button
                className="flex-1 px-6 py-3 bg-blue-600 dark:bg-blue-800 text-white rounded-lg text-xl font-semibold shadow hover:bg-blue-700 dark:hover:bg-blue-900 transition"
                onClick={handleExtract}
                disabled={!file || selectedPages.size === 0 || loading}
              >
                {loading ? "Extracting..." : "Extract"}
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
        {resultUrl && (
          <div className="mt-4 text-green-700 text-sm font-medium">
            Extraction successful! <a href={resultUrl} download="extracted.pdf" className="underline">Download Extracted PDF</a>
          </div>
        )}
      </div>
    </main>
  );
} 