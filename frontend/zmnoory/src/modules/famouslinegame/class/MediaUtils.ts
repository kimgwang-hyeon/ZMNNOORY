import type { Ref } from "vue";


export class MediaUtils{


    /**
     * 미디어를 
     * 
     * @param constraints 
     * @param ref_video 
     * @returns 
     */
    static async getUserMedia(constraints: MediaStreamConstraints, video?: HTMLVideoElement | null): Promise<MediaStream> {
        try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (video) {
            video.srcObject = stream;
        }
        return stream;
        } catch (error) {
        console.error('Error accessing media devices.', error);
        throw error;
        }
    }
    
    static stopMediaStream(stream: MediaStream): void {
        stream.getTracks().forEach(track => track.stop());
    }

}