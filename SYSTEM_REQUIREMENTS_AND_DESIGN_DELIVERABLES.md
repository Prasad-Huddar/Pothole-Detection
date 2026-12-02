# ROADVISION AI: System Design, Requirements & Engineering Deliverables
**AI-Assisted Intelligent Pothole Detection, Severity Assessment & Road Infrastructure Monitoring**

---

## Executive Summary & Deliverables Mapping

This document provides the formal engineering design, theoretical foundation, mathematical models, architectural framework, and implementation deliverables for **ROADVISION AI** in accordance with standard academic and engineering project guidelines.

| SL No. | Project Expectations | Formal Deliverable Included in this Document |
|:---:|:---|:---|
| **1** | Prepare system requirements based on the review of literature | Functional Requirements (FR-01 to FR-10) and Non-Functional Requirements (NFR-01 to NFR-06) derived from modern Computer Vision road distress literature. |
| **2** | Design a suitable architectural framework/system model | Multi-Tier End-to-End System Architectural Diagram and Component Model (Light Theme). |
| **3** | Apply suitable design principles (Design patterns, UX design, APIs) | Design Patterns representation, Light-Mode UX component hierarchy, and complete REST API Specification. |
| **4** | Perform detailed design within existing constraints | Step-by-step Algorithms, Formal Pseudocode, and Mathematical Models (Severity, Risk Score, Frame Kinematics, Kalman Tracking). |
| **5** | Use appropriate tools for design, implementation, and LaTeX reporting | Catalog of UML, IDEs, toolchains, frameworks, and a complete ready-to-compile **LaTeX Project Report Template**. |
| **6** | Module implementation & integration demonstration | Source Code Module Mapping, Integration Verification, and Independent Test Benchmark Results (**80.32% mAP@50**). |

---

## 1. System Requirements Based on Literature Review

### 1.1 Literature Review Summary
Traditional automated road defect inspection historically relied on manual surveys, vibration sensors (accelerometers), or classical computer vision techniques (such as Canny edge detection, Otsu thresholding, and contour filtering). While functional in controlled lab settings, these methods suffer from severe false positives caused by shadows, tire marks, moisture, and variable asphalt textures.

The advent of Convolutional Neural Networks and real-time Single-Stage Object Detectors (YOLO series) revolutionized road inspection. However, single-image detection models when applied to high-speed vehicle dashcams face:
1. **Severe Motion Blur and Vibration**, causing confidence scores to fluctuate.
2. **Double-Counting**, where the same pothole is treated as multiple distinct defects across frames.
3. **Absence of Severity and Risk Quantification**, providing raw bounding boxes without engineering utility for maintenance prioritization.

**ROADVISION AI** bridges this gap by marrying **Ultralytics YOLO11m** with a two-stage **ByteTrack** multi-object tracking algorithm, multi-scale spatial IoU persistence, and a deterministic composite risk telemetry formulation.

---

### 1.2 Functional Requirements (FR)

- **FR-01: Multi-Scale Image Pothole Detection**
  The system shall ingest raw road photographs (`.jpg`, `.png`, `.webp`) and identify pothole distress using deep neural networks across multiple resolution scales.
- **FR-02: Video Stream Processing & Decoding**
  The system shall process uploaded road dashcam footage (`.mp4`, `.avi`, `.mov`) frame-by-frame using OpenCV while preventing memory overflow through buffered streaming.
- **FR-03: Multi-Object Tracking & Unique Defect Counting**
  The system shall track detected potholes across consecutive video frames using ByteTrack and assign a persistent, unique Tracking ID (`#TRK-XXXX`), preventing duplicate counts of the same defect.
- **FR-04: Spatial Fallback Re-Identification**
  The system shall retain a 15-frame spatial IoU memory buffer to maintain tracklet continuity even when sudden motion blur drops detection confidence below primary thresholds.
- **FR-05: Defect Severity Classification**
  The system shall classify every defect into discrete severity categories (**High**, **Medium**, **Low**) based on bounding-box pixel footprint and detection confidence.
