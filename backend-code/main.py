from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from typing import List
import io
from PyPDF2 import PdfMerger, PdfReader, PdfWriter
import fitz  # PyMuPDF
import zipfile
import base64
import pytesseract
pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
from PIL import Image, ImageDraw, ImageFont
from docx import Document
import threading
import uuid
from fastapi import BackgroundTasks
from rembg import remove

app = FastAPI()

# Allow CORS for local frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Change to your frontend URL in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ocr_jobs = {}  # job_id: {progress, total, result, status}

def ocr_pdf_job(job_id, pdf_bytes):
    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        total = len(doc)
        ocr_jobs[job_id]["total"] = total
        extracted_text = []
        for i in range(total):
            ocr_jobs[job_id]["progress"] = i + 1
            page = doc.load_page(i)
            pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))
            img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
            try:
                text = pytesseract.image_to_string(img)
            except Exception as e:
                print(f"[ERROR] OCR failed on page {i+1}: {e}")
                text = "[ERROR] OCR failed"
            extracted_text.append(text)
        doc.close()
        ocr_jobs[job_id]["result"] = "\n".join(extracted_text)
        ocr_jobs[job_id]["status"] = "done"
    except Exception as e:
        ocr_jobs[job_id]["status"] = "error"
        ocr_jobs[job_id]["error"] = str(e)

@app.get("/")
def read_root():
    return {"message": "Backend is running!"}

@app.post("/pdf/merge")
async def merge_pdfs(
    files: List[UploadFile] = File(...),
    rotations: List[int] = Form(...)
):
    merger = PdfMerger()
    for file, rotation in zip(files, rotations):
        file_content = await file.read()
        # Rotate the PDF pages using PyMuPDF
        doc = fitz.open(stream=file_content, filetype="pdf")
        for page in doc:
            page.set_rotation(int(rotation))  # type: ignore
        output = io.BytesIO()
        doc.save(output)
        doc.close()
        output.seek(0)
        merger.append(output)
    output_pdf = io.BytesIO()
    merger.write(output_pdf)
    merger.close()
    output_pdf.seek(0)
    return StreamingResponse(output_pdf, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=merged.pdf"})

@app.post("/pdf/thumbnail")
async def pdf_thumbnail(file: UploadFile = File(...)):
    pdf_bytes = await file.read()
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    page = doc.load_page(0)  # first page
    pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))  # 2x scale for better quality
    img_bytes = pix.tobytes("png")
    doc.close()
    return StreamingResponse(io.BytesIO(img_bytes), media_type="image/png")

@app.post("/pdf/pagecount")
async def pdf_pagecount(file: UploadFile = File(...)):
    pdf_bytes = await file.read()
    reader = PdfReader(io.BytesIO(pdf_bytes))
    return JSONResponse({"page_count": len(reader.pages)})

@app.post("/pdf/split")
async def split_pdf(
    file: UploadFile = File(...),
    split_points: str = Form(...),  # Comma-separated page numbers
    page_ranges: str = Form(...)    # Comma-separated ranges like "1-3,4-6"
):
    pdf_bytes = await file.read()
    
    # Parse split points and page ranges
    split_points_list = [int(x.strip()) for x in split_points.split(',') if x.strip()]
    page_ranges_list = []
    for range_str in page_ranges.split(','):
        if not range_str.strip():
            continue  # skip empty strings
        if '-' in range_str:
            start, end = map(int, range_str.split('-'))
            page_ranges_list.append((start, end))
        else:
            page_num = int(range_str)
            page_ranges_list.append((page_num, page_num))
    
    # Create a list to hold all split PDFs
    split_pdfs = []
    reader = PdfReader(io.BytesIO(pdf_bytes))

    # Split by specific pages
    for i, split_point in enumerate(split_points_list):
        if split_point < len(reader.pages):
            writer = PdfWriter()
            writer.add_page(reader.pages[split_point - 1])  # Convert to 0-based index
            output = io.BytesIO()
            writer.write(output)
            output.seek(0)
            split_pdfs.append((f"split_page_{split_point}.pdf", output.getvalue()))

    # Split by page ranges
    for i, (start, end) in enumerate(page_ranges_list):
        writer = PdfWriter()
        for page_num in range(start, end + 1):
            if page_num <= len(reader.pages):
                writer.add_page(reader.pages[page_num - 1])  # Convert to 0-based index
        output = io.BytesIO()
        writer.write(output)
        output.seek(0)
        split_pdfs.append((f"range_{start}-{end}.pdf", output.getvalue()))

    # If only one split result, return as PDF
    if len(split_pdfs) == 1:
        filename, pdf_bytes = split_pdfs[0]
        return StreamingResponse(
            io.BytesIO(pdf_bytes),
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )

    # Otherwise, return a ZIP file
    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, 'w') as zip_file:
        for filename, pdf_bytes in split_pdfs:
            zip_file.writestr(filename, pdf_bytes)
    zip_buffer.seek(0)
    return StreamingResponse(
        zip_buffer, 
        media_type="application/zip", 
        headers={"Content-Disposition": "attachment; filename=split_pdfs.zip"}
    ) 

