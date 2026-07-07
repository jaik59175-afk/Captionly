// app.js

document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const uploadInput = document.getElementById('upload-input') || document.querySelector('input[type="file"]');
    const processButton = document.getElementById('process-button') || document.querySelector('button');
    const appContainer = document.getElementById('app') || document.body;
    
    let currentVideoFile = null;

    // Default Style Configuration
    const captionStyle = {
        font: 'bold 48px Arial',
        color: '#FFFFFF',
        strokeColor: '#000000',
        strokeWidth: 4,
        textAlign: 'center',
        position: 'bottom',
        marginBottom: 50
    };

    // 1. Handle File Upload Event
    if (uploadInput) {
        uploadInput.addEventListener('change', (e) => {
            const files = e.target.files;
            if (files && files.length > 0) {
                currentVideoFile = files[0];
                if (processButton) {
                    processButton.disabled = false;
                }
            }
        });
    }

    // 2. Main Application Flow
    if (processButton) {
        processButton.addEventListener('click', async () => {
            if (!currentVideoFile) {
                alert("Please select a video file first.");
                return;
            }

            // Manage processing state
            processButton.disabled = true;

            // 3. Create progress UI dynamically
            const existingProgress = document.getElementById('dynamic-progress-container');
            if (existingProgress) existingProgress.remove();

            const progressContainer = document.createElement('div');
            progressContainer.id = 'dynamic-progress-container';
            progressContainer.style.marginTop = '20px';
            progressContainer.style.padding = '15px';
            progressContainer.style.backgroundColor = '#f9f9f9';
            progressContainer.style.border = '1px solid #ddd';
            progressContainer.style.borderRadius = '8px';
            progressContainer.style.fontFamily = 'sans-serif';

            const progressLabel = document.createElement('p');
            progressLabel.innerText = 'Initializing...';
            progressLabel.style.fontWeight = 'bold';
            progressLabel.style.marginBottom = '10px';
            progressLabel.style.color = '#333';

            const progressBar = document.createElement('progress');
            progressBar.max = 100;
            progressBar.value = 0;
            progressBar.style.width = '100%';
            progressBar.style.height = '20px';

            progressContainer.appendChild(progressLabel);
            progressContainer.appendChild(progressBar);
            
            // Append to DOM
            const resultContainer = document.getElementById('result-container');
            if (resultContainer) {
                resultContainer.innerHTML = ''; 
                resultContainer.appendChild(progressContainer);
            } else {
                appContainer.appendChild(progressContainer);
            }

            try {
                // 4. Call Transcription
                progressLabel.innerText = 'Step 1/2: Transcribing video...';
                
                if (typeof window.transcribeVideo !== 'function') {
                    throw new Error("transcribeVideo function is not defined. Ensure transcribe.js is loaded.");
                }

                // transcribeVideo is expected to return a Promise resolving to caption chunks
                const captionChunks = await window.transcribeVideo(currentVideoFile, (progress) => {
                    // map transcription progress (0-1) to 0-40% of total
                    progressBar.value = progress * 40;
                });

                // 5. Call Export
                progressLabel.innerText = 'Step 2/2: Exporting video with burnt-in captions (this may take a while)...';
                progressBar.value = 40;

                if (typeof window.exportVideo !== 'function') {
                    throw new Error("exportVideo function is not defined. Ensure export.js is loaded.");
                }

                // exportVideo is expected to return a Promise resolving to an MP4 Blob
                const finalVideoBlob = await window.exportVideo(currentVideoFile, captionChunks, captionStyle, (progress) => {
                    // map export progress (0-1) to 40-100% of total
                    progressBar.value = 40 + (progress * 60);
                });

                // 6. Complete and set Download Link
                progressLabel.innerText = 'Processing complete! Your video is ready.';
                progressBar.value = 100;

                const downloadUrl = URL.createObjectURL(finalVideoBlob);
                const downloadLink = document.createElement('a');
                downloadLink.href = downloadUrl;
                downloadLink.download = `captioned_${currentVideoFile.name}`;
                downloadLink.innerText = 'Download Captioned Video';
                downloadLink.style.display = 'inline-block';
                downloadLink.style.marginTop = '15px';
                downloadLink.style.padding = '10px 20px';
                downloadLink.style.backgroundColor = '#4CAF50';
                downloadLink.style.color = '#FFFFFF';
                downloadLink.style.textDecoration = 'none';
                downloadLink.style.borderRadius = '5px';
                downloadLink.style.fontWeight = 'bold';
                
                progressContainer.appendChild(downloadLink);

            } catch (error) {
                console.error("Captionly processing error:", error);
                progressLabel.innerText = `Error: ${error.message}`;
                progressLabel.style.color = 'red';
            } finally {
                // Re-enable the process button
                processButton.disabled = false;
            }
        });
    } else {
        console.warn("Process button not found. Make sure an element with id 'process-button' or a <button> exists.");
    }
});
