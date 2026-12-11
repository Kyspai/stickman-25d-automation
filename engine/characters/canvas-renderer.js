/**
 * High-Craft 2D Cartoon Bean-Head / Stickman Renderer (768x1024 HTML5 Canvas)
 * - Crisp variable-weight ink outlines (#141418)
 * - Pure #FFFFFF face locked against 3D lighting tint
 * - Detailed outfits with 2-tone cel shading (suits, trench coats, hoodies, uniforms, lab coats)
 * - Articulated cartoon hands (pointing finger, open palm, fist, facepalm)
 * - Expressive eyebrows, eyelids, teeth/tongue lip-sync, blush, and comic reaction badges (!, ?, sweat)
 */
import { getCharacterSpec } from './roster.js';

export class StickmanCanvasRenderer {
  constructor(width = 512, height = 682) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d');
    this._scale = width / 768;
  }

  draw({
    archetype = 'narrator',
    expression = 'neutral',
    pose = 'idle',
    mouthOpen = 0,
    lookX = 0,
    lookY = 0,
    phase = 0,
    facing = 1,
    badge = null,
    entryScale = 1,
  } = {}) {
    const spec = getCharacterSpec(archetype);
    const ctx = this.ctx;
    const W = 768;
    const H = 1024;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.save();
    ctx.scale(this._scale, this._scale);

    // Smooth harmonic bounce (no sharp Math.abs cusp!)
    const bounceRate = pose === 'running' ? 8.5 : pose === 'celebrate' ? 6.5 : 3.2;
    const bounceAmp = pose === 'running' ? 12 : pose === 'celebrate' ? 14 : 5;
    const wave01 = (1 - Math.cos(phase * bounceRate)) * 0.5;
    const bounceY = -wave01 * bounceAmp;
    const squash = 1 + (wave01 - 0.5) * 0.028;

    let bodyLean = Math.sin(phase * 2.0) * 0.022;
    if (pose === 'pointing') bodyLean = 0.065;
    else if (pose === 'running') bodyLean = 0.12;
    else if (expression === 'shock') bodyLean = -0.07;
    else if (pose === 'shrug') bodyLean = -0.02;

    ctx.translate(W / 2, H * 0.90 + bounceY);
    ctx.scale(facing * (2 - squash) * entryScale, squash * entryScale);

    const ink = '#141418';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Ground contact shadow (stays at feet)
    ctx.save();
    ctx.translate(0, -bounceY);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 108, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // --- LEGS & SHOES ---
    this._drawLegs(ctx, pose, phase, ink);

    // Apply upper-body lean from hips
    ctx.save();
    ctx.translate(0, -210);
    ctx.rotate(bodyLean);

    // --- BACK ARM (drawn behind torso for depth) ---
    this._drawArm(ctx, 'left', pose, phase, ink);

    // --- TORSO & DETAILED OUTFIT ---
    this._drawTorso(ctx, spec, ink);

    // --- FRONT ARM (drawn in front of torso) ---
    this._drawArm(ctx, 'right', pose, phase, ink);

    // --- HEAD (Organic cartoon bean shape, pure #FFFFFF face) ---
    const headBob = Math.sin(phase * 3.6) * 0.045;
    ctx.save();
    ctx.translate(0, -375);
    ctx.rotate(headBob);

    this._drawBeanHead(ctx, ink);
    this._drawFace(ctx, expression, mouthOpen, lookX, lookY, spec, ink);
    this._drawHairAndHat(ctx, spec, ink);

    // Comic reaction VFX badge (!, ?, sweat drop, anger vein)
    const activeBadge =
      badge ||
      (expression === 'shock'
        ? 'shock'
        : expression === 'angry'
          ? 'anger'
          : expression === 'worried'
            ? 'sweat'
            : expression === 'thinking'
              ? 'question'
              : null);
    if (activeBadge) {
      this._drawComicBadge(ctx, activeBadge, phase, ink);
    }

    ctx.restore(); // head
    ctx.restore(); // upper body
    ctx.restore(); // root

    return this.canvas;
  }

  _drawLegs(ctx, pose, phase, ink) {
    const isRun = pose === 'running';
    const swing = isRun ? Math.sin(phase * 8.5) * 54 : Math.sin(phase * 2.2) * 4;
    const liftL = isRun ? ((1 - Math.cos(phase * 8.5)) * 0.5) * 28 : 0;
    const liftR = isRun ? ((1 + Math.cos(phase * 8.5)) * 0.5) * 28 : 0;

    // Legs with knee bend
    ctx.strokeStyle = ink;
    ctx.lineWidth = 22;

    // Left leg
    const lFootX = -46 - swing;
    const lFootY = -12 - liftL;
    ctx.beginPath();
    ctx.moveTo(-28, -215);
    ctx.quadraticCurveTo(-48 - swing * 0.3, -110 - liftL * 0.5, lFootX, lFootY);
    ctx.stroke();

    // Right leg
    const rFootX = 46 + swing;
    const rFootY = -12 - liftR;
    ctx.beginPath();
    ctx.moveTo(28, -215);
    ctx.quadraticCurveTo(48 + swing * 0.3, -110 - liftR * 0.5, rFootX, rFootY);
    ctx.stroke();

    // Styled cartoon sneakers/shoes with white sole stripe
    for (const [fx, fy, dir] of [
      [lFootX, lFootY, -1],
      [rFootX, rFootY, 1],
    ]) {
      ctx.save();
      ctx.translate(fx + dir * 10, fy + 4);
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.roundRect(-34, -18, 68, 30, 14);
      ctx.fill();
      ctx.stroke();
      // White sneaker sole
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-28, 3, 56, 7);
      ctx.restore();
    }
  }

  _drawTorso(ctx, spec, ink) {
    // Tapered athletic cartoon torso path (wider shoulders, rounded waist)
    const torsoPath = new Path2D();
    torsoPath.moveTo(-66, -245);
    torsoPath.quadraticCurveTo(-92, -238, -86, -155);
    torsoPath.quadraticCurveTo(-80, -15, -62, 6);
    torsoPath.quadraticCurveTo(0, 22, 62, 6);
    torsoPath.quadraticCurveTo(80, -15, 86, -155);
    torsoPath.quadraticCurveTo(92, -238, 66, -245);
    torsoPath.closePath();

    // Base fill
    ctx.fillStyle = spec.primaryColor;
    ctx.fill(torsoPath);

    // 2-tone cel shadow along right/bottom edge (clipped to torso)
    ctx.save();
    ctx.clip(torsoPath);
    ctx.fillStyle = spec.shadowColor;
    ctx.beginPath();
    ctx.ellipse(68, -95, 58, 175, 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Soft top-left specular rim highlight
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(-52, -195, 22, 65, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Outfit-specific details
    if (spec.outfit === 'suit' || spec.outfit === 'tuxedo') {
      // Crisp white shirt V-neck
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-36, -248);
      ctx.lineTo(0, -148);
      ctx.lineTo(36, -248);
      ctx.closePath();
      ctx.fill();
      // Suit lapels
      ctx.strokeStyle = ink;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-38, -245);
      ctx.lineTo(-14, -172);
      ctx.lineTo(-32, -162);
      ctx.lineTo(0, -110);
      ctx.moveTo(38, -245);
      ctx.lineTo(14, -172);
      ctx.lineTo(32, -162);
      ctx.lineTo(0, -110);
      ctx.stroke();
      // Tie or bow tie
      ctx.fillStyle = spec.accentColor;
      ctx.lineWidth = 7;
      if (spec.outfit === 'tuxedo') {
        ctx.beginPath();
        ctx.moveTo(0, -212);
        ctx.lineTo(-26, -228);
        ctx.lineTo(-26, -196);
        ctx.closePath();
        ctx.moveTo(0, -212);
        ctx.lineTo(26, -228);
        ctx.lineTo(26, -196);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-10, -236);
        ctx.lineTo(10, -236);
        ctx.lineTo(18, -128);
        ctx.lineTo(0, -104);
        ctx.lineTo(-18, -128);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (spec.outfit === 'labcoat') {
      // Cyan shirt underneath + open coat edges + pocket
      ctx.fillStyle = spec.accentColor;
      ctx.fillRect(-26, -248, 52, 260);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-26, -248);
      ctx.lineTo(-26, 15);
      ctx.moveTo(26, -248);
      ctx.lineTo(26, 15);
      ctx.stroke();
      // Pocket + pen
      ctx.strokeRect(36, -140, 32, 36);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(46, -158, 8, 20);
    } else if (spec.outfit === 'trench') {
      // Trench coat double-breasted buttons & belt
      ctx.fillStyle = '#451A03';
      ctx.fillRect(-90, -78, 180, 22);
      ctx.fillStyle = spec.accentColor;
      ctx.fillRect(-16, -82, 32, 30);
      ctx.fillStyle = ink;
      for (const y of [-180, -135]) {
        ctx.beginPath();
        ctx.arc(-22, y, 7, 0, Math.PI * 2);
        ctx.arc(22, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (spec.outfit === 'vest') {
      // High-vis reflective stripes
      ctx.fillStyle = spec.accentColor;
      ctx.fillRect(-90, -110, 180, 24);
      ctx.fillRect(-90, -56, 180, 24);
    } else if (spec.outfit === 'hoodie') {
      // Hoodie collar + drawstrings + kangaroo pocket
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-18, -225);
      ctx.lineTo(-20, -155);
      ctx.moveTo(18, -225);
      ctx.lineTo(20, -155);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(-48, -74, 96, 56, 16);
      ctx.stroke();
    } else if (spec.outfit === 'uniform') {
      // Guard badge + tie + belt
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-90, -48, 180, 22);
      ctx.fillStyle = spec.accentColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(36, -172, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (spec.outfit === 'cardigan') {
      // Shirt collar + cardigan buttons
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.moveTo(-30, -248);
      ctx.lineTo(0, -162);
      ctx.lineTo(30, -248);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = spec.accentColor;
      for (const y of [-135, -92, -48]) {
        ctx.beginPath();
        ctx.arc(0, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    // Crisp outer torso ink outline
    ctx.strokeStyle = ink;
    ctx.lineWidth = 15;
    ctx.stroke(torsoPath);
  }

  _drawArm(ctx, side, pose, phase, ink) {
    const isLeft = side === 'left';
    const wave = Math.sin(phase * 6) * 16;
    const shoulder = isLeft ? [-76, -210] : [76, -210];
    let elbow = isLeft ? [-135, -135] : [135, -135];
    let hand = isLeft ? [-140, -52 + wave * 0.35] : [140, -52 - wave * 0.35];
    let handStyle = 'open';

    if (pose === 'pointing') {
      if (!isLeft) {
        elbow = [165, -205];
        hand = [255, -242 + wave * 0.25];
        handStyle = 'point';
      } else {
        elbow = [-138, -145];
        hand = [-110, -72];
        handStyle = 'fist';
      }
    } else if (pose === 'celebrate') {
      elbow = isLeft ? [-165, -280] : [165, -280];
      hand = isLeft ? [-195, -395 + wave] : [195, -395 - wave];
      handStyle = 'open';
    } else if (pose === 'shrug') {
      elbow = isLeft ? [-150, -165] : [150, -165];
      hand = isLeft ? [-215, -230 + wave * 0.3] : [215, -230 + wave * 0.3];
      handStyle = 'open';
    } else if (pose === 'holding') {
      if (!isLeft) {
        elbow = [135, -155];
        hand = [185, -185 + wave * 0.2];
        handStyle = 'fist';
      }
    } else if (pose === 'facepalm') {
      if (!isLeft) {
        elbow = [145, -245];
        hand = [34, -365];
        handStyle = 'open';
      }
    } else if (pose === 'running') {
      const s = Math.sin(phase * 8.5) * 62 * (isLeft ? -1 : 1);
      elbow = [isLeft ? -115 + s * 0.5 : 115 + s * 0.5, -140];
      hand = [isLeft ? -125 + s : 125 + s, -175 + ((1 - Math.cos(phase * 8.5)) * 0.5) * 18];
      handStyle = 'fist';
    }

    ctx.strokeStyle = ink;
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(shoulder[0], shoulder[1]);
    ctx.quadraticCurveTo(elbow[0], elbow[1], hand[0], hand[1]);
    ctx.stroke();

    // Articulated white cartoon hand
    ctx.save();
    ctx.translate(hand[0], hand[1]);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;

    if (handStyle === 'point') {
      // Pointing glove/hand with extended index finger
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(12, -14, 44, 18, 9);
      ctx.fill();
      ctx.stroke();
    } else if (handStyle === 'open') {
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Little thumb
      ctx.beginPath();
      ctx.ellipse(isLeft ? 20 : -20, -14, 11, 16, isLeft ? 0.5 : -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.roundRect(-24, -22, 48, 44, 18);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawBeanHead(ctx, ink) {
    // Organic cartoon bean head (slightly broader cheeks, soft chin, pure #FFFFFF face)
    const headPath = new Path2D();
    headPath.moveTo(0, -142);
    headPath.bezierCurveTo(96, -142, 134, -76, 130, 8);
    headPath.bezierCurveTo(126, 98, 76, 138, 0, 138);
    headPath.bezierCurveTo(-76, 138, -126, 98, -130, 8);
    headPath.bezierCurveTo(-134, -76, -96, -142, 0, -142);
    headPath.closePath();

    // Pure #FFFFFF fill (Rule #7: face stays pure white in every scene!)
    ctx.fillStyle = '#FFFFFF';
    ctx.fill(headPath);

    // Subtle ultra-clean cool-grey rim crescent on bottom-right edge only (keeps face 95% pure white)
    ctx.save();
    ctx.clip(headPath);
    ctx.fillStyle = '#EEF2F6';
    ctx.beginPath();
    ctx.arc(44, 34, 128, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(16, 8, 128, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 15;
    ctx.stroke(headPath);
  }

  _drawFace(ctx, expression, mouthOpen, lookX, lookY, spec, ink) {
    const dx = Math.max(-18, Math.min(18, lookX * 18));
    const dy = Math.max(-12, Math.min(12, lookY * 12));
    const eyeY = -14 + dy;
    const lEyeX = -44 + dx;
    const rEyeX = 44 + dx;

    // Subtle rosy cheek blush for laugh/grin
    if (expression === 'laugh' || expression === 'grin') {
      ctx.fillStyle = 'rgba(251, 113, 133, 0.35)';
      ctx.beginPath();
      ctx.ellipse(lEyeX - 18, eyeY + 42, 20, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(rEyeX + 18, eyeY + 42, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- EYES ---
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;

    if (expression === 'shock') {
      // Big expressive white cartoon eyes with tiny pinpoint pupils
      for (const ex of [lEyeX, rEyeX]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 28, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(ex + dx * 0.25, eyeY + dy * 0.25, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (expression === 'laugh') {
      ctx.lineWidth = 12;
      for (const ex of [lEyeX, rEyeX]) {
        ctx.beginPath();
        ctx.arc(ex, eyeY + 12, 22, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      }
    } else if (expression === 'smug') {
      // Half-lidded cool/smug eyes
      for (const ex of [lEyeX, rEyeX]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY + 4, 22, 18, 0, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(ex + dx * 0.25, eyeY + 9, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Expressive glossy oval eyes
      for (const ex of [lEyeX, rEyeX]) {
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 15, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        // Crisp dual catchlights
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex - 5, eyeY - 7, 5.5, 0, Math.PI * 2);
        ctx.arc(ex + 4, eyeY + 5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // --- EYEBROWS ---
    ctx.strokeStyle = ink;
    ctx.lineWidth = 12;
    if (expression === 'angry') {
      ctx.beginPath();
      ctx.moveTo(lEyeX - 30, eyeY - 46);
      ctx.lineTo(lEyeX + 24, eyeY - 24);
      ctx.moveTo(rEyeX + 30, eyeY - 46);
      ctx.lineTo(rEyeX - 24, eyeY - 24);
      ctx.stroke();
    } else if (expression === 'worried') {
      ctx.beginPath();
      ctx.moveTo(lEyeX - 28, eyeY - 24);
      ctx.lineTo(lEyeX + 22, eyeY - 46);
      ctx.moveTo(rEyeX + 28, eyeY - 24);
      ctx.lineTo(rEyeX - 22, eyeY - 46);
      ctx.stroke();
    } else if (expression === 'thinking' || expression === 'smug') {
      ctx.beginPath();
      ctx.moveTo(lEyeX - 26, eyeY - 34);
      ctx.lineTo(lEyeX + 22, eyeY - 30);
      ctx.moveTo(rEyeX - 22, eyeY - 48);
      ctx.quadraticCurveTo(rEyeX + 4, eyeY - 56, rEyeX + 28, eyeY - 38);
      ctx.stroke();
    } else if (expression === 'shock') {
      ctx.beginPath();
      ctx.arc(lEyeX, eyeY - 44, 24, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rEyeX, eyeY - 44, 24, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(lEyeX, eyeY - 26, 22, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rEyeX, eyeY - 26, 22, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
    }

    // Handlebar mustache for tycoon
    if (spec.hair === 'mustache') {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(dx * 0.4, 34);
      ctx.bezierCurveTo(-24 + dx * 0.4, 18, -56 + dx * 0.4, 52, -68 + dx * 0.4, 34);
      ctx.bezierCurveTo(-52 + dx * 0.4, 62, -16 + dx * 0.4, 54, dx * 0.4, 44);
      ctx.bezierCurveTo(16 + dx * 0.4, 54, 52 + dx * 0.4, 62, 68 + dx * 0.4, 34);
      ctx.bezierCurveTo(56 + dx * 0.4, 52, 24 + dx * 0.4, 18, dx * 0.4, 34);
      ctx.fill();
      ctx.stroke();
    }

    // --- MOUTH ---
    const mouthY = 58 + dy * 0.35;
    const openAmt = Math.max(0, Math.min(1, mouthOpen));
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;

    if (expression === 'shock') {
      ctx.fillStyle = '#1E1B2E';
      ctx.beginPath();
      ctx.ellipse(dx * 0.4, mouthY + 6, 28, 36 + openAmt * 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Upper teeth bar
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(dx * 0.4 - 16, mouthY - 24, 32, 10);
    } else if (openAmt > 0.14) {
      const h = 16 + openAmt * 28;
      ctx.fillStyle = '#1E1B2E';
      ctx.beginPath();
      ctx.roundRect(dx * 0.4 - 34, mouthY - 12, 68, h + 16, 22);
      ctx.fill();
      ctx.stroke();
      // Teeth + pink tongue
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(dx * 0.4 - 24, mouthY - 8, 48, 10);
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.ellipse(dx * 0.4, mouthY + h - 4, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (expression === 'grin' || expression === 'laugh') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(dx * 0.4, mouthY - 10, 44, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (expression === 'angry') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(dx * 0.4 - 34, mouthY - 4, 68, 22, 8);
      ctx.fill();
      ctx.stroke();
      // Grit teeth vertical lines
      ctx.lineWidth = 5;
      for (const tx of [-12, 0, 12]) {
        ctx.beginPath();
        ctx.moveTo(dx * 0.4 + tx, mouthY - 4);
        ctx.lineTo(dx * 0.4 + tx, mouthY + 18);
        ctx.stroke();
      }
    } else if (expression === 'worried') {
      ctx.beginPath();
      ctx.moveTo(-30 + dx * 0.4, mouthY + 12);
      ctx.quadraticCurveTo(-15 + dx * 0.4, mouthY - 4, dx * 0.4, mouthY + 10);
      ctx.quadraticCurveTo(15 + dx * 0.4, mouthY + 22, 30 + dx * 0.4, mouthY + 8);
      ctx.stroke();
    } else if (expression === 'smug') {
      ctx.beginPath();
      ctx.moveTo(-26 + dx * 0.4, mouthY + 8);
      ctx.quadraticCurveTo(14 + dx * 0.4, mouthY + 14, 42 + dx * 0.4, mouthY - 12);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-30 + dx * 0.4, mouthY + 2);
      ctx.quadraticCurveTo(dx * 0.4, mouthY + 18, 30 + dx * 0.4, mouthY + 2);
      ctx.stroke();
    }
  }

  _drawHairAndHat(ctx, spec, ink) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 11;

    // Hair tufts
    if (spec.hair === 'tuft') {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.moveTo(-26, -138);
      ctx.quadraticCurveTo(-8, -196, 18, -156);
      ctx.quadraticCurveTo(42, -192, 46, -136);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (spec.hair === 'parted') {
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.arc(0, -108, 108, Math.PI * 1.08, Math.PI * 1.92);
      ctx.quadraticCurveTo(20, -110, -102, -88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (spec.hair === 'wild') {
      ctx.fillStyle = '#E2E8F0';
      for (const [hx, hy, r] of [
        [-116, -64, 34],
        [116, -64, 34],
        [-94, -108, 32],
        [94, -108, 32],
      ]) {
        ctx.beginPath();
        ctx.arc(hx, hy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Glasses
    if (spec.accessory === 'glasses') {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = 9;
      for (const gx of [-44, 44]) {
        ctx.beginPath();
        ctx.arc(gx, -14, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Diagonal lens glare
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(gx - 16, -26);
        ctx.lineTo(gx - 2, -12);
        ctx.stroke();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 9;
      }
      ctx.beginPath();
      ctx.moveTo(-10, -14);
      ctx.lineTo(10, -14);
      ctx.stroke();
    }

    // Hats
    ctx.lineWidth = 12;
    if (spec.accessory === 'fedora') {
      ctx.fillStyle = spec.primaryColor;
      ctx.beginPath();
      ctx.ellipse(0, -120, 152, 26, -0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-92, -124);
      ctx.lineTo(-76, -206);
      ctx.quadraticCurveTo(0, -186, 76, -206);
      ctx.lineTo(92, -124);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = spec.accentColor;
      ctx.fillRect(-86, -142, 172, 18);
    } else if (spec.accessory === 'tophat') {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(0, -124, 148, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-84, -268, 168, 148, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = spec.accentColor;
      ctx.fillRect(-80, -152, 160, 24);
      // Golden monocle
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(44, -14, 34, 0, Math.PI * 2);
      ctx.stroke();
    } else if (spec.accessory === 'hardhat') {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, -108, 118, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -106, 138, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Center ridge
      ctx.beginPath();
      ctx.roundRect(-22, -226, 44, 90, 16);
      ctx.fill();
      ctx.stroke();
    } else if (spec.accessory === 'backcap') {
      ctx.fillStyle = spec.primaryColor;
      ctx.beginPath();
      ctx.arc(0, -106, 114, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Backwards brim
      ctx.beginPath();
      ctx.ellipse(-98, -102, 74, 18, -0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (spec.accessory === 'guardcap') {
      ctx.fillStyle = spec.primaryColor;
      ctx.beginPath();
      ctx.moveTo(-112, -118);
      ctx.lineTo(-124, -184);
      ctx.quadraticCurveTo(0, -214, 124, -184);
      ctx.lineTo(112, -118);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glossy dark visor
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(26, -112, 112, 22, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Gold emblem
      ctx.fillStyle = spec.accentColor;
      ctx.beginPath();
      ctx.arc(0, -158, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  _drawComicBadge(ctx, type, phase, ink) {
    const pop = 1 + Math.sin(phase * 14) * 0.08;
    ctx.save();
    ctx.translate(148, -128);
    ctx.scale(pop, pop);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8;

    if (type === 'shock') {
      // Comic red exclamation mark
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.roundRect(-16, -78, 32, 62, 12);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 8, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (type === 'sweat') {
      // Anime/comic blue sweat drop
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.quadraticCurveTo(28, -4, 0, 18);
      ctx.quadraticCurveTo(-28, -4, 0, -48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'anger') {
      // Comic red anger vein pop
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 10;
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        ctx.beginPath();
        ctx.moveTo(sx * 24, sy * 6);
        ctx.quadraticCurveTo(sx * 8, sy * 8, sx * 6, sy * 24);
        ctx.stroke();
      }
    } else if (type === 'question') {
      ctx.fillStyle = '#FACC15';
      ctx.font = '900 84px Arial Black, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('?', 0, 10);
      ctx.fillText('?', 0, 10);
    }
    ctx.restore();
  }
}
