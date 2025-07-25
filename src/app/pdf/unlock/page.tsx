"use client";

import { useState, useRef } from "react";

export default function UnlockPDFPage() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files && e.target.files[0] ? e.target.files[0] : null;
    setFile(selected);
    setResultUrl(null);
    setError(null);
    setSuccess(false);
  };

  const handleClear = () => {
    setFile(null);
    setResultUrl(null);
    setError(null);
    setSuccess(false);
    setPassword("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !password) return;
    setLoading(true);
    setError(null);
    setSuccess(false);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("password", password);
    try {
      const response = await fetch("http://127.0.0.1:8000/pdf/unlock", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        const text = await response.text();
        if (text && text.toLowerCase().includes("incorrect password")) {
          setError("Incorrect password. Please try again.");
        } else if (text && text.toLowerCase().includes("not encrypted")) {
          setError("This PDF is not encrypted.");
        } else {
          setError("Failed to unlock PDF. Please try again.");
        }
        return;
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      setResultUrl(url);
      setSuccess(true);
    } catch (err) {
      setError("Failed to unlock PDF. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gradient-to-br from-blue-50 via-white to-blue-100 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
      <div className="w-full max-w-lg bg-white/80 dark:bg-gray-900/80 rounded-2xl shadow-xl flex flex-col items-center p-10">
        <h1 className="text-3xl font-extrabold mb-3 text-gray-900 dark:text-white">Unlock PDF</h1>
        <p className="mb-8 text-lg text-gray-600 dark:text-gray-300 text-center">Upload a password-protected PDF and enter the password to unlock it.</p>
        <form className="flex flex-col gap-4 w-full items-center" onSubmit={handleUnlock}>
          <input type="file" accept="application/pdf" onChange={handleFileChange} ref={fileInputRef} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
          <div className="relative w-full">
            <input type={showPassword ? "text" : "password"} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 pr-12" />
            <button type="button" onClick={() => setShowPassword(v => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-300 px-2 py-1 focus:outline-none">
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <div className="flex gap-4 w-full">
            <button type="submit" className="flex-1 px-6 py-3 bg-blue-600 dark:bg-blue-800 text-white rounded-lg text-xl font-semibold shadow hover:bg-blue-700 dark:hover:bg-blue-900 transition" disabled={!file || !password || loading}>{loading ? "Unlocking..." : "Unlock PDF"}</button>
            <button type="button" className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg text-xl font-semibold shadow hover:bg-gray-300 dark:hover:bg-gray-800 transition" onClick={handleClear} disabled={!file || loading}>Clear</button>
          </div>
        </form>
        {error && <div className="mt-4 text-red-600 text-sm font-medium">{error}</div>}
        {success && resultUrl && (
          <div className="mt-4 text-green-700 text-sm font-medium">
            Unlock successful! <a href={resultUrl} download="unlocked.pdf" className="underline">Download Unlocked PDF</a>
          </div>
        )}
      </div>
    </main>
  );
} 