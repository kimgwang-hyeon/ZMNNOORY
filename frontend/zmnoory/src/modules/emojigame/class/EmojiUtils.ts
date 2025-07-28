import type { Mesh, Texture } from "three";
import { GameUtils } from "./GameUtils";


class EmojiUtils{
    list_emoji_label: number[] = [0, 0, 0, 3, 4, 5, 6]

    map_emotion_state = new Map<number, string>([
    [0, 'angry'],
    [1, 'disgusted'],
    [2, 'fearful'],
    [3, 'happy'],
    [4, 'neutral'],
    [5, 'sad'],
    [6, 'surprised'],
    ])

    map_emotion_text_state = new Map<number, number>([
        [0, 0], [1, 1], [2, 2], [3, 3],
        [4, 4], [5, 5], [6, 6],
    ])

    
    // 🎨 텍스처 목록
    tex_emojiList: Texture[] = []

    randomizeEmojiTexture(obj_temp_emoji:Mesh) : number{
        let idx :number =  Math.floor(Math.random() * this.list_emoji_label.length)
        GameUtils.changeTexture(obj_temp_emoji, this.tex_emojiList[idx]);

        let label = this.list_emoji_label[idx];
        console.log("random emoji! " + obj_temp_emoji.id + " " + "emojiidx : " + idx  + " label :  " + label + " " + this.map_emotion_state.get(label));
        return label;
    }


}