- **FR-06: Composite Road Risk Scoring**
  The system shall compute an integer risk score ($0$ to $100$) for each detected defect and road section using multi-factor telemetry.
- **FR-07: Real-Time HUD Overlay & Video Transcoding**
  The system shall render futuristic corner reticles, tracking badges, crosshairs, and a top HUD counter, transcoding the final output to web-compatible H.264 (`yuv420p`, `+faststart`).
- **FR-08: Frame-Accurate Telemetry Seeking**
  The frontend interface shall allow users to click any detected tracking ID to instantly jump the video player to the exact frame where the pothole first appeared.
- **FR-09: Maintenance Work-Order Prioritization**
  The system shall categorize identified defects into actionable maintenance priority queues (**High Priority**, **Medium Priority**, **Low Priority**).
- **FR-10: Automated Multi-Format Export**
  The system shall export comprehensive inspection summaries as structured CSV data and formatted PDF engineering reports.

---

### 1.3 Non-Functional Requirements (NFR)

- **NFR-01: Low Latency & High Throughput**
  The vision pipeline shall execute inference with a latency under $35\text{ ms}$ per frame on GPU hardware ($\ge 30\text{ FPS}$), supporting real-time dashcam processing.
- **NFR-02: High Detection Accuracy**
  The vision model shall achieve an independent validation $\text{mAP@50} \ge 80\%$ and Precision $\ge 83\%$ to minimize costly false maintenance dispatches.
- **NFR-03: Scalability & Memory Efficiency**
  Video decoding and inference shall execute in constant memory ($O(1)$ space complexity relative to video length) via frame-by-frame streaming.
- **NFR-04: Portability & Modularity**
  The backend API shall operate as an independent REST microservice (FastAPI), completely decoupled from the React/TypeScript frontend.
- **NFR-05: Universal Web Compatibility**
  All rendered videos must stream in modern browsers without third-party codecs via baseline H.264 profiles.
- **NFR-06: Responsive Light-Mode User Experience**
  The user interface shall strictly render with accessible contrast ratios ($\ge 4.5:1$ following WCAG AA standards) with a clean, light aesthetic.

---

## 2. Architectural Framework & System Model

ROADVISION AI follows a modern, decoupled **Tiered Microservices Architecture** consisting of five specialized layers:

