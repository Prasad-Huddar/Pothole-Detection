# ROADVISION AI
## AI-Assisted Intelligent Pothole Detection, Severity Assessment and Road Risk Monitoring System

---

## Project Overview

ROADVISION AI is a full-stack AI-powered road infrastructure monitoring platform built for a final-year engineering project. It detects multiple and small ("little") potholes from road images and dashcam videos, tracks unique defects across video frames using ByteTrack, estimates visual severity and composite road-risk scores, and evaluates overall roadway surface health as **Good**, **Moderate**, or **Bad Condition** using a Pavement Condition Index (PCI).

### System Architecture

![ROADVISION AI System Architecture](docs/system_architecture.jpg)

> **Architecture Highlights**:
> - **Multi-Scale & Small-Defect Detection**: Combines `YOLO11m` + `YOLO11` weights across multiple input resolutions (`640px`, `896px`, `1024px`), CLAHE contrast enhancement on shadowed asphalt, and a 2×2 overlapping quadrant tile pass to catch both large craters and small/distant potholes.
> - **ByteTrack & Spatial Deduplication**: Maintains persistent Track IDs (`TRK-xxxx`) across video frames with peak-clarity bounding box retention and post-video `IoU ≥ 0.45` / `IoM ≥ 0.65` deduplication to prevent double counting.
> - **Road Condition & Risk Engine**: Evaluates `Small` / `Medium` / `Large` footprint tiers, `Low` / `Medium` / `High` severity, `0–100` composite risk scores, and overall **Road Condition (`Good` / `Moderate` / `Bad`)** with a **PCI Score (0–100)**. *(Note: Severity and PCI are computed from visual area ratio and detection confidence; physical 3D depth is not directly measured.)*

### AI Pipeline

```
Road Image/Video Input
        ↓
Preprocessing + Multi-Scale Tiling / Frame Extraction
        ↓
YOLO11 Multi-Model Detection + CLAHE Boost
        ↓
ByteTrack Multi-Object Tracking & IoU/IoM Deduplication
        ↓
Unique Pothole Counting & Size Classification (Small / Medium / Large)
        ↓
Visual Severity, Road-Risk Scoring & Road Condition (Good / Moderate / Bad + PCI)
        ↓
Interactive Dashboard, Thermal Risk Heatmap, Corridor Map & CSV/PDF Reports
```

---

## Project Structure

```text
Pothole-Detection/
├── frontend/                  # React 19 + TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/        # Sidebar, TopNav, Layout, RoadConditionBanner
│   │   ├── pages/             # Overview, Detection, VideoAnalysis, Analytics, Monitoring, Maintenance, Reports, Settings
│   │   ├── services/          # Axios API service layer
│   │   ├── types/             # TypeScript interfaces
│   │   └── utils/             # Helpers + theme utilities
│   └── package.json
│
├── backend/                   # Python + FastAPI + YOLO11 + ByteTrack
│   ├── main.py                # FastAPI application (detection, tracking, severity, risk & PCI engine)
│   ├── pothole_bytetrack.yaml # ByteTrack configuration
│   ├── weights/               # Pothole detection model weights (gitignored)
│   ├── uploads/               # Temporary upload staging (gitignored)
│   ├── outputs/               # Processed MP4/JPEG outputs (gitignored)
│   └── requirements.txt
│
└── docs/
    └── system_architecture.jpg # 6-layer system architecture diagram
```

---

## Quick Start

### Frontend

```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**

### Backend (FastAPI)

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```
API available at **http://localhost:8000**

### Using the batch scripts (Windows)

```
start_frontend.bat     ← starts Vite dev server
backend\start_backend.bat ← starts FastAPI server
```

---

## Application Pages

| Page | Route | Description |
|------|-------|-------------|
| Overview Dashboard | `/` | Live KPIs, Road Condition & PCI summary, charts, recent detections |
| Pothole Detection | `/detection` | Multi-scale + tiled image detection, Thermal Risk Heatmap, Size filters (`Little`/`Medium`/`Large`), Road Condition Verdict |
| Video Analysis | `/video` | ByteTrack multi-object tracking, H.264 HUD playback, interactive Hazard Timeline, Road Condition Verdict |
| Severity & Risk | `/analytics` | Severity distribution, risk factor radar, sortable defect telemetry table |
| Road Monitoring | `/monitoring` | Live inspected road corridors, Good/Moderate/Bad condition cards, PCI gauges, GPS location tagging |
| Maintenance | `/maintenance` | Risk & severity priority queues with live review status management |
| Reports & Exports | `/reports` | Live audit summary with CSV & PDF export |
| Settings | `/settings` | Confidence threshold and system configuration panel |

