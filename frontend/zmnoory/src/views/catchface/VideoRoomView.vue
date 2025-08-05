<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import type { Ref } from 'vue';

interface Peer {
  id: string;
  pc: RTCPeerConnection;
  stream: MediaStream | null;
}

interface CandidateInfo{
  peerId: string;
  candidate: RTCIceCandidateInit;
}

/**
 * localVideo
 * 
 * 로컬 비디오 요소에 대한 참조, 나를 비추는 비디오임
 */
const localVideo: Ref<HTMLVideoElement | null> = ref(null);
/**
 * remoteVideos 
 * 
 * 원격 비디오 요소에 대한 참조 배열, 참가자들의 비디오임
 */
const remoteVideos: Ref<Array<{ id: string; ref: HTMLVideoElement | null }>> = ref([]);

/**
 * peers
 * 
 * 현재 연결된 피어들의 배열, 각 피어는 id, RTCPeerConnection, MediaStream을 포함함
 */
const peers: Ref<Peer[]> = ref([]);
const ws = ref<WebSocket | null>(null);
const localId = ref<string>('');
const roomCode = ref<string>('');
const isJoined = ref<boolean>(false);
const localStream = ref<MediaStream | null>(null);
const delayedOffers: Ref<Array<any>> = ref([]);
const pendingPeerConnections: Ref<string[]> = ref([]); // 추가: 대기 중인 피어 연결 큐

const candidates: CandidateInfo[] = [];
let remoteFlag : boolean = false;

const webSocketUrl = "ws://3.35.175.44:3000";
// TURN 서버 추가 (실제 TURN 서버 정보로 대체 필요)

let debugFlag = false;

const iceServers = [
  { urls: 'stun:stun.l.google.com:19302' },
  // 예시 TURN 서버 (운영 환경에서는 유효한 TURN 서버 사용)
  { urls: 'turn:3.35.175.44:3478?transport=udp', 
    username: 'turnuser', 
    credential: 'turnpassword' 
  }
];

onMounted(() => {
  if(debugFlag){
    initializeWebSocket();
  }else{
    ForDebug();
  }
});

async function ForDebug(){
  try{
    ws.value = new WebSocket(webSocketUrl);

    //메세지가 도착했을 때 호출함
    ws.value.onmessage = async (event) =>{
      const message = JSON.parse(event.data);
      console.log('Received message:', message);
      
      if(message.type === 'join-success'){
        isJoined.value = true;
        await initializeLocalStream();
      }

      else if(message.type == 'user-joined'){
        console.log("user Joined, my id is:", localId.value, "and peer id is:", message.id);
        await peerConnection(message.id);
      }

      //이게 오퍼를 던져야 한다는 게 아니라, 내가 오퍼를 받았다는 소리입니다.
      else if(message.type === 'offer'){
        console.log("Received offer:", message.offer);
        await answerConnection(message);
      }

      else if (message.type ==='answer'){
        console.log("Received answer : ", message.answer, "from peer id:", message.id, "and my id is:", localId.value);
        finishNegotiation(message);
      }

      else if(message.type === 'ice-candidate'){
        console.log("Received ICE candidate");
        await addIceCandidate(message);
      }
    }

    ws.value.onopen = () => {
      console.log('WebSocket connection established');
      localId.value = getLocalId();
      if(roomCode.value && ws.value?.readyState === WebSocket.OPEN){
        joinRoom();
      }
    };

  }catch(error){
    console.error('Error in forDebug:', error);
  }
}