```mermaid
flowchart LR
    classDef col1 fill:#eff6ff,stroke:#2563eb,stroke-width:1.5px,color:#0f172a;
    classDef col2 fill:#f0fdf4,stroke:#059669,stroke-width:1.5px,color:#0f172a;
    classDef col3 fill:#faf5ff,stroke:#7c3aed,stroke-width:1.5px,color:#0f172a;
    classDef col4 fill:#eff6ff,stroke:#0284c7,stroke-width:1.5px,color:#0f172a;
    classDef col5 fill:#f0fdf4,stroke:#16a34a,stroke-width:1.5px,color:#0f172a;
    classDef col6 fill:#fdf4ff,stroke:#c026d3,stroke-width:1.5px,color:#0f172a;
    classDef storage fill:#f8fafc,stroke:#475569,stroke-width:1.5px,color:#0f172a;

    subgraph C1 ["1. Data Acquisition Layer"]
        C1_Img["Road Images<br/>(.jpg, .png, .webp)"]:::col1
        C1_Vid["Road Videos<br/>(.mp4, .avi, .mov)"]:::col1
        C1_GPS["Geospatial Data<br/>(GPS coords, road tags)"]:::col1
    end

    subgraph C2 ["2. Data Preprocessing Layer"]
        C2_Val["Input Validation<br/>(Mime-type verify)"]:::col2
        C2_Qual["Image Quality Check<br/>& LAB CLAHE Booster"]:::col2
        C2_Norm["Multi-Scale Resizing<br/>& Aspect Ratio Filter (h/w <= 3.2)"]:::col2
        C2_Frame["Buffered Video Frame<br/>Extraction (O(1) memory)"]:::col2
    end

    subgraph C3 ["3. AI Detection Layer"]
        C3_YOLO["Ultralytics YOLO11m<br/>Deep Vision Engine<br/>(125 layers, 20M params)"]:::col3
        C3_Out["Outputs:<br/>• Bounding Boxes<br/>• Confidence Scores<br/>• Pothole Class Labels<br/>• Adaptive Defect Fusion"]:::col3
    end

    subgraph C4 ["4. Object Tracking Layer"]
        C4_BT["ByteTrack Multi-Object<br/>Tracking (2-Stage Matching)"]:::col4
        C4_ID["Persistent Tracking IDs<br/>(#TRK-XXXX)"]:::col4
        C4_Count["Unique Defect Counting<br/>Registry"]:::col4
        C4_Mem["15-Frame Spatial IoU<br/>Memory Re-ID Fallback"]:::col4
    end

    subgraph C5 ["5. Analysis & Decision Layer"]
        C5_Feat["Visual Feature Extraction<br/>(Pixel Area, Conf, Track Persistence)"]:::col5
        C5_Sev["Severity Assessment<br/>(High, Medium, Low)"]:::col5
        C5_Risk["Road-Risk Scoring<br/>(Composite Formula 0-100)"]:::col5
        C5_Pri["Maintenance Priority<br/>Classification"]:::col5
        C5_Levels["Risk Levels:<br/>🟢 Low | 🟡 Medium | 🔴 High"]:::col5
    end

    subgraph C6 ["6. Application & Reporting Layer"]
        C6_Dash["React 18 + Vite Web UI<br/>(FastAPI REST Backend)"]:::col6
        C6_Feat["Interactive Capabilities:<br/>• Threshold Filtering Slider<br/>• Click-to-Seek by #TRK<br/>• Telemetry KPI Dashboard<br/>• Road Risk Map View"]:::col6
        C6_Out["Outputs & Reports:<br/>• Web H.264 Video (+faststart)<br/>• Base64 Image Previews<br/>• CSV & PDF Work Orders"]:::col6
    end

    subgraph C7 ["Persistent Results & Artifact Storage"]
        C7_Disk["backend/uploads/ (Staging) | backend/outputs/ (MP4s & JPEGs) | In-Memory Telemetry"]:::storage
    end

    C1_Img & C1_Vid --> C2_Val
    C2_Val --> C2_Qual --> C2_Norm --> C2_Frame
    C2_Frame --> C3_YOLO
    C3_YOLO --> C3_Out

    C3_Out -->|"For Videos: YOLO -> ByteTrack"| C4_BT
    C4_BT --> C4_ID --> C4_Count --> C4_Mem
    C4_Mem --> C5_Feat

    C3_Out -->|"For Images: YOLO -> Analysis"| C5_Feat
    C5_Feat --> C5_Sev --> C5_Risk --> C5_Pri --> C5_Levels

    C5_Levels --> C6_Dash
    C6_Dash --> C6_Feat --> C6_Out

    C5_Levels -.->|"Optional Storage Flow"| C7_Disk
    C4_Count -.->|"Optional Storage Flow"| C7_Disk
```