@app.post("/pdf/rearrange")
async def rearrange_pdf(
    file: UploadFile = File(...),
    order: str = Form(...)
):
    pdf_bytes = await file.read()
    page_indices = [int(x) for x in order.split(',') if x.strip()]
    reader = PdfReader(io.BytesIO(pdf_bytes))
    writer = PdfWriter()
    for idx in page_indices:
        if 0 <= idx < len(reader.pages):
            writer.add_page(reader.pages[idx])
    output = io.BytesIO()
    writer.write(output)
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=rearranged.pdf"}
    ) 

@app.post("/pdf/thumbnails")
async def pdf_thumbnails(file: UploadFile = File(...)):
    pdf_bytes = await file.read()
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    thumbnails = []
    for i in range(len(doc)):
        page = doc.load_page(i)
        pix = page.get_pixmap(matrix=fitz.Matrix(1, 1))  # smaller thumbnail
        img_bytes = pix.tobytes("png")
        b64 = base64.b64encode(img_bytes).decode("utf-8")
        thumbnails.append(f"data:image/png;base64,{b64}")
    doc.close()
    return {"thumbnails": thumbnails} 

@app.post("/pdf/extract")
async def extract_pages(
    file: UploadFile = File(...),
    pages: str = Form(...),  # Comma-separated 1-based page numbers
):
    pdf_bytes = await file.read()
    page_indices = [int(x) - 1 for x in pages.split(',') if x.strip()]  # Convert to 0-based
    reader = PdfReader(io.BytesIO(pdf_bytes))
    writer = PdfWriter()
    for idx in page_indices:
        if 0 <= idx < len(reader.pages):
            writer.add_page(reader.pages[idx])
    output = io.BytesIO()
    writer.write(output)
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=extracted.pdf"}
    ) 

@app.post("/pdf/compress")
async def compress_pdf(file: UploadFile = File(...), level: int = Form(1), mode: str = Form('all')):
    pdf_bytes = await file.read()
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    output = io.BytesIO()
    # Set compression parameters based on level
    if level == 0:  # Low
        dpi = 120
        compress = True
        deflate = True
    elif level == 2:  # High
        dpi = 50
        compress = True
        deflate = True
    else:  # Medium (default)
        dpi = 72
        compress = True
        deflate = True
    if mode == 'images':
        # Only compress images: re-encode images, but do not deflate or linearize
        doc.save(output, deflate=False, garbage=4, clean=True, compress=True, dpi=dpi, linear=False)
    else:
        # Full compression
        doc.save(output, deflate=deflate, garbage=4, clean=True)
    doc.close()
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=compressed.pdf"}
    ) 

@app.post("/pdf/convert")
async def convert_images_to_pdf(files: List[UploadFile] = File(...)):
    images = []
    for file in files:
        img_bytes = await file.read()
        img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
        images.append(img)
    if not images:
        return JSONResponse({"error": "No images provided."}, status_code=400)
    output = io.BytesIO()
    images[0].save(output, format="PDF", save_all=True, append_images=images[1:])
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=converted.pdf"}
    ) 

@app.post("/image/compress")
async def compress_image(file: UploadFile = File(...), level: int = Form(1)):
    img_bytes = await file.read()
    img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    output = io.BytesIO()
    # Set JPEG quality based on level
    if level == 0:
        quality = 85  # Low compression, high quality
    elif level == 2:
        quality = 40  # High compression, lower quality
    else:
        quality = 60  # Medium
    img.save(output, format="JPEG", quality=quality, optimize=True)
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="image/jpeg",
        headers={"Content-Disposition": "attachment; filename=compressed.jpg"}
    ) 

