import type { GameManifest } from '../../commonTypes'

export default {
  slug: 'emoji',
  title: '이모지 배틀',

  requires: { camera: true, microphone: false, webgl: true, webrtc: false },
  ui: { aspectRatio: '16/9', allowFullscreen: true, theme: 'dark' },
} satisfies GameManifest