---

## Connecting Real YOLO Weights

1. Model weights are trained using Ultralytics YOLO11 on the custom pothole dataset
2. Model weights (`best.pt`, 40.5 MB) are located in `pothole/best.pt` and `backend/weights/`
3. Start the backend: `uvicorn main:app --reload`
4. The system automatically performs live inference using the custom-trained weights

---

## 🧠 Custom YOLO11m Model Training & Benchmark Results

The final pothole detection vision model was trained using Ultralytics YOLO11m on the combined train+val dataset and evaluated on an untouched, independent test split.

### Final Training Specifications (`y11m_800_final_trainval_s42`)
- **Dataset**: `POTHOLE_V1_FINAL` (1,263 images train+val combined, filtered clean JPEG cache in RAM)
- **Model Architecture**: Ultralytics YOLO11m (231 layers unfused, 125 layers fused, 20,030,803 parameters, 67.8 GFLOPs)
- **Optimizer & Schedule**: AdamW (`lr0=0.0005`, `momentum=0.937`, `weight_decay=0.0005`, cosine LR schedule)
- **Augmentation Pipeline**: Mosaic (`1.0`), Mixup (`0.15`), Scale (`0.6`), Degrees (`5.0`), Albumentations (Blur, MedianBlur, ToGray, CLAHE)
- **Hardware Acceleration**: Kaggle Tesla T4 GPU (14,912 MiB VRAM), PyTorch 2.11 + CUDA 12.8, Automatic Mixed Precision (AMP)
- **Training Time**: 80 epochs completed in 1.114 hours (67.4 minutes)
- **Exported Weights**: 40.5 MB optimizer-stripped (`best.pt` / `y11m_800_final_trainval_s42.pt`)

### 🏆 Independent Test Set Evaluation (`POTHOLE_V1/test`)
Evaluated on **185 independent, untouched test images** containing **713 ground-truth pothole instances**:

| Metric | Score / Result | Percentage | Benchmark Assessment |
|---|---|---|---|
| **mAP@50** | **0.8032** | **80.32%** | Outstanding detection precision at standard IoU 0.50 |
| **mAP@50-95** | **0.4872** | **48.72%** | High localization accuracy across multi-IoU thresholds (0.50–0.95) |
| **Precision (P)** | **0.8301** | **83.01%** | Very low false alarm rate on complex road textures |
| **Recall (R)** | **0.6920** | **69.20%** | Reliable capture rate on challenging road distress |
| **Inference Latency** | **28.7 ms** | — | **~35 FPS** real-time throughput on Tesla T4 |

#### Official Evaluation Log
```text
============================================================
INDEPENDENT TEST METRICS (185 images | 713 ground-truth boxes)
============================================================
                 Class     Images  Instances      Box(P          R      mAP50  mAP50-95)
                   all        185        713      0.830      0.692      0.803      0.487

Precision: 0.8301
Recall:    0.6920
mAP50:     0.8032
mAP50-95:  0.4872
Speed: 1.2ms preprocess, 28.7ms inference, 0.0ms loss, 2.0ms postprocess per image
```

---

## Technology Stack

### Frontend
- React 19 + TypeScript
- Vite (build tool)
- Tailwind CSS v4 (styling)
- Lucide React (icons)
- Recharts (data visualization)
- React Router v7 (navigation)
- Axios (API communication)
- jsPDF (PDF report generation)
- file-saver (CSV export)

### Backend
- Python 3.x
- FastAPI (REST API)
- Ultralytics YOLO (detection)
- OpenCV (image/video processing)
- ByteTrack (multi-object tracking)
- Uvicorn (ASGI server)

---

## Demo Mode

When YOLO weights are not available, the application runs in **Demo Mode**:
- All pages are fully functional with realistic sample data
- All demonstration data is clearly labeled
- Real analysis is never simulated without backend confirmation
- Switching to live mode only requires placing weights + starting the backend

---

## Important Scientific Notes

- **Severity assessment** is based on visual characteristics (detection area, confidence, tracking persistence) — not physical depth measurement
- **Risk scores** are configurable demonstration estimates based on available visual features
- **mAP@50 of 90%** is the project training target, not an achieved result until validated evaluation
- All sample metrics are clearly labeled as demonstration data

---

*Final Year Engineering Project — Computer Vision / AI Infrastructure Monitoring*
