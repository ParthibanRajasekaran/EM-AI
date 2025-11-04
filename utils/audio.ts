// Fix: Added full content for audio utility functions used across components.
import { Blob } from '@google/genai';

/**
 * Encodes an array of bytes into a Base64 string.
 * This is a vanilla JS implementation for environments where Buffer is not available.
 * @param {Uint8Array} bytes The byte array to encode.
 * @returns {string} The Base64 encoded string.
 */
export function encode(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

/**
 * Decodes a Base64 string into an array of bytes.
 * This is a vanilla JS implementation for environments where Buffer is not available.
 * @param {string} base64 The Base64 string to decode.
 * @returns {Uint8Array} The decoded byte array.
 */
export function decode(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

/**
 * Decodes raw PCM audio data into an AudioBuffer for playback.
 * The Gemini Live API sends raw audio data, not a standard file format.
 * @param {Uint8Array} data Raw PCM audio data.
 * @param {AudioContext} ctx The AudioContext to use for creating the buffer.
 * @param {number} sampleRate The sample rate of the audio.
 * @param {number} numChannels The number of audio channels.
 * @returns {Promise<AudioBuffer>} An AudioBuffer that can be played.
 */
export async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
}

/**
 * Creates a PCM audio blob in the format expected by the Gemini Live API.
 * @param {Float32Array} data The raw audio data from the microphone.
 * @returns {Blob} An object containing the base64 encoded data and MIME type.
 */
export function createPcmBlob(data: Float32Array): Blob {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
        int16[i] = data[i] * 32768;
    }
    return {
        data: encode(new Uint8Array(int16.buffer)),
        mimeType: 'audio/pcm;rate=16000',
    };
}

/**
 * Converts a Blob object to a Base64 encoded string.
 * @param {globalThis.Blob} blob The blob to convert.
 * @returns {Promise<string>} A promise that resolves with the Base64 string (without the data URL prefix).
 */
export const blobToBase64 = (blob: globalThis.Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64data = reader.result as string;
            // remove data:mime/type;base64, prefix
            resolve(base64data.split(',')[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};