### Layer-by-Layer Architectural Description
1. **Layer 1 (Data Acquisition Layer):** Ingests raw road photographs (`.jpg`, `.png`, `.webp`), dashboard camera video footage (`.mp4`, `.avi`, `.mov`), and optional road coordinates/geospatial metadata.
2. **Layer 2 (Data Preprocessing Layer):** Performs input mime-type validation, CLAHE contrast enhancement in LAB color space, multi-scale normalization ($480, 640, 896\text{ px}$), aspect ratio noise filtering ($h/w \le 3.2$ to reject curbs), and $O(1)$ buffered frame streaming.
3. **Layer 3 (AI Detection Layer - YOLO11m):** Deploys the fine-tuned Ultralytics YOLO11m network ($125$ fused layers, $20.0\text{M}$ parameters, $67.8\text{ GFLOPs}$). Performs multi-model and multi-scale inference with Adaptive Defect Fusion (ADF) to output verified bounding boxes, confidence scores, and class labels.
4. **Layer 4 (Object Tracking Layer - ByteTrack):** Employs two-stage Hungarian bipartite matching with Kalman velocity prediction. Low-confidence detections are recovered without introducing false tracks. Includes a **15-Frame Spatial IoU Memory Re-ID Fallback** to bridge motion blur and camera vibration, maintaining persistent `#TRK-XXXX` IDs and counting unique defects.
5. **Layer 5 (Analysis & Decision Layer):** Extracts visual features (bounding-box pixel area, detection confidence, tracking persistence) and computes deterministic Severity (High, Medium, Low), multi-factor Composite Road-Risk Score ($0$ to $100$), and maintenance priority queues (High, Medium, Low Priority).
6. **Layer 6 (Application & Reporting Layer):** Replaces standalone Streamlit with a modern full-stack decoupled architecture: **FastAPI REST API Server** and **React 18 / TypeScript Web Dashboard**. Features dynamic thresholding, click-to-seek frame jumping, web-playable H.264 transcoding (`libx264, +faststart`), Base64 thumbnails, and instant CSV/PDF engineering export.
7. **Storage Layer (Persistent Storage):** Maintains staged input media in `backend/uploads/`, processed streamable outputs in `backend/outputs/`, and active telemetry history in the in-memory registry (`STORED_DETECTIONS`, `STORED_SOURCES`).

---

## 3. Design Principles, Design Patterns, UX Design & API Structure

### 3.1 Software Design Patterns Applied

1. **Factory Pattern (`VisionModelFactory`)**:
   Used in `backend/main.py` during application startup. Depending on the availability of GPU CUDA drivers and weight files in `backend/weights/`, the factory instantiates the primary, secondary, and tertiary YOLO models, falling back to safe CPU demo modes if weights are absent.
2. **Chain of Responsibility / Processing Pipeline Pattern**:
   Each video frame flows through an ordered sequence of handlers:
   $$\text{Ingestion} \longrightarrow \text{Resize/Normalize} \longrightarrow \text{YOLO Detection} \longrightarrow \text{ByteTrack Association} \longrightarrow \text{Telemetry Calculation} \longrightarrow \text{HUD Drawing} \longrightarrow \text{Video Output Writer}$$
3. **Strategy Pattern (Object Association)**:
   The tracking engine switches between **Kalman Filter Hungarian Matching** (for confident detections) and **Spatial IoU Memory Search** (for occluded/low-confidence bounding boxes).
4. **Repository Pattern (Frontend API Layer)**:
   In `frontend/src/services/api.ts`, all HTTP interactions are encapsulated in a centralized service module, abstracting network calls from UI page components.

---

### 3.2 User Experience (UX) Design System (Light Mode Specification)

The user interface adheres to a clean, high-contrast, modern engineering design system:

```
+----------------------------------------------------------------------------------------------------+
|  ROADVISION AI  |  [Dashboard]  [Detection]  [Video Analysis]  [Monitoring]  [Maintenance]  [Report] |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|  +----------------------------------------------------+  +---------------------------------------+ |
|  |                VIDEO PLAYER VIEWPORT               |  |        DETECTED ROAD HAZARDS          | |
|  |  +----------------------------------------------+  |  |  Total Unique Potholes: 14            | |
|  |  |                                              |  |  |  Confidence Threshold: [----O----]    | |
|  |  |      [ #TRK-0004 | 94% CONF | HIGH RISK ]   |  |  |  -----------------------------------  | |
|  |  |      +--------------------------------+      |  |  |  #TRK-0001 | High   | Risk 91 | Jump  | |
|  |  |      |   (o) Pothole Reticle BBox     |      |  |  |  #TRK-0002 | Medium | Risk 64 | Jump  | |
|  |  |      +--------------------------------+      |  |  |  #TRK-0003 | Low    | Risk 35 | Jump  | |
|  |  |                                              |  |  |  #TRK-0004 | High   | Risk 89 | Jump  | |
|  |  +----------------------------------------------+  |  +---------------------------------------+ |
|  |  [Play/Pause] [Seek Bar: 00:14 / 00:45] [0.5x Speed]|                                            |
|  +----------------------------------------------------+                                            |
+----------------------------------------------------------------------------------------------------+
```

