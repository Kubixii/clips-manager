# Clips Manager

A self-hosted web application for managing local video clips and performing video transformations such as trimming and compression.

Originally created to simplify the management of video captures from PlayStation 5, the project evolved into a more flexible media management and processing tool with background jobs, progress tracking and persistent metadata.

## Features

### Media Library

- Automatically detects new video files added to monitored directories.
- Synchronizes existing files when the backend starts.
- Detects file removal and updates the library accordingly.
- Supports MP4, MOV, MKV, WEBM, AVI and M4V formats.
- Generates SHA-256 hashes to identify files and prevent duplicate entries.
- Extracts video metadata, including duration and file size.
- Generates video thumbnails using FFmpeg.

### Video Editing

- Built-in video preview.
- Interactive timeline with playback position and adjustable start/end markers.
- Configurable trimming range.
- Video compression with a configurable target file size.
- Separate output directories for trimmed and compressed videos.

### Background Job Processing

Video transformations are executed independently of the frontend.

- Transformation requests are stored as jobs before execution.
- Jobs can be explicitly started from the application.
- FFmpeg runs as a separate child process.
- Supports queued, in-progress, finished and canceled job states.
- Processing progress and estimated completion time are extracted from FFmpeg output.
- Progress updates are streamed to the frontend using Server-Sent Events (SSE).
- Job progress is appended to individual log files.
- An active transformation continues running when the frontend disconnects.
- Progress can be monitored again after reopening the application.
- Queued and running jobs can be canceled.

### Extensible Processing Architecture

Video transformations are implemented using separate processing handlers.

Currently supported operations:

- **Trim** – extracts a selected video segment using FFmpeg stream copy, avoiding video re-encoding.
- **Compress** – re-encodes video using H.264 and audio using AAC, calculating a target bitrate based on the requested output size.

The processing architecture is structured to make adding further transformation types easier.

## Tech Stack

| Area             | Technologies                   |
| ---------------- | ------------------------------ |
| Frontend         | Angular 21, TypeScript, RxJS   |
| Frontend state   | Angular Signals                |
| Backend          | Node.js, Express 5, TypeScript |
| Data storage     | LowDB (JSON-based storage)     |
| File monitoring  | Chokidar                       |
| Video processing | FFmpeg, FFprobe                |
| Communication    | REST API, Server-Sent Events   |
| Infrastructure   | Docker, Docker Compose, Nginx  |

## Architecture

The application consists of three main parts:

### Frontend

An Angular application responsible for browsing the media library, previewing videos, configuring transformations and monitoring background jobs.

It uses Angular Signals for reactive UI state management, Reactive Forms for transformation settings and RxJS for API communication and event streams.

### Backend

A Node.js application built with Express.

Its responsibilities include:

- Monitoring media directories and synchronizing the library.
- Extracting and storing media metadata.
- Managing transformation jobs.
- Executing FFmpeg processes.
- Streaming processing progress to connected clients.
- Persisting job statuses and processing logs.

The backend uses a custom endpoint registration mechanism with typed request parameters, request bodies and response structures.

Endpoint definitions are also used to generate corresponding frontend route constants.

### Shared Types

The `shared/` directory contains TypeScript interfaces and API contracts used by both frontend and backend, keeping the data structures consistent across the application.

## Data Storage

The application uses LowDB to persist data in JSON files.

Two separate databases are maintained:

| File                     | Purpose                                     |
| ------------------------ | ------------------------------------------- |
| `database/database.json` | Media library and clip metadata             |
| `database/jobs.json`     | Transformation job definitions and statuses |

Individual processing logs are stored separately:

```text
backend/
├── clips/
│   ├── original video files
│   ├── trimmed/
│   └── compressed/
└── database/
    ├── database.json
    ├── jobs.json
    └── jobs/
        └── job.<uuid>.log
```

The media and database directories should be persisted when running the application in Docker.

## How It Works

1. Video files are placed in the monitored media directory.
2. The backend detects new files, extracts their metadata and adds them to the library.
3. The user selects a video and configures a transformation.
4. The transformation request is stored as a queued job.
5. The user starts the job from the application.
6. The backend launches the appropriate FFmpeg process.
7. Progress updates are recorded in a job-specific log and streamed to the frontend through SSE.
8. The processed file is saved in the corresponding output directory and automatically added to the media library.

Since processing is handled by the backend, closing the frontend does not interrupt an active transformation.

## Running Locally

### Requirements

- Node.js compatible with the project dependencies.
- npm.
- FFmpeg and FFprobe available in the system PATH.

### Backend

```bash
cd backend
npm install
npm start
```

The backend uses the `PORT` environment variable. The default port is `8000`.

When started outside Docker, the backend also generates the frontend endpoint definitions.

### Frontend

In a separate terminal:

```bash
cd frontend
npm install
npm start
```

The Angular development server starts using the Angular CLI configuration.

Make sure the frontend API base URL matches the backend address.

## Docker

The repository includes separate Dockerfiles for the backend and frontend:

- The backend image installs FFmpeg and runs the Node.js application.
- The frontend image builds the Angular application and serves it using Nginx.

The application is intended to run as a self-hosted deployment with persistent media and database storage.

The Docker Compose configuration used for the personal deployment is environment-specific.

## Project Background

Clips Manager is the second iteration of a personal video processing tool.

The initial version focused on basic video trimming. During everyday use, additional requirements emerged, especially video compression and more flexible processing workflows.

This led to a redesign of the application, introducing automatic media library management, persistent background jobs, progress tracking and a more extensible processing architecture.

The current version is actively used in a self-hosted home server environment.

README generated with the help of generative AI