async function peerConnection(messageId:string){
  remoteFlag = false;
  const peer = new RTCPeerConnection({ iceServers });
  console.log("Peer connection created:", peer);

  localStream.value?.getTracks().forEach(track => {
    console.log("Adding track to peer connection:", track);
    peer.addTrack(track, localStream.value!);
  });

  peer.ontrack = (event) => {
    console.log("[ontrack] 트랙 수신됨:", event.track.kind);
    const video = document.getElementById(`remote-${messageId}`) as HTMLVideoElement;
    if (video) {
      console.log("[ontrack] 비디오 요소 있음, srcObject 설정 시도");
      video.srcObject = event.streams[0];
      video.play().catch(err => {
        console.error("[ontrack] play() 에러:", err);
      });
    } else {
      console.warn("[ontrack] 비디오 요소 없음!");
    }
  };



  peer.onicecandidate = (e) =>{
    console.log('ICE Candidate:', e.candidate); // 디버깅

    ws.value?.send(JSON.stringify({
      type: 'ice-candidate',
      candidate: e.candidate,
      targetId: messageId,
      roomId: roomCode.value,
    }));
  }

  peer.oniceconnectionstatechange = () => {
    console.log('ICE state changed to:', peer.iceConnectionState);
  };

  peers.value.push({ id: messageId, pc: peer, stream: null });
  await makeOffer(messageId, peer);
}


async function makeOffer(peerId:string, peer : RTCPeerConnection){
  const offer = await peer.createOffer();
  console.log("Offer created:", offer);
  await peer.setLocalDescription(offer);
  console.log("Local description set:", peer.localDescription);
  console.log("i will send offer to server, room id is:", roomCode.value, "local id is:", localId.value);
  
  ws.value?.send(JSON.stringify({
    type: 'offer',
    offer: peer.localDescription,
    targetId: peerId,
    roomId: roomCode.value,
  }));
}

async function answerConnection(message : any){
  remoteFlag = false;
  const peer = new RTCPeerConnection({ iceServers });
  console.log("Peer connection created:", peer);

  localStream.value?.getTracks().forEach(track => {
    console.log("Adding track to peer connection:", track);
    peer.addTrack(track, localStream.value!);
  });


    peer.ontrack = (event) => {
    console.log("[ontrack] 트랙 수신됨:", event.track.kind);
    const video = document.getElementById(`remote-${message.id}`) as HTMLVideoElement;
    if (video) {
      console.log("[ontrack] 비디오 요소 있음, srcObject 설정 시도");
      video.srcObject = event.streams[0];
      video.play().catch(err => {
        console.error("[ontrack] play() 에러:", err);
      });
    } else {
      console.warn("[ontrack] 비디오 요소 없음!");
    }
  };


  peer.onicecandidate = (e) =>{
    console.log('ICE Candidate:', e.candidate); // 디버깅

    ws.value?.send(JSON.stringify({
      type: 'ice-candidate',
      candidate: e.candidate,
      targetId: message.id,
      roomId: message.roomId,
    }));
  }

  peer.oniceconnectionstatechange = () => {
    console.log('ICE state changed to:', peer.iceConnectionState);
  };

  peers.value.push({ id: message.id, pc: peer, stream: null });
  await makeAnswer(message, peer);
  console.log("Answer sent to server, room id is:", roomCode.value, "local id is:", localId.value);
}


async function makeAnswer(message : any ,peer:RTCPeerConnection){
  console.log("answer connection signaling state:", peer.signalingState);
  await peer.setRemoteDescription(message.offer);
  remoteFlag = true;
  console.log("is change state stable?", peer.signalingState);
  console.log("Remote description set:", peer.remoteDescription);

  const answer = await peer.createAnswer();
  await peer.setLocalDescription(answer);


  console.log("Answer created:", answer);
    //answer를 생성하고 로컬 디스크립션을 설정한 후, 시그널링 서버로 전송
  ws.value?.send(JSON.stringify({
    type: 'answer',
    answer,
    targetId: message.id,
    roomId: message.roomId,
  }));


}

