"use client";

import { useState, useRef } from "react";
import { FaSave, FaEdit, FaTimes } from "react-icons/fa";

export default function PDFMetadataPage() {
  const [file, setFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [originalMetadata, setOriginalMetadata] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files && e.target.files[0] ? e.target.files[0] : null;
    setFile(selected);
    setMetadata(null);
    setOriginalMetadata(null);
    setError(null);
    setSuccess(false);
    setDownloadUrl(null);
    setEditMode(false);
    if (selected) {
      setLoading(true);
      const formData = new FormData();
      formData.append("file", selected);
      try {
        const response = await fetch("http://127.0.0.1:8000/pdf/metadata/view", {
          method: "POST",
          body: formData,
        });
        const data = await response.json();
        setMetadata(data);
        setOriginalMetadata(data);
      } catch (err) {
        setError("Failed to extract metadata.");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleEdit = () => {
    setEditMode(true);
  };

  const handleCancel = () => {
    setMetadata(originalMetadata);
    setEditMode(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMetadata({ ...metadata, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    if (!file || !metadata) return;
    setLoading(true);
    setError(null);
    setSuccess(false);
    setDownloadUrl(null);
    const formData = new FormData();
    formData.append("file", file);
    Object.entries(metadata).forEach(([key, value]) => {
      formData.append(key, value as string);
    });
    try {
      const response = await fetch("http://127.0.0.1:8000/pdf/metadata/edit", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Failed to update metadata");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      setDownloadUrl(url);
      setSuccess(true);
    } catch (err) {
      setError("Failed to update metadata.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gradient-to-br from-blue-50 via-white to-blue-100 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
      <div className="w-full max-w-lg bg-white/80 dark:bg-gray-900/80 rounded-2xl shadow-xl flex flex-col items-center p-10">
        <h1 className="text-3xl font-extrabold mb-3 text-gray-900 dark:text-white">PDF Metadata Viewer/Editor</h1>
        <p className="mb-8 text-lg text-gray-600 dark:text-gray-300 text-center">Upload a PDF to view and edit its metadata.</p>
        <input type="file" accept="application/pdf" onChange={handleFileChange} ref={fileInputRef} className="mb-6 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 transition" />
        {loading && <div className="text-blue-600 font-semibold mb-4">Processing...</div>}
        {error && <div className="text-red-600 font-medium mb-4">{error}</div>}
        {metadata && !editMode && (
          <div className="w-full flex flex-col gap-2 mb-4">
            {Object.entries(metadata).map(([key, value]) => (
              <div key={key} className="flex flex-row items-center justify-between border-b border-gray-200 dark:border-gray-700 py-2">
                <span className="text-gray-700 dark:text-gray-200 font-semibold capitalize">{key}</span>
                <span className="text-gray-900 dark:text-gray-100 text-right break-all">{(value ?? "(empty)") as string}</span>
              </div>
            ))}
            <button type="button" className="mt-4 px-6 py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition flex items-center justify-center gap-2" onClick={handleEdit}><FaEdit /> Edit Metadata</button>
          </div>
        )}
        {metadata && editMode && (
          <form className="w-full flex flex-col gap-4 mb-4" onSubmit={e => { e.preventDefault(); handleSave(); }}>
            {Object.entries(metadata).map(([key, value]) => (
              <div key={key} className="flex flex-col">
                <label className="text-gray-700 dark:text-gray-200 font-semibold mb-1 capitalize">{key}</label>
                <input name={key} value={value !== undefined && value !== null ? String(value) : ""} onChange={handleChange} className="px-3 py-2 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
              </div>
            ))}
            <div className="flex gap-4 mt-2">
              <button type="submit" className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition flex items-center justify-center gap-2"><FaSave /> Save & Download PDF</button>
              <button type="button" className="flex-1 px-6 py-3 bg-gray-300 text-gray-800 rounded-lg font-bold hover:bg-gray-400 transition flex items-center justify-center gap-2" onClick={handleCancel}><FaTimes /> Cancel</button>
            </div>
          </form>
        )}
        {success && downloadUrl && (
          <div className="mt-4 text-green-700 text-sm font-medium">
            Metadata updated! <a href={downloadUrl} download="updated.pdf" className="underline">Download Updated PDF</a>
          </div>
        )}
      </div>
    </main>
  );
} 