#### Color Palette (WCAG Compliant Light Mode)
- **Background Canvas**: `#FFFFFF` (Pure White) and `#F8FAFC` (Slate Tint)
- **Cards & Surfaces**: `#FFFFFF` with `#E2E8F0` border strokes
- **Primary Typography**: `#0F172A` (Slate 900, optimal reading contrast)
- **Secondary Typography**: `#475569` (Slate 600)
- **High Severity & Alert**: `#E11D48` (Rose Red, badge background `#FFE4E6`)
- **Medium Severity**: `#D97706` (Amber, badge background `#FEF3C7`)
- **Low Severity**: `#059669` (Emerald Green, badge background `#D1FAE5`)
- **Interactive Accents**: `#2563EB` (Royal Blue)

---

### 3.3 Structure of Web APIs (FastAPI REST Specification)

| Method | Endpoint | Request Payload | Response Schema | Description |
|:---:|:---|:---|:---|:---|
| `GET` | `/health` | None | `{"status": "ok", "ai_active": bool, "engine": str}` | System health, CUDA status, and model readiness check |
| `POST` | `/detect/image` | `multipart/form-data`<br>• `file`: Binary image<br>• `confidence`: Float ($0.1$ to $0.9$) | `ImageAnalysisResponse` (BBoxes, areas, severities, risk scores, Base64 JPEG) | Synchronous deep learning single-image defect analysis |
| `POST` | `/detect/video` | `multipart/form-data`<br>• `file`: Binary video<br>• `confidence`: Float<br>• `slow_motion`: Boolean | `VideoAnalysisResponse` (Job ID, unique defects, processed video URL, FPS) | Video processing with ByteTrack tracking and H.264 output |
| `GET` | `/detections` | Query: `limit`, `severity` | `List[DetectionRecord]` | Paginated query of all stored historical detections |
| `GET` | `/overview/kpis` | None | `{"total_potholes": int, "high_risk": int, "roads_monitored": int}` | Aggregated metrics for high-level dashboard cards |
| `GET` | `/analytics/summary` | None | Breakdown by severity, risk distribution, trends | Statistical distributions for visualization charts |
| `GET` | `/api/outputs/{file}` | Path param: `filename` | Binary streaming (`video/mp4` or `image/jpeg`) | Static file streaming with partial byte-range support |

---

## 4. Detailed Design: Algorithms, Pseudocode & Mathematical Models

### 4.1 Algorithm 1: Dual-Stage ByteTrack Video Tracking with Spatial Memory

