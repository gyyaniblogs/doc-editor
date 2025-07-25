"use client";

import { useState, useRef, useEffect } from "react";
import { FaFileAlt, FaFileWord, FaCheckCircle } from "react-icons/fa";

export default function PDFOCRPage() {
  const [file, setFile] = useState<File | null>(null);
  const [resultText, setResultText] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [total, setTotal] = useState<number>(1);
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (jobId && loading) {
      pollingRef.current = setInterval(async () => {
        const res = await fetch(`http://127.0.0.1:8000/pdf/ocr/progress/${jobId}`);
        const data = await res.json();
        setProgress(data.progress);
        setTotal(data.total);
        setJobStatus(data.status);
        if (data.status === "done" || data.status === "error") {
          clearInterval(pollingRef.current!);
          if (data.status === "done") {
            fetchResult(jobId);
          } else {
            setLoading(false);
            setError("OCR failed: " + (data.error || "Unknown error"));
          }
        }
      }, 1000);
    }
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
    // eslint-disable-next-line
  }, [jobId, loading]);

  const fetchResult = async (jobId: string) => {
    const res = await fetch(`http://127.0.0.1:8000/pdf/ocr/result/${jobId}`);
    const data = await res.json();
    if (data.text) {
      setResultText(data.text);
      setSuccess(true);
      setLoading(false);
    } else {
      setError(data.error || "Failed to get OCR result.");
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files && e.target.files[0] ? e.target.files[0] : null;
    setFile(selected);
    setResultText("");
    setError(null);
    setSuccess(false);
    setProgress(0);
    setTotal(1);
    setJobId(null);
    setJobStatus("");
  };

  const handleClear = () => {
    setFile(null);
    setResultText("");
    setError(null);
    setSuccess(false);
    setProgress(0);
    setTotal(1);
    setJobId(null);
    setJobStatus("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleOCR = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);
    setSuccess(false);
    setResultText("");
    setProgress(0);
    setTotal(1);
    setJobId(null);
    setJobStatus("");
    const formData = new FormData();
    formData.append("file", file);
    try {
      const response = await fetch("http://127.0.0.1:8000/pdf/ocr/start", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Failed to start OCR job");
      const data = await response.json();
      setJobId(data.job_id);
    } catch (err) {
      setError("Failed to start OCR job. Please try again.");
      setLoading(false);
    }
  };

  const handleDownload = async (type: 'txt' | 'docx') => {
    if (!jobId || !success) return;
    const endpoint = type === 'txt' ? `/pdf/ocr/txt/${jobId}` : `/pdf/ocr/docx/${jobId}`;
    try {
      const response = await fetch(`http://127.0.0.1:8000${endpoint}`);
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = type === 'txt' ? 'ocr.txt' : 'ocr.docx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert("Failed to download file.");
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gradient-to-br from-blue-50 via-white to-blue-100 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
      <div className="w-full max-w-lg bg-white/80 dark:bg-gray-900/80 rounded-2xl shadow-xl flex flex-col items-center p-10">
        <h1 className="text-3xl font-extrabold mb-3 text-gray-900 dark:text-white">PDF to Text (OCR)</h1>
        <p className="mb-8 text-lg text-gray-600 dark:text-gray-300 text-center">Upload a PDF and extract its text using OCR.</p>
        <form className="flex flex-col gap-4 w-full items-center" onSubmit={handleOCR}>
          <input type="file" accept="application/pdf" onChange={handleFileChange} ref={fileInputRef} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 transition" />
          <div className="flex gap-4 w-full">
            <button type="submit" className="flex-1 px-6 py-3 bg-blue-600 dark:bg-blue-800 text-white rounded-lg text-xl font-semibold shadow hover:bg-blue-700 dark:hover:bg-blue-900 transition-all duration-200" disabled={!file || loading}>{loading ? (progress > 0 ? `Extracting... (${progress}/${total})` : "Extracting...") : "Extract Text"}</button>
            <button type="button" className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg text-xl font-semibold shadow hover:bg-gray-300 dark:hover:bg-gray-800 transition-all duration-200" onClick={handleClear} disabled={!file || loading}>Clear</button>
          </div>
        </form>
        {loading && (
          <div className="w-full mt-4">
            <div className="h-3 bg-gray-200 rounded overflow-hidden">
              <div className="h-3 bg-gradient-to-r from-blue-500 via-blue-400 to-blue-600 rounded transition-all duration-500" style={{ width: `${Math.round((progress / total) * 100)}%` }}></div>
            </div>
            <div className="text-center text-sm text-gray-500 mt-1 flex items-center justify-center gap-2">
              {progress === total && total > 1 ? <FaCheckCircle className="text-green-500" /> : null}
              {progress < total ? `Processing page ${progress} of ${total}...` : progress === total ? "Finalizing..." : null}
            </div>
          </div>
        )}
        {error && <div className="mt-4 text-red-600 text-sm font-medium">{error}</div>}
        {success && resultText && (
          <div className="mt-4 w-full animate-fade-in">
            <label className="block mb-2 text-gray-700 dark:text-gray-200 font-semibold">Extracted Text:</label>
            <textarea className="w-full h-60 p-3 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 transition" value={resultText} readOnly />
            <div className="flex gap-4 mt-4">
              <button type="button" onClick={() => handleDownload('txt')} className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition flex items-center justify-center gap-2"><FaFileAlt /> Download as .txt</button>
              <button type="button" onClick={() => handleDownload('docx')} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-2"><FaFileWord /> Download as .docx</button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
} 