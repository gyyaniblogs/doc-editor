"use client";
import { useState, useRef, useCallback } from "react";
import Cropper from "react-easy-crop";

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

export default function ImageCropPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [originalSize, setOriginalSize] = useState<number | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [croppedSize, setCroppedSize] = useState<number | null>(null);
  const [format, setFormat] = useState<'jpeg' | 'png' | 'webp'>('jpeg');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setResultUrl(null);
    setCroppedSize(null);
    setError(null);
    if (selected) {
      setOriginalSize(selected.size);
      setPreview(URL.createObjectURL(selected));
    } else {
      setOriginalSize(null);
      setPreview(null);
    }
  };

  const handleClear = () => {
    setFile(null);
    setOriginalSize(null);
    setPreview(null);
    setResultUrl(null);
    setError(null);
    setCroppedSize(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onCropComplete = useCallback((_: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleCrop = async () => {
    if (!file || !croppedAreaPixels) return;
    setLoading(true);
    setError(null);
    setResultUrl(null);
    setCroppedSize(null);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("x", Math.round(croppedAreaPixels.x).toString());
    formData.append("y", Math.round(croppedAreaPixels.y).toString());
    formData.append("width", Math.round(croppedAreaPixels.width).toString());
    formData.append("height", Math.round(croppedAreaPixels.height).toString());
    formData.append("format", format);
    try {
      const response = await fetch("http://127.0.0.1:8000/image/crop", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Crop failed");
      const blob = await response.blob();
      setCroppedSize(blob.size);
      const url = window.URL.createObjectURL(blob);
      setResultUrl(url);
    } catch (err) {
      setError("Failed to crop image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gradient-to-br from-green-50 via-white to-blue-50">
      <div className="w-full max-w-lg bg-white/80 rounded-2xl shadow-xl flex flex-col items-center p-10">
        <h1 className="text-3xl font-extrabold mb-3 text-gray-900">Crop Image</h1>
        <p className="mb-8 text-lg text-gray-600 text-center">Select and crop a region of your image.</p>
        <input
          id="image-upload"
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="mb-4 block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
          ref={fileInputRef}
        />
        {preview && (
          <div className="relative w-72 h-72 bg-gray-100 rounded mb-4">
            <Cropper
              image={preview}
              crop={crop}
              zoom={zoom}
              aspect={4 / 3}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
              cropShape="rect"
              showGrid={true}
            />
          </div>
        )}
        {file && (
          <div className="mb-4 w-full flex flex-col items-center">
            <span className="text-xs text-gray-500 mb-2">Original Size: {originalSize !== null ? formatBytes(originalSize) : "-"}</span>
            {croppedAreaPixels && (
              <span className="text-xs text-gray-500 mb-2">Crop Area: {croppedAreaPixels.width} × {croppedAreaPixels.height}</span>
            )}
            {croppedSize !== null && (
              <span className="text-xs text-blue-600 mb-2">Cropped Area: {croppedSize} px</span>
            )}
            {/* Format selection */}
            <div className="mb-4 w-full flex items-center gap-3">
              <label className="text-xs text-gray-700">Output Format:</label>
              <select
                value={format}
                onChange={e => setFormat(e.target.value as 'jpeg' | 'png' | 'webp')}
                className="px-2 py-1 border rounded text-sm"
              >
                <option value="jpeg">JPEG</option>
                <option value="png">PNG</option>
                <option value="webp">WEBP</option>
              </select>
            </div>
            <div className="flex gap-4 mt-6 w-full">
              <button
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg text-xl font-semibold shadow hover:bg-green-700 transition"
                onClick={handleCrop}
                disabled={loading || !croppedAreaPixels}
              >
                {loading ? "Cropping..." : "Crop"}
              </button>
              <button
                className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg text-xl font-semibold shadow hover:bg-gray-300 transition"
                onClick={handleClear}
                disabled={loading}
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
            Crop successful! <a href={resultUrl} download={`cropped.${format}`} className="underline">Download Cropped Image</a>
          </div>
        )}
      </div>
    </main>
  );
} 