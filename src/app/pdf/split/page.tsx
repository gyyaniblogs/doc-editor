"use client";
import { useRef, useState } from "react";

const getFileId = (file: File) => `${file.name}-${file.lastModified}`;

export default function PDFSplitPage() {
  const [file, setFile] = useState<File | null>(null);
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [rotation, setRotation] = useState<number>(0);
  const [splitPoints, setSplitPoints] = useState<string>("");
  const [pageRange, setPageRange] = useState<string>("");
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [pageCount, setPageCount] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setResultUrl(null);
    setError(null);
    setSuccess(false);
    setRotation(0);
    if (thumbnail) URL.revokeObjectURL(thumbnail);
    if (selected) {
      const formData = new FormData();
      formData.append("file", selected);
      try {
        // Thumbnail
        const thumbRes = await fetch("http://127.0.0.1:8000/pdf/thumbnail", {
          method: "POST",
          body: formData,
        });
        if (thumbRes.ok) {
          const blob = await thumbRes.blob();
          setThumbnail(URL.createObjectURL(blob));
        }
      } catch (err) {}
      try {
        // Page count
        const countRes = await fetch("http://127.0.0.1:8000/pdf/pagecount", {
          method: "POST",
          body: formData,
        });
        if (countRes.ok) {
          const data = await countRes.json();
          setPageCount(data.page_count);
        }
      } catch (err) { setPageCount(null); }
    } else {
      setThumbnail(null);
      setPageCount(null);
    }
  };

  const handleDelete = () => {
    setFile(null);
    setResultUrl(null);
    setError(null);
    setSuccess(false);
    setRotation(0);
    if (thumbnail) URL.revokeObjectURL(thumbnail);
    setThumbnail(null);
  };

  const handleClear = () => {
    setFile(null);
    setResultUrl(null);
    setError(null);
    setSuccess(false);
    setThumbnail(null);
    setPageCount(null);
    setSplitPoints("");
    setPageRange("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleSplit = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setSuccess(false);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("split_points", splitPoints);
    formData.append("page_ranges", pageRange);
    try {
      const response = await fetch("http://127.0.0.1:8000/pdf/split", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Split failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      setResultUrl(url);
      setSuccess(true);
    } catch (err) {
      setError("Failed to split PDF. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-8 w-full max-w-2xl flex flex-col items-center">
        <h1 className="text-3xl font-bold mb-10 text-gray-900 dark:text-white">Document Editor - Split PDF</h1>
        <input
          id="pdf-upload"
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          className="mb-4 block w-full text-sm text-gray-700 dark:text-gray-200 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 dark:file:bg-gray-800 file:text-blue-700 dark:file:text-blue-200 hover:file:bg-blue-100 dark:hover:file:bg-gray-700"
          ref={fileInputRef}
        />
        {file && (
          <div className="mb-4 w-full flex flex-col items-center relative">
            {thumbnail && (
              <img
                src={thumbnail}
                alt="PDF thumbnail"
                className="w-24 h-32 object-contain rounded border mb-1"
              />
            )}
            <span className="truncate text-xs text-center max-w-[120px] mt-1">{file.name}</span>
            {pageCount !== null && (
              <span className="text-xs text-gray-500 mt-1">Pages: {pageCount}</span>
            )}
          </div>
        )}
        <div className="w-full mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Split after pages (comma separated):</label>
          <input
            type="text"
            value={splitPoints}
            onChange={e => setSplitPoints(e.target.value)}
            placeholder="e.g. 2,5,8"
            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>
        <div className="w-full mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Extract page ranges (e.g. 1-3,5-7,9):</label>
          <input
            type="text"
            value={pageRange}
            onChange={e => setPageRange(e.target.value)}
            placeholder="e.g. 1-3,5-7,9"
            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>
        <div className="flex gap-4 w-full">
          <button
            className="flex-1 px-6 py-3 bg-blue-600 dark:bg-blue-800 text-white rounded-lg text-xl font-semibold shadow hover:bg-blue-700 dark:hover:bg-blue-900 transition"
            onClick={handleSplit}
            disabled={!file || loading}
          >
            {loading ? "Splitting..." : "Split"}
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
        {error && <div className="mt-4 text-red-600 text-sm font-medium">{error}</div>}
        {success && resultUrl && (
          <div className="mt-4 text-green-700 text-sm font-medium">Split successful! <a href={resultUrl} download className="underline">Download Split Files</a></div>
        )}
      </div>
    </main>
  );
} 