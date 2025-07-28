// 타입 정의 파일 내부에서 필요한 타입 import
import type { Mesh, Vector3 } from 'three'

export type ObjectInfo = {
  object: Mesh
  velocity: Vector3
  size: Vector3
  scale: Vector3
  isActive: boolean
}

export type GameData = {
  mapRepeat: number
  knockBackDuration: number
  detectTick: number
}

export type EmojiState = {
  emojiObj: Mesh
  emojiobjID: number
  emojistate: number
  emojiStr: string
}

export type EmojiImageInfo = {
  image: string
  imageName: string
}

export type ScreenInfo = {
  width : number,
  height : number
}

export type Type_FormatTime = {
  hour : number,
  minute : number,
  second : number
}