async function finishNegotiation(message?: any) {
  for(let i=0; i<peers.value.length; i++){
    console.log("Negotiating peer connection:", peers.value[i]);
  }

  //내가 받은 peer 연결을 찾고, 그 연결의 signalingState가 stable이 아닐 때만 setRemoteDescription을 호출
  const peer = peers.value.find(p => p.id === message.id);

  console.log("finish negotiation calkled for peer:", message.id, "server stable :", peer?.pc.signalingState);

  if(peer?.pc.signalingState !== 'stable'){
    console.log("setting remote description when signalingState is not stable");
    await peer?.pc.setRemoteDescription(new RTCSessionDescription(message.answer));
    remoteFlag = true;
    console.log("finish signaling state :", peer?.pc.signalingState);
  }
  else{
    console.warn('Ignoring setRemoteDescription: Peer connection is in stable state');
  }
}

let isProcessingCandidates = false;

async function addIceCandidate(message : any){
  console.log("Adding ICE candidate for peer:", message.id, "candidate:", message.candidate);
  candidates.push({
    peerId: message.id,
    candidate: message.candidate
  });

  if(isProcessingCandidates) {
    console.log("Already processing candidates, skipping this one");
    return;
  }

  isProcessingCandidates = true;
  if(remoteFlag){
    console.log("Remote flag is true, adding ICE candidate to peer connection");
    const peer = peers.value.find(p => p.id === message.id);
    const filterCandidates = candidates.filter(c => c.peerId === message.id);
    
    if(peer == undefined || peer.pc.iceConnectionState === 'closed' || peer.pc.iceConnectionState === 'failed' ){
      console.warn("Peer connection not found or already closed for id:", message.id);
      isProcessingCandidates = false;
      return;
    }

    for (const candidateInfo of filterCandidates) {
      try{
      console.log("Adding candidate:", candidateInfo.candidate, "to peer:", candidateInfo.peerId);
      await peer?.pc.addIceCandidate(candidateInfo.candidate)
      }catch(e){
        console.error("Error adding ICE candidate:", e);
      }
    }

    candidates.length = 0;
    console.log("All candidates added for peer:", message.id);

  }else{
    console.log("Remote flag is false, waiting for remote connection to be established before adding ICE candidate");
  }
  isProcessingCandidates = false;
}

// async function handleIceCandidate(message: any) {
//   const peer = peers.value.find(p => p.id === message.id);
//   if (peer && message.candidate) {
//     try {
//       await peer.pc.addIceCandidate(new RTCIceCandidate(message.candidate));
//     } catch (e) {
//       console.error('Error adding ICE candidate:', e);
//     }
//   }
// }

/************************* */

async function initializeWebSocket() {
  try {
    // 시그널링 서버의 객체를 얻음
    ws.value = new WebSocket("ws://3.35.175.44:3000");
    //메세지가 새로 도착했을 때 마다 처리할 콜백 함수 등록
    ws.value.onmessage = async (event) => {
      const message = JSON.parse(event.data);
      console.log('Received message:', message);
      switch (message.type) {
        //새 사용자가 들어온 경우
        case 'user-joined':
          if (message.id !== localId.value) {
            if (localStream.value) {
              await createPeerConnection(message.id, localStream.value);
            } else {
              pendingPeerConnections.value.push(message.id); // 큐에 추가
            }
          }
          break;

        case 'user-left':
          handleUserLeft(message.id);
          break;

        case 'offer':
          if (message.targetId === localId.value) {
            if (localStream.value) {
              await handleOffer(message);
            } else {
              delayedOffers.value.push(message);
            }
          }
          break;

        case 'answer':
          if (message.targetId === localId.value) {
            await handleAnswer(message);
          }
          break;

        case 'ice-candidate':
          if (message.targetId === localId.value) {
            await handleIceCandidate(message);
          }
          break;

        //참가자 입장에서 방에 참여를 성공한 경우
        case 'join-success':
          isJoined.value = true;
          await initializeLocalStream();
          break;

        case 'join-failure':
          alert('Invalid room code. Please try again.');
          ws.value?.close();
          break;
      }
    };

    ws.value.onopen = () => {
      localId.value = getLocalId();
      if (roomCode.value && ws.value?.readyState === WebSocket.OPEN) {
        joinRoom();
      }
    };
  } catch (error) {
    console.error('WebSocket initialization error:', error);
  }
}