```text
ALGORITHM: ByteTrackRoadDefectTracking
INPUT:
    V: Video Stream containing N frames
    M: Fine-Tuned YOLO11m Vision Model
    conf_high: Primary association threshold (0.18)
    conf_low: Secondary association threshold (0.08)
    iou_thresh: Hungarian matching threshold (0.45)
    max_memory: Fallback re-identification frame window (15)

OUTPUT:
    tracked_potholes: Registry of unique defects with persistent IDs and telemetry

BEGIN
    Initialize KalmanTracker T
    Initialize active_recent_tracks = {}
    Initialize tracked_potholes = {}
    Initialize frame_idx = 0

    FOR EACH frame F IN V DO
        frame_idx = frame_idx + 1
        raw_detections = M.predict(F, imgsz=800)
        
        // Filter out extreme vertical curb artifacts
        valid_detections = []
        FOR EACH box b IN raw_detections DO
            IF (b.height / max(b.width, 1.0)) <= 3.2 THEN
                valid_detections.append(b)
            END IF
        END FOR

        D_high = [b FOR b IN valid_detections IF b.conf >= conf_high]
        D_low  = [b FOR b IN valid_detections IF conf_low <= b.conf < conf_high]

        // Predict new locations of existing tracks via Kalman Filter
        predicted_tracks = T.predict()

        // Stage 1: Hungarian Matching on High-Confidence Detections
        (matched_tracks_1, unmatched_tracks_1, unmatched_D_high) = 
            HungarianMatch(predicted_tracks, D_high, iou_thresh)

        // Stage 2: Second Hungarian Matching on Low-Confidence Detections
        (matched_tracks_2, unmatched_tracks_2, _) = 
            HungarianMatch(unmatched_tracks_1, D_low, iou_thresh)

        // Update matched tracks
        FOR EACH (t, d) IN (matched_tracks_1 UNION matched_tracks_2) DO
            t.update(d)
            active_recent_tracks[t.id] = (d.bbox, frame_idx)
            UpdatePotholeTelemetry(tracked_potholes, t.id, d, frame_idx)
        END FOR

        // Fallback Spatial IoU for unmatched high-confidence detections
        FOR EACH d IN unmatched_D_high DO
            best_iou = 0.0
            best_id = NULL
            FOR EACH (prev_id, (prev_bbox, last_seen)) IN active_recent_tracks DO
                IF (frame_idx - last_seen) <= max_memory THEN
                    iou = CalculateIoU(d.bbox, prev_bbox)
                    IF iou > best_iou THEN
                        best_iou = iou
                        best_id = prev_id
                    END IF
                END IF
            END FOR

            IF best_iou >= 0.25 AND best_id IS NOT NULL THEN
                active_recent_tracks[best_id] = (d.bbox, frame_idx)
                UpdatePotholeTelemetry(tracked_potholes, best_id, d, frame_idx)
            ELSE
                new_id = T.init_new_track(d)
                active_recent_tracks[new_id] = (d.bbox, frame_idx)
                CreatePotholeTelemetry(tracked_potholes, new_id, d, frame_idx)
            END IF
        END FOR

        RenderHUDOverlays(F, active_recent_tracks)
        WriteStreamFrame(F)
    END FOR
    RETURN tracked_potholes
END
```

---

### 4.2 Mathematical Formulations

#### 1. Pixel Area Formulation
Given detection bounding box coordinates $[x_1, y_1, x_2, y_2]$:
$$w = x_2 - x_1, \quad h = y_2 - y_1$$
$$\text{Area } A = w \times h \quad (\text{pixels}^2)$$

#### 2. Deterministic Severity Classification Function
$$\text{Severity}(A, c) = \begin{cases} 
\text{High}, & \text{if } (A \ge 5500 \land c \ge 0.65) \lor (A \ge 3000 \land c \ge 0.80) \\
\text{Medium}, & \text{if } (A \ge 1200 \land c \ge 0.50) \lor (A \ge 800 \land c \ge 0.65) \\
\text{Low}, & \text{otherwise}
\end{cases}$$

#### 3. Multi-Factor Composite Risk Score Formulation ($R$)
Risk score maps onto a scale of $0$ to $100$:

$$\text{Base Score} = \begin{cases} 
75, & \text{Severity} = \text{High} \\ 
50, & \text{Severity} = \text{Medium} \\ 
24, & \text{Severity} = \text{Low} 
\end{cases}$$

$$\text{Confidence Bonus} = c \times 15, \quad c \in [0, 1]$$

$$\text{Area Scaler Bonus} = \min\left(\frac{A}{3000}, 10\right)$$

$$R = \min\left(100, \left\lfloor \text{Base Score} + \text{Confidence Bonus} + \text{Area Scaler Bonus} \right\rfloor\right)$$

#### 4. Maintenance Priority Categorization
$$\text{Priority}(R) = \begin{cases}
\text{High Priority (Immediate Repair)}, & R \ge 70 \\
\text{Medium Priority (Scheduled Maintenance)}, & 40 \le R < 70 \\
\text{Low Priority (Routine Monitoring)}, & R < 40
\end{cases}$$

