"use client";
import { useState, useRef } from "react";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";

export default function ConvertToPDFPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    setFiles(selected);
    setResultUrl(null);
    setError(null);
    // Generate thumbnails
    const newThumbnails: string[] = [];
    for (const file of selected) {
      newThumbnails.push(URL.createObjectURL(file));
    }
    setThumbnails(newThumbnails);
  };

  const handleClear = () => {
    setFiles([]);
    setThumbnails([]);
    setResultUrl(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const reorderedFiles = Array.from(files);
    const [removed] = reorderedFiles.splice(result.source.index, 1);
    reorderedFiles.splice(result.destination.index, 0, removed);
    setFiles(reorderedFiles);
    // Reorder thumbnails to match
    const newThumbs = Array.from(thumbnails);
    const [thumbRemoved] = newThumbs.splice(result.source.index, 1);
    newThumbs.splice(result.destination.index, 0, thumbRemoved);
    setThumbnails(newThumbs);
  };

  const handleConvert = async () => {
    if (files.length === 0) return;
    setLoading(true);
    setError(null);
    setResultUrl(null);
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("files", file);
    });
    try {
      const response = await fetch("http://127.0.0.1:8000/pdf/convert", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Conversion failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      setResultUrl(url);
    } catch (err) {
      setError("Failed to convert images. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gray-50">
      <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-2xl flex flex-col items-center">
        <h1 className="text-3xl font-bold mb-10">Convert Images to PDF</h1>
        <input
          id="image-upload"
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileChange}
          className="mb-4 block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          ref={fileInputRef}
        />
        {files.length > 0 && (
          <div className="mb-4 w-full">
            <DragDropContext onDragEnd={onDragEnd}>
              <Droppable droppableId="images" direction="horizontal">
                {(provided) => (
                  <ul
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className="flex flex-row gap-4 overflow-x-auto bg-gray-100 border rounded-lg px-4 py-2"
                    style={{ minHeight: 140 }}
                  >
                    {files.map((file, index) => (
                      <Draggable key={file.name + file.lastModified} draggableId={file.name + file.lastModified} index={index}>
                        {(provided, snapshot) => (
                          <li
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            style={{
                              minWidth: 90,
                              maxWidth: 120,
                              ...provided.draggableProps.style,
                            }}
                            className={`relative flex flex-col items-center bg-white rounded shadow p-2 border transition-all duration-150 ${snapshot.isDragging ? "ring-2 ring-blue-400 scale-105 z-30" : ""}`}
                          >
                            {/* Delete button */}
                            <button
                              className="absolute top-1 right-1 z-20 bg-red-500 bg-opacity-30 text-white border border-white rounded-full w-5 h-5 flex items-center justify-center text-base hover:bg-opacity-90 hover:bg-red-700 transition-all duration-200 shadow"
                              onClick={() => {
                                setFiles(files.filter((_, i) => i !== index));
                                setThumbnails(thumbnails.filter((_, i) => i !== index));
                              }}
                              type="button"
                              aria-label="Remove Image"
                            >
                              &times;
                            </button>
                            {thumbnails[index] && (
                              <img
                                src={thumbnails[index]}
                                alt={file.name}
                                className="w-16 h-20 object-contain rounded border mb-1"
                              />
                            )}
                            <span className="truncate text-xs text-center max-w-[80px]">{file.name}</span>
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
            className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg text-xl font-semibold shadow hover:bg-blue-700 transition"
            onClick={handleConvert}
            disabled={files.length === 0 || loading}
          >
            {loading ? "Converting..." : "Convert to PDF"}
          </button>
          <button
            className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg text-xl font-semibold shadow hover:bg-gray-300 transition"
            onClick={handleClear}
            disabled={files.length === 0 || loading}
            type="button"
          >
            Clear
          </button>
        </div>
        {error && (
          <div className="mt-4 text-red-600 text-sm font-medium">{error}</div>
        )}
        {resultUrl && (
          <div className="mt-4 text-green-700 text-sm font-medium">
            Conversion successful! <a href={resultUrl} download="converted.pdf" className="underline">Download PDF</a>
          </div>
        )}
      </div>
    </main>
  );
} 