/************************** */
/**
 * initializeLocalStream
 * 로컬 스트림을 초기화하고, 비디오 요소에 연결함
 * 이 함수는 로컬 비디오 스트림을 초기화하고, 비디오 요소에 연결합니다.
 */
async function initializeLocalStream() {
  try {
    // 유연한 미디어 제약 조건으로 변경
    
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });

    localStream.value = stream;
    await nextTick();

    if (localVideo.value) {
      localVideo.value.srcObject = stream;
      localVideo.value.onplaying = () => {
        console.log('Local video is playing');
      };
      await localVideo.value.play().
      catch((error) => {
        console.error('Failed to play local video:', error);
      });
    } else {
      console.error('localVideo ref is not available after join');
    }


    // 대기 중인 오퍼와 피어 연결 처리
    processDelayedOffers();
    await Promise.all(
      pendingPeerConnections.value.map(peerId => createPeerConnection(peerId, localStream.value!))
    );
    pendingPeerConnections.value = [];
  } catch (error) {
    console.error('Local stream initialization error:', error);
  }
}

async function joinRoom() {
  console.log("i will join");
  if (!roomCode.value || ws.value?.readyState !== WebSocket.OPEN) {
    console.log("i am sorry, but room code is empty or websocket is not open");
    return;
  }
  console.log("joining room with code!")
  ws.value?.send(JSON.stringify({
    type: 'join',
    roomId: roomCode.value,
    id: localId.value,
  }));
}

async function createPeerConnection(peerId: string, localStream: MediaStream) {

  console.log("create peer connection!");
  const pc = new RTCPeerConnection({ iceServers });

  //로컬의 스트림을 피어 연결에 추가(그래야 상대는 내 영상 스트림을 받아서 볼 수 있다.)
  localStream.getTracks().forEach(track => {
    pc.addTrack(track, localStream);
  });

  //onTrack 이벤트는 ice 연결 후 원격 스트림이 추가될 때 호출된다.
  //handleOffer에서 addTrack한 상대방의 스트림을 이 때 받고 연결해서 비디오를 띄움
  //즉 아마 offer-answer로 연결되고 ice candidate가 교환된 후에 상대가 던진 비디오를 받게 될 것.
  pc.ontrack = (event) => {
    if (event.streams[0]) {
      if (!remoteVideos.value.find(v => v.id === peerId)) {
        remoteVideos.value.push({ id: peerId, ref: null });
      }
      const videoElement = document.getElementById(`remote-${peerId}`) as HTMLVideoElement;
      if (videoElement) {
        videoElement.srcObject = event.streams[0];
        videoElement.play().catch((error) => {
          console.error('Failed to play remote video:', error);
        });
      }
    }
  };

  // ICE Candidate 이벤트 핸들러, candidate가 생성될 때마다 시그널링 서버로 전송
pc.onicecandidate = (event) => {
  if (event.candidate && ws.value) {
    console.log('ICE Candidate:', event.candidate); // 디버깅
    ws.value.send(JSON.stringify({
      type: 'ice-candidate',
      candidate: event.candidate,
      targetId: peerId,
      roomId: roomCode.value,
    }));
  }
};

pc.oniceconnectionstatechange = () => {
  console.log('ICE Connection State:', pc.iceConnectionState); // 디버깅
  if (pc.iceConnectionState === 'failed') {
    console.error('ICE connection failed for peer:', peerId);
  }
};

  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'disconnected' || pc.connectionState === 'closed') {
      handleUserLeft(peerId);
    }
  };


  peers.value.push({ id: peerId, pc, stream: null });
  //offer를 생성하고 전송
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);  //이때 ice candidate를 탐색하고 생성함

  //offer를 시그널링 서버로 전송, ice candidate는 별도로 처리된다.
  ws.value?.send(JSON.stringify({ 
    type: 'offer',
    offer,
    targetId: peerId,
    roomId: roomCode.value,
  }));
}

