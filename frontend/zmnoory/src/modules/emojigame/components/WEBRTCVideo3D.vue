<template>
  <div class="webrtc-container">
    <video ref="videoRef" autoplay playsinline></video>
    <canvas ref="threeCanvasRef" class="three-canvas"></canvas>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref, onBeforeUnmount, reactive } from 'vue'
import * as THREE from 'three'

const videoRef = ref<HTMLVideoElement | null>(null)
let stream: MediaStream | null = null

const threeCanvasRef = ref<HTMLCanvasElement | null>(null)
let renderer: THREE.WebGLRenderer
let updateId: number

let scene:THREE.Scene;
let camera:THREE.Camera

let obj_agent : THREE.Mesh
let obj_land : THREE.Mesh
let obj_wall : THREE.Mesh
let obj_wall2 : THREE.Mesh
let info_wall : ObjectInfo
let info_wall2 : ObjectInfo
let obj_emojiface : THREE.Mesh
let group_landcluster : THREE.Group

const tex_emojiList : THREE.Texture[] = [];
const gameData : GameData = {
  mapRepeat : 3 
}

let idx_emojiList = 0;

type ObjectInfo = {
  object : THREE.Mesh
  velocity : THREE.Vector3
  size : THREE.Vector3
  scale : THREE.Vector3
  health : number // -1은 Health가 없음
}

type GameData = {
  mapRepeat : number//한 클러스터에 2개의 wall이 있기 때문에 테스트는 repeat*2번함
}


let tick: number = 0;
let repeat: number = 0;

function setscene(): void{
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(60, 640 / 480, 0.1, 1000)
  const canvas = threeCanvasRef.value!
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true }) // alpha: true → 배경 투명
  renderer.setSize(640, 480)
  renderer.setPixelRatio(window.devicePixelRatio)
}

function makeObjectInfo(obj : THREE.Mesh, health : number,) : ObjectInfo{
  const geo_tempwall = obj.geometry as THREE.BoxGeometry
  const { width, height, depth }  = geo_tempwall.parameters
  const size_tempwall =  new THREE.Vector3(width, height, depth)

  return {
    object : obj,
    velocity : new THREE.Vector3(0,0,0),
    size : size_tempwall,
    scale : obj.scale.clone(),
    health: health
  }
}

function awake(): void{
  const tex_emoji = new THREE.TextureLoader().load('/textures/tex_emoji.png')
  const tex_wood = new THREE.TextureLoader().load('/textures/tex_wood.jpg')
  const tex_emojiatlas =  new THREE.TextureLoader().load('/textures/tex_emojiatlas.png')
  const cols = 6
  const rows = 4
  const cellWidth = 1/cols
  const cellHeight = 1/rows

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const tex = tex_emojiatlas.clone()
      tex.repeat.set(cellWidth, cellHeight) //이미지 분할
      tex.offset.set(x * cellWidth, 1 - (y + 1) * cellHeight) //이미지 위치 선택
      tex_emojiList.push(tex) 
    }
  }

  const geo_land = new THREE.BoxGeometry(5, 0.1, 40);
  const geo_agent = new THREE.SphereGeometry(1, 32, 32)
  const geo_wall = new THREE.BoxGeometry(5, 10, 1);
  const geo_emojiFace = new THREE.CircleGeometry(1,32);

  const mat_wall = new THREE.MeshStandardMaterial({ 
    color: 0xff8855 
  })

  const mat_agent  =new THREE.MeshStandardMaterial({
    map:tex_emoji
  })
  const mat_emoji = new THREE.MeshStandardMaterial({
    map:tex_emojiList[0],
    transparent: true,
  })

  const mat_wood = new THREE.MeshStandardMaterial({
    map : tex_wood
  })


  obj_agent = new THREE.Mesh(geo_agent, mat_agent);
  obj_land =  new THREE.Mesh(geo_land, mat_wood);
  obj_wall = new THREE.Mesh(geo_wall, mat_wall);
  obj_wall2 = obj_wall.clone();
  obj_emojiface = new THREE.Mesh(geo_emojiFace, mat_emoji);
  
  info_wall = makeObjectInfo(obj_wall, 3);
  info_wall2 = makeObjectInfo(obj_wall2, 3);

  group_landcluster  = new THREE.Group()
  group_landcluster.add(obj_wall);
  group_landcluster.add(obj_wall2);

  scene.add(obj_agent)
  scene.add(obj_land)
  scene.add(obj_wall)
  scene.add(obj_wall2)
  scene.add(obj_emojiface)
}