@app.post("/image/resize")
async def resize_image(file: UploadFile = File(...), width: int = Form(...), height: int = Form(...), format: str = Form('jpeg')):
    img_bytes = await file.read()
    img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    resized = img.resize((width, height), Image.LANCZOS)
    output = io.BytesIO()
    fmt = format.lower()
    if fmt not in ['jpeg', 'png', 'webp']:
        fmt = 'jpeg'
    save_kwargs = {}
    if fmt == 'jpeg':
        save_kwargs = {"quality": 85, "optimize": True}
    elif fmt == 'webp':
        save_kwargs = {"quality": 85}
    resized.save(output, format=fmt.upper(), **save_kwargs)
    output.seek(0)
    return StreamingResponse(
        output,
        media_type=f"image/{fmt}",
        headers={"Content-Disposition": f"attachment; filename=resized.{fmt}"}
    ) 

@app.post("/image/crop")
async def crop_image(
    file: UploadFile = File(...),
    x: int = Form(...),
    y: int = Form(...),
    width: int = Form(...),
    height: int = Form(...),
    format: str = Form('jpeg')
):
    img_bytes = await file.read()
    img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    cropped = img.crop((x, y, x + width, y + height))
    output = io.BytesIO()
    fmt = format.lower()
    if fmt not in ['jpeg', 'png', 'webp']:
        fmt = 'jpeg'
    save_kwargs = {}
    if fmt == 'jpeg':
        save_kwargs = {"quality": 85, "optimize": True}
    elif fmt == 'webp':
        save_kwargs = {"quality": 85}
    cropped.save(output, format=fmt.upper(), **save_kwargs)
    output.seek(0)
    return StreamingResponse(
        output,
        media_type=f"image/{fmt}",
        headers={"Content-Disposition": f"attachment; filename=cropped.{fmt}"}
    ) 

@app.post("/image/convert")
async def convert_image(
    file: UploadFile = File(...),
    format: str = Form('jpeg'),
    quality: int = Form(85)
):
    img_bytes = await file.read()
    img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    output = io.BytesIO()
    fmt = format.lower()
    if fmt not in ['jpeg', 'png', 'webp']:
        fmt = 'jpeg'
    save_kwargs = {}
    if fmt == 'jpeg':
        save_kwargs = {"quality": quality, "optimize": True}
    elif fmt == 'webp':
        save_kwargs = {"quality": quality}
    img.save(output, format=fmt.upper(), **save_kwargs)
    output.seek(0)
    return StreamingResponse(
        output,
        media_type=f"image/{fmt}",
        headers={"Content-Disposition": f"attachment; filename=converted.{fmt}"}
    ) 

@app.post("/pdf/rotate")
async def rotate_pdf(
    file: UploadFile = File(...),
    angle: int = Form(...),  # Rotation angle: 90, 180, 270
    pages: str = Form(None)  # Optional: comma-separated 1-based page numbers, or None for all
):
    pdf_bytes = await file.read()
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    if pages:
        page_indices = [int(x) - 1 for x in pages.split(',') if x.strip()]
    else:
        page_indices = list(range(len(doc)))
    for i in page_indices:
        if 0 <= i < len(doc):
            doc[i].set_rotation(angle)
    output = io.BytesIO()
    doc.save(output)
    doc.close()
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=rotated.pdf"}
    ) 

@app.post("/pdf/encrypt")
async def encrypt_pdf(
    file: UploadFile = File(...),
    password: str = Form(...)
):
    pdf_bytes = await file.read()
    reader = PdfReader(io.BytesIO(pdf_bytes))
    writer = PdfWriter()
    for page in reader.pages:
        writer.add_page(page)
    writer.encrypt(password)
    output = io.BytesIO()
    writer.write(output)
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=encrypted.pdf"}
    ) 

@app.post("/pdf/unlock")
async def unlock_pdf(
    file: UploadFile = File(...),
    password: str = Form(...)
):
    pdf_bytes = await file.read()
    reader = PdfReader(io.BytesIO(pdf_bytes))
    if not reader.is_encrypted:
        raise HTTPException(status_code=400, detail="PDF is not encrypted.")
    if not reader.decrypt(password):
        raise HTTPException(status_code=400, detail="Incorrect password.")
    writer = PdfWriter()
    for page in reader.pages:
        writer.add_page(page)
    output = io.BytesIO()
    writer.write(output)
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=unlocked.pdf"}
    ) 

@app.post("/pdf/ocr/start")
async def start_ocr_job(file: UploadFile = File(...)):
    pdf_bytes = await file.read()
    job_id = str(uuid.uuid4())
    ocr_jobs[job_id] = {"progress": 0, "total": 1, "result": None, "status": "processing"}
    thread = threading.Thread(target=ocr_pdf_job, args=(job_id, pdf_bytes))
    thread.start()
    return {"job_id": job_id}