//offer를 처리하는 함수
async function handleOffer(message: any) {
  const pc = new RTCPeerConnection({ iceServers });
  if (localStream.value) {
    localStream.value.getTracks().forEach(track => {
      pc.addTrack(track, localStream.value!);
    });
  } else {
    throw new Error('Local stream not available for handleOffer');
  }

  //onTrack 이벤트는 ice 연결 후 원격 스트림이 추가될 때 호출된다.
  //createPeerConnection에서 addTrack한 상대방의 스트림을 이 때 받고 연결해서 비디오를 띄움
  pc.ontrack = (event) => {
    if (event.streams[0]) {
      console.log('Remote stream received:', event.streams[0]);
      console.log('Track State:', event.track.readyState); // 디버깅
      console.log('connection State:', pc.connectionState); // 디버깅
      console.log('Signaling State:', pc.signalingState); // 디버깅
      console.log('iceConnection State:', pc.iceConnectionState); // 디버깅
      if (!remoteVideos.value.find(v => v.id === message.id)) {
        remoteVideos.value.push({ id: message.id, ref: null });
      }
      const videoElement = document.getElementById(`remote-${message.id}`) as HTMLVideoElement;
      if (videoElement) {
        videoElement.srcObject = event.streams[0];

         videoElement.onloadedmetadata = () => {
          console.log(`Remote video ${message.id} metadata loaded`);
          videoElement.play().catch((error) => {
              console.error('Failed to play remote video:', error);
            });
          console.log('Video metadata loaded');
        };

        // videoElement.play().catch((error) => {
        //   console.error('Failed to play remote video:', error);
        // });
        videoElement.oncanplay = () => {
          console.log(`Remote video ${message.id} is playing`);
        };

      }
    }
  };

  pc.onicecandidate = (event) => {
    console.log('ICE Candidate by participants:', event.candidate); // 디버깅
    if (event.candidate && ws.value) {
      ws.value.send(JSON.stringify({
        type: 'ice-candidate',
        candidate: event.candidate,
        targetId: message.id,
        roomId: message.roomId,
      }));
    }
  };

pc.oniceconnectionstatechange = () => {
  console.log("ICE Connection State in:", pc.iceConnectionState);
};

  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'disconnected' || pc.connectionState === 'closed') {
      handleUserLeft(message.id);
    }
  };

  peers.value.push({ id: message.id, pc, stream: null });

  
  //offer를 수신한 피어 연결에 대한 remoteDescription을 설정
  await pc.setRemoteDescription(new RTCSessionDescription(message.offer));
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);

  //answer를 생성하고 로컬 디스크립션을 설정한 후, 시그널링 서버로 전송
  ws.value?.send(JSON.stringify({
    type: 'answer',
    answer,
    targetId: message.id,
    roomId: message.roomId,
  }));
}


async function handleAnswer(message: any) {
  //내가 받은 peer 연결을 찾고, 그 연결의 signalingState가 stable이 아닐 때만 setRemoteDescription을 호출
  const peer = peers.value.find(p => p.id === message.id);

  console.log("handle Answer called for peer:", message.id);

  //stable은 signalingState가 안정적이라는 의미로, 이미 연결이 완료된 상태를 나타냅니다.
  //중복 설정을 방지하기 위해 stable 상태에서는 setRemoteDescription을 호출하지 않습니다.
  //만약 중복 호출을 해버리면 invalidStateError가 발생할 수 있습니다.
  if (peer && peer.pc.signalingState !== 'stable') {
    console.log("setting remote description when signalingState is not stable");
    await peer.pc.setRemoteDescription(new RTCSessionDescription(message.answer));
  
  }
  else if(peer?.pc.signalingState === 'stable'){
   console.log("setting remote description when signalingState is not stable");
    await peer.pc.setRemoteDescription(new RTCSessionDescription(message.answer));
  }
  else {
    console.warn('Ignoring setRemoteDescription: Peer connection is in stable state');
  }
}

