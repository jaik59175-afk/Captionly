// export.js

async function initFFmpeg(onProgress) {
    if (window.ffmpegInstance) return window.ffmpegInstance;
    
    // Support both UMD and other global exports
    const { FFmpeg } = window.FFmpegWASM || window.FFmpeg || {};
    if (!FFmpeg) {
        throw new Error("FFmpeg is not available. Please include FFmpeg WASM scripts.");
    }

    const ffmpeg = new FFmpeg();
    
    ffmpeg.on('progress', ({ progress, time }) => {
        if (onProgress) onProgress(progress);
    });

    // We can assume core scripts are loaded or provided by unpkg
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
    await ffmpeg.load({
        coreURL: `${baseURL}/ffmpeg-core.js`,
        wasmURL: `${baseURL}/ffmpeg-core.wasm`,
    });
    
    window.ffmpegInstance = ffmpeg;
    return ffmpeg;
}

async function exportVideo(videoFile, captionChunks, style, onProgress) {
    return new Promise((resolve, reject) => {
        if (onProgress) onProgress(0);

        const video = document.createElement('video');
        video.src = URL.createObjectURL(videoFile);
        video.muted = true;
        video.crossOrigin = 'anonymous';
        video.playsInline = true;

        video.onloadedmetadata = () => {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');

            // Capture the canvas stream at 30 fps
            const stream = canvas.captureStream(30); 
            
            // Fallback to webm if vp9 not supported
            const mimeType = MediaRecorder.isTypeSupported('video/webm; codecs=vp9') 
                ? 'video/webm; codecs=vp9' 
                : 'video/webm';
                
            const recorder = new MediaRecorder(stream, { mimeType });
            const chunks = [];

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunks.push(e.data);
            };

            recorder.onstop = async () => {
                try {
                    const recordedBlob = new Blob(chunks, { type: 'video/webm' });
                    
                    // Reporting 50% complete (rendering done, muxing begins)
                    if (onProgress) onProgress(0.5);

                    const ff = await initFFmpeg((p) => {
                        // Map FFmpeg progress (0-1) to the 50%-100% range
                        if (onProgress) onProgress(0.5 + (p * 0.5));
                    });
                    
                    const { fetchFile } = window.FFmpegUtil || {};
                    const fetchFileFn = fetchFile || (async (f) => new Uint8Array(await f.arrayBuffer()));

                    // Load files into FFmpeg VFS
                    await ff.writeFile('original.mp4', await fetchFileFn(videoFile));
                    await ff.writeFile('recorded.webm', await fetchFileFn(recordedBlob));
                    
                    // Mux original audio with the new video containing burnt-in captions
                    await ff.exec([
                        '-i', 'recorded.webm',
                        '-i', 'original.mp4',
                        '-c:v', 'copy',
                        '-c:a', 'aac',
                        '-map', '0:v:0',
                        '-map', '1:a:0?',
                        '-shortest',
                        'output.mp4'
                    ]);
                    
                    const outData = await ff.readFile('output.mp4');
                    const outBlob = new Blob([outData.buffer], { type: 'video/mp4' });
                    
                    resolve(outBlob);
                } catch (err) {
                    reject(err);
                } finally {
                    URL.revokeObjectURL(video.src);
                }
            };

            let isPlaying = false;
            let frameId;

            const drawFrame = () => {
                if (!isPlaying) return;
                
                // Draw video frame to canvas
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                
                const currentTime = video.currentTime;
                // Find active caption
                const activeCaption = captionChunks.find(c => currentTime >= c.start && currentTime <= c.end);
                
                if (activeCaption && typeof window.drawCaption === 'function') {
                    // Call the drawCaption function from captions.js
                    window.drawCaption(ctx, canvas, activeCaption, style);
                }
                
                frameId = requestAnimationFrame(drawFrame);
            };

            video.onplay = () => {
                isPlaying = true;
                recorder.start();
                drawFrame();
            };

            video.onended = () => {
                isPlaying = false;
                cancelAnimationFrame(frameId);
                recorder.stop();
            };

            video.onerror = (e) => reject(new Error("Video playback encountered an error."));

            // Play the video to begin rendering onto the canvas
            video.play().catch(reject);
        };

        video.onerror = (e) => reject(new Error("Error loading video file metadata."));
    });
}

window.initFFmpeg = initFFmpeg;
window.exportVideo = exportVideo;