@app.get("/pdf/ocr/progress/{job_id}")
def get_ocr_progress(job_id: str):
    job = ocr_jobs.get(job_id)
    if not job:
        return {"error": "Job not found"}
    return {
        "progress": job["progress"],
        "total": job["total"],
        "status": job["status"]
    }

@app.get("/pdf/ocr/result/{job_id}")
def get_ocr_result(job_id: str):
    job = ocr_jobs.get(job_id)
    if not job:
        return {"error": "Job not found"}
    if job["status"] == "done":
        return {"text": job["result"]}
    elif job["status"] == "error":
        return {"error": job.get("error", "Unknown error")}
    else:
        return {"error": "Job not finished"}

@app.post("/pdf/ocr")
async def pdf_ocr(file: UploadFile = File(...)):
    print("[DEBUG] /pdf/ocr endpoint called")
    pdf_bytes = await file.read()
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    print(f"[DEBUG] PDF loaded, {len(doc)} pages")
    extracted_text = []
    for i in range(len(doc)):
        print(f"[DEBUG] OCR on page {i+1}")
        page = doc.load_page(i)
        pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))  # 2x scale for better quality
        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
        try:
            text = pytesseract.image_to_string(img)
        except Exception as e:
            print(f"[ERROR] OCR failed on page {i+1}: {e}")
            text = "[ERROR] OCR failed"
        extracted_text.append(text)
    doc.close()
    print("[DEBUG] OCR complete, returning text")
    return {"text": "\n".join(extracted_text)} 

@app.post("/pdf/ocr/txt")
async def pdf_ocr_txt(file: UploadFile = File(...)):
    print("[DEBUG] /pdf/ocr/txt endpoint called")
    pdf_bytes = await file.read()
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    print(f"[DEBUG] PDF loaded, {len(doc)} pages")
    extracted_text = []
    for i in range(len(doc)):
        print(f"[DEBUG] OCR on page {i+1}")
        page = doc.load_page(i)
        pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))
        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
        try:
            text = pytesseract.image_to_string(img)
        except Exception as e:
            print(f"[ERROR] OCR failed on page {i+1}: {e}")
            text = "[ERROR] OCR failed"
        extracted_text.append(text)
    doc.close()
    output = io.BytesIO()
    output.write("\n".join(extracted_text).encode("utf-8"))
    output.seek(0)
    print("[DEBUG] Returning .txt file")
    return StreamingResponse(output, media_type="text/plain", headers={"Content-Disposition": "attachment; filename=ocr.txt"})

