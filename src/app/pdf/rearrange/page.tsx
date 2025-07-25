"use client";
import { useRef, useState } from "react";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
// Remove import { FixedSizeList as List } from 'react-window';

export default function PDFRearrangePage() {
  const [file, setFile] = useState<File | null>(null);
  const [thumbnails, setThumbnails] = useState<string[]>([]); // URLs for each page
  const [pageOrder, setPageOrder] = useState<number[]>([]); // Current order of page indices
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setResultUrl(null);
    setError(null);
    setSuccess(false);
    setThumbnails([]);
    setPageOrder([]);
    setPageCount(null);
    setPreviewIdx(null);
    if (selected) {
      // Get page count
      const formData = new FormData();
      formData.append("file", selected);
      try {
        const countRes = await fetch("http://127.0.0.1:8000/pdf/pagecount", {
          method: "POST",
          body: formData,
        });
        if (countRes.ok) {
          const data = await countRes.json();
          setPageCount(data.page_count);
        }
      } catch (err) {}
      try {
        // Fetch all thumbnails in one request
        const thumbRes = await fetch("http://127.0.0.1:8000/pdf/thumbnails", {
          method: "POST",
          body: formData,
        });
        if (thumbRes.ok) {
          const data = await thumbRes.json();
          setThumbnails(data.thumbnails);
          setPageOrder(Array.from({ length: data.thumbnails.length }, (_, i) => i));
        }
      } catch (err) {}
    }
  };

  const handleDeletePage = (idx: number) => {
    setPageOrder(pageOrder.filter((_, i) => i !== idx));
    setThumbnails(thumbnails.filter((_, i) => i !== idx));
  };

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const newOrder = Array.from(pageOrder);
    const [removed] = newOrder.splice(result.source.index, 1);
    newOrder.splice(result.destination.index, 0, removed);
    setPageOrder(newOrder);
    // Reorder thumbnails to match
    const newThumbs = Array.from(thumbnails);
    const [thumbRemoved] = newThumbs.splice(result.source.index, 1);
    newThumbs.splice(result.destination.index, 0, thumbRemoved);
    setThumbnails(newThumbs);
  };

  const handleRearrange = async () => {
    if (!file || pageOrder.length === 0) return;
    setLoading(true);
    setError(null);
    setSuccess(false);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("order", pageOrder.join(","));
    try {
      const response = await fetch("http://127.0.0.1:8000/pdf/rearrange", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Rearrange failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      setResultUrl(url);
      setSuccess(true);
    } catch (err) {
      setError("Failed to rearrange PDF. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setResultUrl(null);
    setError(null);
    setSuccess(false);
    setThumbnails([]);
    setPageOrder([]);
    setPageCount(null);
    setPreviewIdx(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gray-50 dark:bg-gray-900">
      {/* Modal for page preview */}
      {previewIdx !== null && thumbnails[previewIdx] && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60" onClick={() => setPreviewIdx(null)}>
          <div className="relative bg-white rounded-lg shadow-lg p-4" onClick={e => e.stopPropagation()}>
            <button
              className="absolute top-2 right-2 bg-gray-200 rounded-full w-7 h-7 flex items-center justify-center text-lg hover:bg-gray-300"
              onClick={() => setPreviewIdx(null)}
              aria-label="Close preview"
            >
              &times;
            </button>
            <img
              src={thumbnails[previewIdx]}
              alt={`Page ${previewIdx + 1}`}
              className="w-[350px] h-[480px] object-contain rounded border"
            />
            <div className="text-center text-xs text-gray-600 mt-2">Page {previewIdx + 1}</div>
          </div>
        </div>
      )}
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-8 w-full max-w-2xl flex flex-col items-center">
        <h1 className="text-3xl font-bold mb-10 text-gray-900 dark:text-white">Document Editor - Rearrange Pages</h1>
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
            <DragDropContext onDragEnd={onDragEnd}>
              <Droppable droppableId="pdf-pages" direction="horizontal">
                {(provided) => (
                  <ul
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 bg-gray-100 border rounded-lg p-4"
                    style={{ minHeight: 300 }}
                  >
                    {pageOrder.map((pageIdx, index) => (
                      <Draggable key={pageIdx} draggableId={String(pageIdx)} index={index}>
                        {(provided, snapshot) => (
                          <li
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            style={{
                              ...provided.draggableProps.style,
                            }}
                            className={`relative flex flex-col items-center bg-white rounded shadow p-2 border transition-all duration-150 ${snapshot.isDragging ? "ring-2 ring-blue-400 scale-105 z-30" : ""}`}
                          >
                            {/* Delete button */}
                            <button
                              className="absolute top-1 right-1 z-20 bg-red-500 bg-opacity-30 text-white border border-white rounded-full w-5 h-5 flex items-center justify-center text-base hover:bg-opacity-90 hover:bg-red-700 transition-all duration-200 shadow"
                              onClick={() => handleDeletePage(index)}
                              type="button"
                              aria-label="Remove Page"
                            >
                              &times;
                            </button>
                            {thumbnails[pageIdx] && (
                              <img
                                src={thumbnails[pageIdx]}
                                alt={`Page ${pageIdx + 1}`}
                                className="w-16 h-20 object-contain rounded border mb-1 cursor-pointer"
                                onClick={() => setPreviewIdx(pageIdx)}
                              />
                            )}
                            <span className="truncate text-xs text-center max-w-[80px]">Page {pageIdx + 1}</span>
                            <svg className="h-4 w-4 text-gray-400 cursor-move mt-1" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" /></svg>
                          </li>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </ul>
                )}
              </Droppable>
            </DragDropContext>
          </div>
        )}
        <div className="flex gap-4 w-full">
          <button
            className="flex-1 px-6 py-3 bg-blue-600 dark:bg-blue-800 text-white rounded-lg text-xl font-semibold shadow hover:bg-blue-700 dark:hover:bg-blue-900 transition"
            onClick={handleRearrange}
            disabled={!file || pageOrder.length === 0 || loading}
          >
            {loading ? "Rearranging..." : "Rearrange"}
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
          <div className="mt-4 text-green-700 text-sm font-medium">Rearrange successful! <a href={resultUrl} download className="underline">Download Rearranged PDF</a></div>
        )}
      </div>
    </main>
  );
} 