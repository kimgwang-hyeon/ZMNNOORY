// [FILEPATH] src/modules/emojigame/class/MediaManager.ts
import type { Ref } from "vue";
import type { EmojiImageInfo, EmojiState } from "@/modules/emojigame/types/types";
import type { WebGLRenderer } from "three";

export class MediaManager{

    stream! : MediaStream
    _video! : HTMLVideoElement
    renderer : WebGLRenderer

    width : number = 500
    height : number = 400

    // 🎥 캔버스 (merge용)
    mediaRecorder! : MediaRecorder
    mergeCanvas :HTMLCanvasElement
    mergeCtx : CanvasRenderingContext2D
    recordedChunks :Blob[] = []

    constructor(width : number, height :  number, renderer : WebGLRenderer, video : HTMLVideoElement){
        this.width = width;
        this.height = height;
        this._video = video;
        this.renderer = renderer;
        this.mergeCanvas = document.createElement('canvas')
        this.mergeCanvas.width = this.width
        this.mergeCanvas.height = this.height
        this.mergeCtx = this.mergeCanvas.getContext('2d')!
        
    }

    async initializeMedia(){
        this.stream = await navigator.mediaDevices.getUserMedia({
            video: { width: this.width, height: this.height },  //790
            audio: true,
            }
        )
    }

    update(){
        if (this._video) 
        this.mergeCtx.drawImage(this._video, 0, 0, this.mergeCanvas.width, this.mergeCanvas.height)
        this.mergeCtx.drawImage(this.renderer.domElement, 0, 0, this.mergeCanvas.width, this.mergeCanvas.height)
    }

    stop(){
        this.stopRecording();
        this.dispose();
        if (this._video) {
            this._video.srcObject = null;
            this._video.pause();
            this._video.src = "";
        }
    }

    dispose(){
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop())
        }
    }


    cropImage(temp_state_emoji : EmojiState, repeatCount : number) : EmojiImageInfo{
        let video : HTMLVideoElement = this._video;
        
        if(video == null){
            console.log("멸망");
        }

        // console.log( video.videoHeight + " " + video.videoWidth)
        const temp_canvas = document.createElement('canvas')
        temp_canvas.height = video.videoHeight
        temp_canvas.width = video.videoWidth

        const ctx = temp_canvas.getContext('2d')!
        if(!ctx){
            console.error("2d context가 없다 아이가")
            return {
            image : '',
            imageName : ''
            }
        }
    
        //console.log(temp_state_emoji.emojiStr  + " 캡처 완료!!")
        ctx.drawImage(video, 0,0, temp_canvas.width, temp_canvas.height)
        const base64Data = temp_canvas.toDataURL('image/png');

        // console.log("이미지 ", base64Data)

        // const blob = this.base64ToBlob(base64Data); 
        // const bytes = blob.size;
        // const kb = (bytes / 1024).toFixed(2);   // KB로 변환 → 약 375.08 KB
        // const mb = (bytes / 1024 / 1024).toFixed(2);  // MB로 변환 → 약 0.37 MB
        // console.log("🎯 정확한 Blob 크기:", blob.size, "bytes ", kb, "kb ",mb,"mb ");

        return {
            image :  base64Data,
            imageName : temp_state_emoji.emojiStr + repeatCount
        }
    }

    base64ToBlob(base64Data: string, contentType = 'image/png') : Blob {
        const byteCharacters = atob(base64Data.split(',')[1]);
        const byteArrays = [];

        for (let i = 0; i < byteCharacters.length; i += 512) {
            const slice = byteCharacters.slice(i, i + 512);

            const byteNumbers = new Array(slice.length);
            for (let j = 0; j < slice.length; j++) {
                byteNumbers[j] = slice.charCodeAt(j);
            }

            byteArrays.push(new Uint8Array(byteNumbers));
        }

        return new Blob(byteArrays, { type: contentType });
    }



    
    startRecording(frameRate : number, ref_recordedVideoURL : Ref) {
        this.recordedChunks = []

        const videoStream = this.mergeCanvas.captureStream(frameRate) // FPS 설정
        const audioTracks = this.stream?.getAudioTracks() || []
        for(const track of audioTracks){
        videoStream.addTrack(track)
        }

        this.mediaRecorder = new MediaRecorder(videoStream, { mimeType: 'video/webm' })
        
        this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.recordedChunks.push(e.data)
        }

        this.mediaRecorder.onstop = () => {
            const blob = new Blob(this.recordedChunks, { type: 'video/webm' })
            ref_recordedVideoURL.value = URL.createObjectURL(blob)
        }

        this.mediaRecorder.start() 
    }




    stopRecording(){
        if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
            this.mediaRecorder.stop()
        }
    }


}