@app.post("/pdf/ocr/docx")
async def pdf_ocr_docx(file: UploadFile = File(...)):
    print("[DEBUG] /pdf/ocr/docx endpoint called")
    pdf_bytes = await file.read()
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    print(f"[DEBUG] PDF loaded, {len(doc)} pages")
    extracted_text = []
    for i in range(len(doc)):
        print(f"[DEBUG] OCR on page {i+1}")
        page = doc.load_page(i)
        pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))
        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
        try:
            text = pytesseract.image_to_string(img)
        except Exception as e:
            print(f"[ERROR] OCR failed on page {i+1}: {e}")
            text = "[ERROR] OCR failed"
        extracted_text.append(text)
    doc.close()
    document = Document()
    for page_num, text in enumerate(extracted_text, 1):
        document.add_heading(f"Page {page_num}", level=2)
        document.add_paragraph(text)
    output = io.BytesIO()
    document.save(output)
    output.seek(0)
    print("[DEBUG] Returning .docx file")
    return StreamingResponse(output, media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document", headers={"Content-Disposition": "attachment; filename=ocr.docx"}) 

@app.get("/pdf/ocr/txt/{job_id}")
def download_ocr_txt(job_id: str):
    job = ocr_jobs.get(job_id)
    if not job or job["status"] != "done":
        return JSONResponse({"error": "Result not available"}, status_code=400)
    output = io.BytesIO()
    output.write(job["result"].encode("utf-8"))
    output.seek(0)
    return StreamingResponse(output, media_type="text/plain", headers={"Content-Disposition": "attachment; filename=ocr.txt"})

@app.get("/pdf/ocr/docx/{job_id}")
def download_ocr_docx(job_id: str):
    job = ocr_jobs.get(job_id)
    if not job or job["status"] != "done":
        return JSONResponse({"error": "Result not available"}, status_code=400)
    document = Document()
    pages = job["result"].split("\n\f\n") if "\f" in job["result"] else [job["result"]]
    for page_num, text in enumerate(pages, 1):
        document.add_heading(f"Page {page_num}", level=2)
        document.add_paragraph(text)
    output = io.BytesIO()
    document.save(output)
    output.seek(0)
    return StreamingResponse(output, media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document", headers={"Content-Disposition": "attachment; filename=ocr.docx"}) 

@app.post("/pdf/metadata/view")
async def pdf_metadata_view(file: UploadFile = File(...)):
    pdf_bytes = await file.read()
    reader = PdfReader(io.BytesIO(pdf_bytes))
    meta = reader.metadata or {}
    # Convert keys to simple names (remove leading /)
    metadata = {k.lstrip("/"): v for k, v in meta.items()}
    return metadata

@app.post("/pdf/metadata/edit")
async def pdf_metadata_edit(file: UploadFile = File(...),
    Title: str = Form(None),
    Author: str = Form(None),
    Subject: str = Form(None),
    Creator: str = Form(None),
    Producer: str = Form(None),
    Keywords: str = Form(None),
    CreationDate: str = Form(None),
    ModDate: str = Form(None)):
    pdf_bytes = await file.read()
    reader = PdfReader(io.BytesIO(pdf_bytes))
    writer = PdfWriter()
    for page in reader.pages:
        writer.add_page(page)
    # Build new metadata dict
    new_meta = {}
    if Title is not None: new_meta["/Title"] = Title
    if Author is not None: new_meta["/Author"] = Author
    if Subject is not None: new_meta["/Subject"] = Subject
    if Creator is not None: new_meta["/Creator"] = Creator
    if Producer is not None: new_meta["/Producer"] = Producer
    if Keywords is not None: new_meta["/Keywords"] = Keywords
    if CreationDate is not None: new_meta["/CreationDate"] = CreationDate
    if ModDate is not None: new_meta["/ModDate"] = ModDate
    writer.add_metadata(new_meta)
    output = io.BytesIO()
    writer.write(output)
    output.seek(0)
    return StreamingResponse(output, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=updated.pdf"}) 

@app.post("/image/background-remove")
async def background_remove(file: UploadFile = File(...)):
    print("[DEBUG] /image/background-remove called")
    img_bytes = await file.read()
    print(f"[DEBUG] Received file: {file.filename}, size: {len(img_bytes)} bytes")
    try:
        result = remove(img_bytes)
        print("[DEBUG] Background removal successful")
        return StreamingResponse(io.BytesIO(result), media_type="image/png", headers={"Content-Disposition": "attachment; filename=no-bg.png"})
    except Exception as e:
        print(f"[ERROR] Background removal failed: {e}")
        raise 

@app.post("/image/watermark")
async def add_watermark(
    file: UploadFile = File(...),
    text: str = Form("Sample Watermark")
):
    img_bytes = await file.read()
    img = Image.open(io.BytesIO(img_bytes)).convert("RGBA")
    watermark = Image.new("RGBA", img.size)
    draw = ImageDraw.Draw(watermark)
    font_size = max(20, img.size[0] // 15)
    try:
        font = ImageFont.truetype("arial.ttf", font_size)
    except:
        font = ImageFont.load_default()
    textwidth, textheight = draw.textsize(text, font=font)
    x = (img.size[0] - textwidth) // 2
    y = (img.size[1] - textheight) // 2
    draw.text((x, y), text, font=font, fill=(255, 255, 255, 128))
    watermarked = Image.alpha_composite(img, watermark)
    output = io.BytesIO()
    watermarked.convert("RGB").save(output, format="JPEG", quality=90)
    output.seek(0)
    return StreamingResponse(output, media_type="image/jpeg", headers={"Content-Disposition": "attachment; filename=watermarked.jpg"}) 

@app.post("/pdf/watermark")
async def pdf_watermark(
    file: UploadFile = File(...),
    text: str = Form("Sample Watermark")
):
    pdf_bytes = await file.read()
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    for page in doc:
        rect = page.rect
        font_size = max(20, int(rect.width // 10))
        # Center watermark
        text_length = fitz.get_text_length(text, fontname="helv", fontsize=font_size)
        x = (rect.width - text_length) / 2
        y = rect.height / 2
        page.insert_text(
            (x, y),
            text,
            fontsize=font_size,
            fontname="helv",
            color=(0.7, 0.7, 0.7),
            rotate=0,
            render_mode=3,  # Fill text with opacity
            overlay=True,
            morph=None,
            stroke_opacity=0.2,
            fill_opacity=0.2
        )
    output = io.BytesIO()
    doc.save(output)
    doc.close()
    output.seek(0)
    return StreamingResponse(output, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=watermarked.pdf"}) 