import { pipeline } from '@huggingface/transformers';

let transcriber = null;

/**
 * Loads the Whisper transcription model.
 * @param {Function} onProgress - Callback function for download/loading progress.
 * @returns {Promise<Function>} The transcriber pipeline.
 */
export async function loadModel(onProgress) {
    if (!transcriber) {
        transcriber = await pipeline('automatic-speech-recognition', 'onnx-community/whisper-tiny', {
            progress_callback: onProgress
        });
    }
    return transcriber;
}

/**
 * Extracts and decodes audio data from a video file.
 * @param {File} videoFile - The video file object.
 * @returns {Promise<Float32Array>} Mono audio data sampled at 16kHz.
 */
export async function extractAudio(videoFile) {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
    const arrayBuffer = await videoFile.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    
    let audioData;
    // Whisper requires mono audio, so we mix down multiple channels if present
    if (audioBuffer.numberOfChannels > 1) {
        const channel1 = audioBuffer.getChannelData(0);
        const channel2 = audioBuffer.getChannelData(1);
        audioData = new Float32Array(channel1.length);
        for (let i = 0; i < channel1.length; i++) {
            audioData[i] = (channel1[i] + channel2[i]) / 2;
        }
    } else {
        audioData = audioBuffer.getChannelData(0);
    }
    
    return audioData;
}

/**
 * Transcribes audio data using the loaded model.
 * @param {Float32Array} audioData - The audio data to transcribe.
 * @param {string} language - The language of the audio (e.g., 'en').
 * @returns {Promise<Object>} Transcription result including timestamps.
 */
export async function transcribe(audioData, language = 'en') {
    if (!transcriber) {
        throw new Error('Model is not loaded. Call loadModel() first.');
    }
    
    const result = await transcriber(audioData, {
        language: language,
        return_timestamps: true,
        chunk_length_s: 30,
        stride_length_s: 5
    });
    
    return result;
}
