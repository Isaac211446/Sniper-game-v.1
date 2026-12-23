import Phaser from "phaser";
import { RangeScene } from "./scenes/RangeScene";

export function createGame(parent: HTMLElement, scene: RangeScene): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: "#252c27",
    antialias: true,
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: 640,
      height: 640,
      expandParent: false,
    },
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: false,
      transparent: false,
    },
    scene: [scene],
  });
}
