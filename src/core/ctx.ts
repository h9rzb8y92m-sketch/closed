// Contesto condiviso: evita import circolari tra i moduli del gioco.
import type { Game } from './Game';
import type { InputManager } from './InputManager';
import type { AudioEngine } from './AudioEngine';
import type { SaveManager } from './SaveManager';
import type { CameraController } from './CameraController';
import type { ParticleSystem } from '../graphics/ParticleSystem';
import type { Player } from '../entities/Player';
import type { Level } from '../levels/LevelBuilder';
import type { HUD } from '../ui/HUD';
import type { DevMode } from '../ui/DevMode';
import type { Regia } from './Regia';
import type { Haptics } from './Haptics';
import type { Gnuffo } from '../entities/Gnuffo';
import type { Wits } from './Wits';
import type { Insane } from './Insane';

export interface Ctx {
  game: Game; input: InputManager; audio: AudioEngine; save: SaveManager; cam: CameraController;
  fx: ParticleSystem; player: Player; level: Level; hud: HUD; dev: DevMode; regia: Regia; haptics: Haptics; gnuffo: Gnuffo; wits: Wits; insane: Insane;
}
export const G = {} as Ctx;
