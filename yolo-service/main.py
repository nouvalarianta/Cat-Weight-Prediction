"""
=============================================
CatWeight AI — YOLO Detection Microservice
=============================================
Lightweight FastAPI service that:
1. Receives an image via POST
2. Runs YOLOv8n to detect cats (class 15 in COCO)
3. Crops the image to the detected cat bounding box
4. Returns the cropped image as a response
"""

import io
import logging
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import StreamingResponse
from PIL import Image
from ultralytics import YOLO

# ─── Setup ───────────────────────────────────

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("yolo-service")

app = FastAPI(
    title="CatWeight AI — YOLO Service",
    description="Cat detection and cropping microservice",
    version="1.0.0",
)

# Load YOLOv8n model (downloads automatically on first run ~6MB)
logger.info("Loading YOLOv8n model...")
model = YOLO("yolov8n.pt")
logger.info("YOLOv8n model loaded successfully.")

# COCO class ID for 'cat' is 15
CAT_CLASS_ID = 15
# Minimum confidence threshold for detection
CONFIDENCE_THRESHOLD = 0.3
# Padding percentage to add around the bounding box
PADDING_PERCENT = 0.05


# ─── Health Check ────────────────────────────

@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "ok", "model": "yolov8n"}


# ─── Cat Detection & Cropping ────────────────

@app.post("/detect")
async def detect_and_crop(file: UploadFile = File(...)):
    """
    Detect a cat in the uploaded image and return the cropped result.
    
    Returns:
        - 200: Cropped image (JPEG) with cat isolated
        - 404: No cat detected in the image
        - 400: Invalid image file
    """
    # Validate file type (lenient — also try reading if content_type is not set)
    allowed_types = ["image/jpeg", "image/png", "image/jpg", "application/octet-stream", None]
    if file.content_type and file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type: {file.content_type}. Please upload a JPG or PNG image."
        )
    
    try:
        # Read image
        image_bytes = await file.read()
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        logger.info(f"Received image: {image.size[0]}x{image.size[1]}")
    except Exception as e:
        logger.error(f"Failed to read image: {e}")
        raise HTTPException(status_code=400, detail="Could not read the uploaded image.")
    
    # Run YOLO detection
    results = model(image, verbose=False)
    
    # Find cat detections
    cat_detections = []
    for result in results:
        for box in result.boxes:
            class_id = int(box.cls[0])
            confidence = float(box.conf[0])
            if class_id == CAT_CLASS_ID and confidence >= CONFIDENCE_THRESHOLD:
                cat_detections.append({
                    "bbox": box.xyxy[0].tolist(),  # [x1, y1, x2, y2]
                    "confidence": confidence,
                })
    
    # No cat found
    if not cat_detections:
        logger.warning("No cat detected in the image.")
        raise HTTPException(
            status_code=404,
            detail="No cat detected in the image. Please upload a clearer side-view photo."
        )
    
    # Use the detection with highest confidence
    best_detection = max(cat_detections, key=lambda d: d["confidence"])
    bbox = best_detection["bbox"]
    logger.info(
        f"Cat detected with {best_detection['confidence']:.2%} confidence. "
        f"Bounding box: {bbox}"
    )
    
    # Add padding around bounding box
    img_width, img_height = image.size
    x1, y1, x2, y2 = bbox
    box_width = x2 - x1
    box_height = y2 - y1
    
    pad_x = box_width * PADDING_PERCENT
    pad_y = box_height * PADDING_PERCENT
    
    x1 = max(0, x1 - pad_x)
    y1 = max(0, y1 - pad_y)
    x2 = min(img_width, x2 + pad_x)
    y2 = min(img_height, y2 + pad_y)
    
    # Crop the image
    cropped = image.crop((int(x1), int(y1), int(x2), int(y2)))
    logger.info(f"Cropped image size: {cropped.size[0]}x{cropped.size[1]}")
    
    # Convert to bytes and return
    output_buffer = io.BytesIO()
    cropped.save(output_buffer, format="JPEG", quality=90)
    output_buffer.seek(0)
    
    return StreamingResponse(
        output_buffer,
        media_type="image/jpeg",
        headers={
            "X-Detection-Confidence": str(best_detection["confidence"]),
            "X-Bbox": f"{int(x1)},{int(y1)},{int(x2)},{int(y2)}",
        },
    )


# ─── Run Server ──────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