onMounted(async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
        audio: false,
          }
    )
      
    if (videoRef.value) {
      videoRef.value.srcObject = stream
    }
  setscene(); 
  awake();

  camera.position.z = 2
  obj_land.position.y = -5 
  obj_wall.position.z = 0
  obj_wall2.position.z = -10
  obj_emojiface.position.y = 4
  obj_emojiface.position.z = obj_wall.position.z + 1;


  // 4. 라이트
  const dlight = new THREE.DirectionalLight(0xffffff, 4)
  scene.add(dlight);
  dlight.position.set(0,10,10)
 
    let knockbackTimer = 0;
    let isKnockback = false;
    const knockbackDuration = 90;

  camera.position.x = 4
  
  // 5. 애니메이션 루프
  const update = () => {
    obj_agent.rotation.y += 0.1

    camera.position.z = obj_agent.position.z + 8
    const lookposition : THREE.Vector3 = obj_agent.position

    camera.lookAt(lookposition)
    // 2. 충돌 판정
    const box_agent = new THREE.Box3().setFromObject(obj_agent)
    const box_wall = new THREE.Box3().setFromObject(obj_wall)
    const box_wall2 = new THREE.Box3().setFromObject(obj_wall2)

    if (box_agent.intersectsBox(box_wall) && !isKnockback) {
      console.log('충돌 발생! ' + info_wall.health)
      info_wall.health --;
      if(info_wall.health == 0){
        obj_wall.position.z = obj_wall2.position.z - 10;
        info_wall.health =3
        repeat ++;
      }else{
        isKnockback = true;
      }
    }
    else if(box_agent.intersectsBox(box_wall2) && !isKnockback){
      console.log('충돌 발생2');
      info_wall2.health--;
      if(info_wall2.health == 0){
        obj_wall2.position.z = obj_wall.position.z - 10;
        info_wall2.health = 3
        obj_land.position.z -= 20
        repeat++;
      }
      else{
        isKnockback = true;
      }
    }



    if(isKnockback && knockbackTimer < knockbackDuration){
      knockbackTimer++;
      obj_agent.position.z += 0.05
    }
    else if(isKnockback && knockbackTimer >= knockbackDuration){
      knockbackTimer = 0;
      isKnockback = false;
    }
    else{
      obj_agent.position.z-= 0.1
    }

    if(tick >= 60){
      tick  =0;
      const material = obj_emojiface.material as THREE.MeshStandardMaterial
      material.map = tex_emojiList[(idx_emojiList++)%24];
      material.needsUpdate = true;
    }

    tick ++;
    renderer.render(scene, camera)
    updateId = requestAnimationFrame(update)
  }
    update()
  } 
   catch (err) {
      console.error('웹캠 접근 실패:', err)
    }
  }
)



onBeforeUnmount(() => {
  // 스트림 정리
  if (stream) {
    stream.getTracks().forEach(track => track.stop())
  }
  cancelAnimationFrame(updateId)
  renderer?.dispose()
})
</script>

<style scoped>
.webrtc-container {
  position: relative;
  width: 640px;
  height: 480px;
  overflow: hidden;
  border-radius: 8px;
  background-color: black;
}
video, .three-canvas {
  position: absolute;
  top :0;
  left : 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

video {
  z-index: 1;
}

.three-canvas{
  z-index : 2;
  pointer-events: none;
}
</style>
