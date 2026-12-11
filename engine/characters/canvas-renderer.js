/**
 * Procedural 2D Bean-Head / Stickman Character Renderer (HTML5 Canvas)
 * Guarantees 100% consistent character geometry & pure #FFFFFF face across all shots.
 */
import { getCharacterSpec } from './roster.js';

export class StickmanCanvasRenderer {
  constructor(width = 512, height = 768) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d');
  }

  /**
   * Draw character frame with pose, expression, eye dart, and lip-sync.
   */
  draw({
    archetype = 'narrator',
    expression = 'neutral',
    pose = 'idle',
    mouthOpen = 0,
    lookX = 0,
    lookY = 0,
    phase = 0,
    facing = 1,
  } = {}) {
    const spec = getCharacterSpec(archetype);
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;

    ctx.clearRect(0, 0, W, H);
    ctx.save();

    // Subtle squash & stretch bounce so character is never a dead static PNG
    const bounceY = Math.sin(phase * 4.5) * 6;
    const squash = 1 + Math.sin(phase * 4.5) * 0.015;

    ctx.translate(W / 2, H * 0.88 + bounceY);
    ctx.scale(facing * (2 - squash), squash);

    const ink = '#111111';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Ground contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 86, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // --- LEGS ---
    const runSwing = pose === 'running' ? Math.sin(phase * 14) * 42 : Math.sin(phase * 2.5) * 4;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 18;
    // Left leg
    ctx.beginPath();
    ctx.moveTo(-26, -180);
    ctx.quadraticCurveTo(-36 - runSwing * 0.4, -95, -42 - runSwing, -10);
    ctx.stroke();
    // Right leg
    ctx.beginPath();
    ctx.moveTo(26, -180);
    ctx.quadraticCurveTo(36 + runSwing * 0.4, -95, 42 + runSwing, -10);
    ctx.stroke();

    // Shoes
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(-48 - runSwing, -4, 24, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(48 + runSwing, -4, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // --- TORSO (Rounded bean-capsule torso) ---
    ctx.fillStyle = spec.shirtColor;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.roundRect(-64, -380, 128, 215, 58);
    ctx.fill();
    ctx.stroke();

    // Torso accessory (tie / badge)
    if (spec.accessory === 'tie') {
      ctx.fillStyle = spec.accentColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, -350);
      ctx.lineTo(-16, -255);
      ctx.lineTo(0, -230);
      ctx.lineTo(16, -255);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (spec.accessory === 'badge') {
      ctx.fillStyle = spec.accentColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(28, -320, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // --- ARMS (Pose driven) ---
    this._drawArms(ctx, pose, phase, ink);

    // --- BEAN HEAD (PURE WHITE #FFFFFF - NEVER TINTED BY SCENE LIGHTS) ---
    const headTilt = Math.sin(phase * 3.1) * 0.04;
    ctx.save();
    ctx.translate(0, -485);
    ctx.rotate(headTilt);

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(0, 0, 112, 122, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // --- FACE (Eyes, Brows, Mouth) ---
    this._drawFace(ctx, expression, mouthOpen, lookX, lookY, ink);

    // --- HEAD ACCESSORIES ---
    this._drawHeadAccessory(ctx, spec, ink);

    ctx.restore();
    ctx.restore();

    return this.canvas;
  }

  _drawArms(ctx, pose, phase, ink) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 16;

    const wave = Math.sin(phase * 6) * 14;
    let lShoulder = [-58, -340];
    let rShoulder = [58, -340];
    let lHand = [-120, -220 + wave * 0.4];
    let rHand = [120, -220 - wave * 0.4];

    if (pose === 'pointing') {
      lHand = [-115, -230];
      rHand = [195, -355 + wave * 0.3];
    } else if (pose === 'celebrate') {
      lHand = [-155, -490 + wave];
      rHand = [155, -490 - wave];
    } else if (pose === 'shrug') {
      lHand = [-165, -345 + wave * 0.3];
      rHand = [165, -345 + wave * 0.3];
    } else if (pose === 'holding') {
      lHand = [-95, -270];
      rHand = [135, -300 + wave * 0.2];
    } else if (pose === 'facepalm') {
      lHand = [-110, -230];
      rHand = [30, -475];
    } else if (pose === 'running') {
      const s = Math.sin(phase * 14) * 55;
      lHand = [-120 - s, -260 + Math.abs(s) * 0.3];
      rHand = [120 + s, -260 + Math.abs(s) * 0.3];
    }

    // Left arm
    ctx.beginPath();
    ctx.moveTo(lShoulder[0], lShoulder[1]);
    ctx.quadraticCurveTo((lShoulder[0] + lHand[0]) / 2 - 22, (lShoulder[1] + lHand[1]) / 2 + 24, lHand[0], lHand[1]);
    ctx.stroke();

    // Right arm
    ctx.beginPath();
    ctx.moveTo(rShoulder[0], rShoulder[1]);
    ctx.quadraticCurveTo((rShoulder[0] + rHand[0]) / 2 + 22, (rShoulder[1] + rHand[1]) / 2 + 24, rHand[0], rHand[1]);
    ctx.stroke();

    // Pure white cartoon hands
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 10;
    for (const [hx, hy] of [lHand, rHand]) {
      ctx.beginPath();
      ctx.arc(hx, hy, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  _drawFace(ctx, expression, mouthOpen, lookX, lookY, ink) {
    const dx = Math.max(-14, Math.min(14, lookX * 14));
    const dy = Math.max(-10, Math.min(10, lookY * 10));

    // Eyes
    const eyeY = -16 + dy;
    const lEyeX = -38 + dx;
    const rEyeX = 38 + dx;

    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8;

    if (expression === 'shock') {
      // Wide shocked eyes
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(lEyeX, eyeY, 22, 0, Math.PI * 2);
      ctx.arc(rEyeX, eyeY, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(lEyeX + dx * 0.25, eyeY + dy * 0.25, 7, 0, Math.PI * 2);
      ctx.arc(rEyeX + dx * 0.25, eyeY + dy * 0.25, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (expression === 'laugh') {
      // Happy curved eyes
      ctx.beginPath();
      ctx.arc(lEyeX, eyeY + 4, 16, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rEyeX, eyeY + 4, 16, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(lEyeX, eyeY, 12, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(rEyeX, eyeY, 12, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      // White catchlight
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(lEyeX - 4, eyeY - 5, 4, 0, Math.PI * 2);
      ctx.arc(rEyeX - 4, eyeY - 5, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyebrows
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;
    if (expression === 'angry') {
      ctx.beginPath();
      ctx.moveTo(lEyeX - 24, eyeY - 36);
      ctx.lineTo(lEyeX + 18, eyeY - 22);
      ctx.moveTo(rEyeX + 24, eyeY - 36);
      ctx.lineTo(rEyeX - 18, eyeY - 22);
      ctx.stroke();
    } else if (expression === 'worried') {
      ctx.beginPath();
      ctx.moveTo(lEyeX - 24, eyeY - 22);
      ctx.lineTo(lEyeX + 18, eyeY - 36);
      ctx.moveTo(rEyeX + 24, eyeY - 22);
      ctx.lineTo(rEyeX - 18, eyeY - 36);
      ctx.stroke();
    } else if (expression === 'smug' || expression === 'thinking') {
      ctx.beginPath();
      ctx.moveTo(lEyeX - 22, eyeY - 28);
      ctx.lineTo(lEyeX + 18, eyeY - 28);
      ctx.moveTo(rEyeX - 18, eyeY - 40);
      ctx.lineTo(rEyeX + 22, eyeY - 32);
      ctx.stroke();
    } else if (expression === 'shock') {
      ctx.beginPath();
      ctx.arc(lEyeX, eyeY - 32, 18, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rEyeX, eyeY - 32, 18, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }

    // Mouth (driven by expression + lip-sync mouthOpen)
    const mouthY = 44 + dy * 0.4;
    const openAmt = Math.max(0, Math.min(1, mouthOpen));
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;

    if (expression === 'shock') {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(dx * 0.4, mouthY + 4, 24, 30 + openAmt * 12, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (openAmt > 0.15) {
      // Talking mouth
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(dx * 0.4, mouthY + 2, 26, 12 + openAmt * 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.ellipse(dx * 0.4, mouthY + 12 + openAmt * 8, 14, 6 + openAmt * 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (expression === 'grin' || expression === 'laugh') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(dx * 0.4, mouthY - 6, 36, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (expression === 'angry' || expression === 'worried') {
      ctx.beginPath();
      ctx.arc(dx * 0.4, mouthY + 28, 28, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (expression === 'smug') {
      ctx.beginPath();
      ctx.moveTo(-24 + dx * 0.4, mouthY + 6);
      ctx.quadraticCurveTo(10 + dx * 0.4, mouthY + 10, 32 + dx * 0.4, mouthY - 8);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-26 + dx * 0.4, mouthY);
      ctx.quadraticCurveTo(dx * 0.4, mouthY + 14, 26 + dx * 0.4, mouthY);
      ctx.stroke();
    }
  }

  _drawHeadAccessory(ctx, spec, ink) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;

    if (spec.accessory === 'glasses') {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.arc(-38, -16, 26, 0, Math.PI * 2);
      ctx.arc(38, -16, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-12, -16);
      ctx.lineTo(12, -16);
      ctx.stroke();
    } else if (spec.accessory === 'hat') {
      ctx.fillStyle = spec.shirtColor;
      ctx.beginPath();
      ctx.ellipse(0, -108, 128, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-78, -172, 156, 68, 20);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = spec.accentColor;
      ctx.fillRect(-74, -124, 148, 16);
    } else if (spec.accessory === 'tophat') {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(0, -110, 125, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-70, -225, 140, 118, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = spec.accentColor;
      ctx.fillRect(-66, -132, 132, 20);
    } else if (spec.accessory === 'cap') {
      ctx.fillStyle = spec.shirtColor;
      ctx.beginPath();
      ctx.arc(0, -95, 92, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(46, -95, 76, 16, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}