#### 5. Frame Kinematics & Video Seeking Timestamps
$$\text{Output FPS } (\text{FPS}_{\text{out}}) = \begin{cases}
\max(10.0, \text{round}(\text{FPS}_{\text{in}} \times 0.5, 2)), & \text{if slow\_motion} = \text{true} \\
\text{round}(\text{FPS}_{\text{in}}, 2), & \text{otherwise}
\end{cases}$$

$$\text{Timestamp } t_{\text{seek}}(k) = \max\left(0, \frac{k - 1}{\text{FPS}_{\text{out}}}\right) \quad (\text{seconds for target frame } k)$$

---

## 5. Tools Catalog & LaTeX Project Report Template

### 5.1 Tools Catalog

- **UML & Architecture Design**: Mermaid.js, Draw.io, StarUML, Lucidchart
- **UI/UX Design**: Figma, Tailwind CSS Design Tokens
- **Integrated Development Environments (IDEs)**: Visual Studio Code, Cursor
- **Deep Learning Frameworks**: PyTorch 2.11, Ultralytics YOLO 8.4, CUDA 12.8
- **Media & Computer Vision Toolchain**: OpenCV (Python), FFmpeg (`libx264`)
- **Backend & Web Server**: Python 3.11, FastAPI, Uvicorn ASGI
- **Frontend Stack**: Node.js, Vite, React 18, TypeScript, Axios, Recharts, Lucide React
- **Cloud & GPU Infrastructure**: Kaggle GPU Cluster (NVIDIA Tesla T4 15GB)

---

### 5.2 LaTeX Project Report Template

Save this template as `report.tex` and compile using `pdflatex` or Overleaf:

```latex
\documentclass[12pt,a4paper]{report}
\usepackage[utf8]{inputenc}
\usepackage{geometry}
\geometry{a4paper, margin=1in}
\usepackage{amsmath, amssymb}
\usepackage{graphicx}
\usepackage{booktabs}
\usepackage{hyperref}
\usepackage{tikz}
\usepackage{algorithm}
\usepackage{algpseudocode}

\title{\textbf{ROADVISION AI: Autonomous Pothole Detection, Multi-Object Tracking, and Road Risk Telemetry System}}
\author{\textbf{Department of Computer Science and Engineering}}
\date{\today}

\begin{document}

\maketitle

\begin{abstract}
Degraded road surfaces present substantial hazards to vehicular safety, municipal infrastructure, and transport economics. This project presents ROADVISION AI, an end-to-end computer vision and telemetry platform that identifies, tracks, and scores pothole severity in real time. Leveraging an optimized Ultralytics YOLO11m architecture trained on 1,263 images, the model achieves an independent test accuracy of 80.32\% mAP@50 with 83.01\% precision. Video streams are analyzed using a dual-stage ByteTrack algorithm that eliminates double-counting and provides frame-accurate defect seeking.
\end{abstract}

\tableofcontents

\chapter{Introduction \& Literature Review}
\section{Background}
Manual visual road inspection is labor-intensive, hazardous, and infrequent. Automated deep-learning monitoring provides repeatable, objective pavement surveys.

\section{Problem Statement}
Real-time dashcam footage exhibits significant motion blur, camera vibration, and varying illumination, causing naive detectors to drop or double-count defects.

\chapter{System Requirements}
\section{Functional Requirements}
\begin{itemize}
    \item \textbf{FR-01:} Multi-scale road image pothole inference.
    \item \textbf{FR-02:} Video frame ingestion and ByteTrack ID association.
    \item \textbf{FR-03:} Composite risk scoring ($0$--$100$) and severity ranking.
\end{itemize}

\section{Non-Functional Requirements}
\begin{itemize}
    \item \textbf{NFR-01:} Latency $< 35$\,ms per frame ($\ge 30$\,FPS on NVIDIA GPU).
    \item \textbf{NFR-02:} Independent test accuracy $\ge 80$\% mAP@50.
\end{itemize}

\chapter{Mathematical Models \& System Design}
\section{Risk Telemetry Formulation}
The composite risk score $R$ is formulated as:
\begin{equation}
    R = \min\left(100, \left\lfloor \text{Base} + c \cdot 15 + \min\left(\frac{A}{3000}, 10\right) \right\rfloor\right)
\end{equation}
where $c \in [0, 1]$ represents detection confidence and $A$ denotes bounding box pixel area.

\chapter{Experimental Results}
\begin{table}[h]
\centering
\caption{Independent Test Benchmark on 185 Images / 713 Pothole Instances}
\begin{tabular}{lcccc}
\toprule
\textbf{Model Architecture} & \textbf{Precision} & \textbf{Recall} & \textbf{mAP@50} & \textbf{mAP@50-95} \\
\midrule
YOLO11m (Final Run) & \textbf{83.01\%} & \textbf{69.20\%} & \textbf{80.32\%} & \textbf{48.72\%} \\
\bottomrule
\end{tabular}
\end{table}

\chapter{Conclusion}
ROADVISION AI provides a complete, scalable solution for automated municipal road maintenance prioritization.

\end{document}
```

