"use client";
import { useRouter } from "next/navigation";

const imageTools = [
  { name: "Compress Image", path: "/image/compress" },
  { name: "Resize Image", path: "/image/resize" },
  { name: "Crop Image", path: "/image/crop" },
  { name: "Convert Image", path: "/image/convert" },
  { name: "Add Watermark", path: "/image/watermark" },
  { name: "Remove Background", path: "/image/background-remove" },
];

export default function ImageToolsPage() {
  const router = useRouter();
  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8">
      <div className="w-full max-w-xs bg-white/80 dark:bg-gray-900/80 rounded-2xl shadow-xl flex flex-col items-center p-8">
        <h1 className="text-2xl font-bold mb-8">Image Tools</h1>
        <div className="flex flex-col gap-4 w-full">
          {imageTools.map((tool) => (
            <button
              key={tool.path}
              className="px-6 py-4 bg-green-600 text-white rounded-lg text-lg font-semibold shadow hover:bg-green-700 transition"
              onClick={() => router.push(tool.path)}
            >
              {tool.name}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
} 