async function handleIceCandidate(message: any) {
  const peer = peers.value.find(p => p.id === message.id);
  if (peer && message.candidate) {
    try {
      await peer.pc.addIceCandidate(new RTCIceCandidate(message.candidate));
    } catch (e) {
      console.error('Error adding ICE candidate:', e);
    }
  }
}

function handleUserLeft(peerId: string) {
  const peerIndex = peers.value.findIndex(p => p.id === peerId);
  if (peerIndex !== -1) {
    peers.value[peerIndex].pc.close();
    peers.value.splice(peerIndex, 1);
  }

  const videoIndex = remoteVideos.value.findIndex(v => v.id === peerId);
  if (videoIndex !== -1) {
    const videoElement = document.getElementById(`remote-${peerId}`) as HTMLVideoElement;
    if (videoElement && videoElement.srcObject) {
      (videoElement.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      videoElement.srcObject = null;
    }
    remoteVideos.value.splice(videoIndex, 1);
  }
}

function getLocalId() {
  return Math.random().toString(36).substring(2);
}

//offer가 지연되어 처리되지 못한 경우를 위해, 로컬 스트림이 준비되면 지연된 오퍼를 처리
//이건 입장자 관점에서 방에 참여할 때, 이미 참가한 사용자에게 영상을 보내기 위한 처리
function processDelayedOffers() {
  console.log("Processing delayed offers", delayedOffers.value.length);
  while (delayedOffers.value.length > 0 && localStream.value) {
    const offer = delayedOffers.value.shift();
    handleOffer(offer).catch(console.error);
  }
}

onUnmounted(() => {
  peers.value.forEach(peer => {
    peer.pc.close();
    if (peer.stream) {
      peer.stream.getTracks().forEach(track => track.stop());
    }
  });
  ws.value?.send(JSON.stringify({
    type: 'leave',
    roomId: roomCode.value,
    id: localId.value,
  }));
  ws.value?.close();
  if (localStream.value) {
    localStream.value.getTracks().forEach(track => track.stop());
  }
});
</script>

<template>
  <div class="video-room">
    <div v-if="!isJoined" class="join-container">
      <input
        v-model="roomCode"
        type="text"
        placeholder="Enter room code"
        class="room-code-input"
      />
      <button @click="joinRoom" class="join-button">Join Room</button>
    </div>
    <div v-else class="video-grid">
      <div class="video-container">
        <video ref="localVideo" autoplay muted playsinline></video>
        <span class="label">Local</span>
      </div>
      <div
        v-for="remote in remoteVideos"
        :key="remote.id"
        class="video-container"
      >
        <video
          :id="'remote-' + remote.id"
          autoplay
          playsinline
          ref="remote.ref"
        ></video>
        <span class="label">Participant {{ remote.id.slice(0, 4) }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.video-room {
  padding: 20px;
  height: 100vh;
  background-color: #f0f2f5;
}

.join-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 20px;
}

.room-code-input {
  padding: 8px;
  font-size: 16px;
  border: 1px solid #ccc;
  border-radius: 4px;
  width: 200px;
}

.join-button {
  padding: 8px 16px;
  font-size: 16px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.join-button:hover {
  background-color: #0056b3;
}

.video-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.video-container {
  position: relative;
  background-color: #000;
  border-radius: 8px;
  overflow: hidden;
  aspect-ratio: 16 / 9;
}

video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.label {
  position: absolute;
  bottom: 10px;
  left: 10px;
  background-color: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 14px;
}
</style>
```