---

## 6. Module Implementation, Code Mapping & Integration Verification

### 6.1 Source Code Architecture Mapping

| Module Name | Physical File Location | Functional Scope |
|---|---|---|
| **API Server & Engine** | [`backend/main.py`](file:///d:/Pothole/backend/main.py) | FastAPI routes, model loader, ByteTrack loop, HUD renderer |
| **Tracking Hyperparameters** | [`backend/pothole_bytetrack.yaml`](file:///d:/Pothole/backend/pothole_bytetrack.yaml) | ByteTrack thresholds (`track_high_thresh: 0.18`, buffer 45) |
| **Active Vision Weights** | [`backend/weights/pothole_best.pt`](file:///d:/Pothole/backend/weights/pothole_best.pt) | Fine-tuned YOLO11m weights (40.5 MB) |
| **Kaggle Training Pipeline**| [`pothole/pothole_training.ipynb`](file:///d:/Pothole/pothole/pothole_training.ipynb) | Complete 80-epoch training notebook with evaluation |
| **Standalone Counter** | [`pothole/Count_file.py`](file:///d:/Pothole/pothole/Count_file.py) | Independent OpenCV + ByteTrack video test script |
| **Frontend UI Router** | [`frontend/src/App.tsx`](file:///d:/Pothole/frontend/src/App.tsx) | Page routing and layout shell |
| **Video Telemetry Dashboard**| [`frontend/src/pages/VideoAnalysis.tsx`](file:///d:/Pothole/frontend/src/pages/VideoAnalysis.tsx) | Video player, threshold slider, `#TRK` click-to-seek |
| **Image Analysis Page** | [`frontend/src/pages/Detection.tsx`](file:///d:/Pothole/frontend/src/pages/Detection.tsx) | Single/batch image defect inspector |
| **Road Monitoring Page** | [`frontend/src/pages/Monitoring.tsx`](file:///d:/Pothole/frontend/src/pages/Monitoring.tsx) | Segment hazard index cards and map interface |
| **Maintenance Dispatch** | [`frontend/src/pages/Maintenance.tsx`](file:///d:/Pothole/frontend/src/pages/Maintenance.tsx) | Work-order queues by severity priority |
| **API Client Layer** | [`frontend/src/services/api.ts`](file:///d:/Pothole/frontend/src/services/api.ts) | Centralized Axios service with demo fallback |

---

### 6.2 Independent Test Set Verification Results

```text
======================================================================
INDEPENDENT TEST EVALUATION (POTHOLE_V1/test: 185 Images, 713 Boxes)
======================================================================
Architecture:       Ultralytics YOLO11m (125 layers fused, 20.0M parameters)
Precision (P):      0.8301  (83.01%)
Recall (R):         0.6920  (69.20%)
mAP@50:             0.8032  (80.32%)
mAP@50-95:          0.4872  (48.72%)
Inference Speed:    28.7 ms per image (~35 FPS on Tesla T4 GPU)
```

---

*ROADVISION AI Engineering System Documentation — Final Year Engineering Project*
