import * as THREE from "./node_modules/three/build/three.module.js";

const canvas = document.querySelector("#scene-canvas");
const composer = document.querySelector("#composer");
const promptInput = document.querySelector("#prompt");
const transcript = document.querySelector("#transcript");
const subtitle = document.querySelector("#subtitle");
const subtitleText = document.querySelector("#subtitle-text");
const voiceToggle = document.querySelector("#voice-toggle");
const subtitleToggle = document.querySelector("#subtitle-toggle");
const autoplayToggle = document.querySelector("#autoplay-toggle");
const playerTtsToggle = document.querySelector("#player-tts-toggle");
const voiceSelect = document.querySelector("#voice-select");
const sendButton = document.querySelector("#send-button");
const playerMeter = document.querySelector("#player-meter");
const melinaMeter = document.querySelector("#melina-meter");

const LOCAL_MELINA_VOICE = "melina-local";
const REFERENCE_IMAGE_SRC = "./wallhaven-gpx7x3_3840x2160.png";
const FRUSTUM_HEIGHT = 10;
const REFERENCE_IMAGE_ASPECT = 16 / 9;
const sceneState = {
  camera: null,
  renderer: null,
  root: null,
  backgroundPlane: null,
  imageParticles: null,
  memoryBloom: null,
  graceParticles: null,
  graceRibbon: null,
  graceCore: null,
  graceRings: [],
  voiceSwarmGroup: null,
  clock: new THREE.Clock(),
  worldWidth: 16,
  worldHeight: FRUSTUM_HEIGHT,
  mouse: new THREE.Vector2(99, 99),
  mouseTarget: new THREE.Vector2(99, 99),
  mouseStrength: 0,
  pointerInside: false,
  sourceImage: null,
  voiceEnergy: 0,
  voiceTargetEnergy: 0
};

let subtitleTimer = 0;
let autoAdvanceTimer = 0;
let speechEnabled = true;
let playerSpeechEnabled = false;
let subtitlesEnabled = true;
let autoplayEnabled = false;
let voices = [];
let currentUtterance = null;
let currentAudio = null;
let playerUtterance = null;
let localTtsRunId = 0;
let subtitleSegments = [];
let subtitleSpeechSegments = [];
let subtitleSegmentIndex = 0;
let subtitleRunId = 0;
let awaitingSubtitleAdvance = false;
let typingSubtitle = false;
let activeSubtitleSegment = "";
let isReplying = false;
let playerTypingTimer = 0;
const meterState = {
  playerTyping: false,
  playerSpeaking: false,
  melinaThinking: false,
  melinaSubtitle: false,
  melinaSpeaking: false
};
const voiceMeters = {
  player: null,
  melina: null
};
const conversationHistory = [
  {
    role: "assistant",
    content: "你来到赐福旁，风仍带着铁锈与雨后的草味。若你愿意，我会把这条路上被遗忘的故事讲给你听。"
  }
];

const openings = [
  "你问起「{prompt}」。我听见了，那声音像火星落进旧雪。",
  "「{prompt}」吗。连赐福的光也会为这样的问题停顿片刻。",
  "你的疑问绕过火光，落在我身边：{prompt}。",
  "若这就是你想知道的事，我会从最安静的地方说起：{prompt}。"
];

const paths = [
  "很久以前，王城的钟声还没有破裂，巡礼者会在夜里追随金色的细线，把名字交给没有回音的门。",
  "有一位失去故乡的守望者，把剑埋在树根下，只留下誓言继续行走；后来的人以为那是一座墓，其实那是道路的起点。",
  "荒野上的火并不总是为了取暖。有些火用来记住离别，有些火用来告诉迷路的人：你还没有被这片土地抛弃。",
  "我曾听见一段低语，说命运不是刻在石上的字，而是人在寒夜里仍然伸出去的手。"
];

const turns = [
  "所以，若你看见前方只有雾，不要急着相信那是尽头。",
  "那些沉默的遗迹并非只属于死者，它们也在等待后来者替它们说完最后一句话。",
  "你可以害怕。害怕并不羞耻；真正重要的是，火光熄灭之前，你是否仍愿意起身。",
  "请记住，赐福指引的从来不是胜利本身，而是你尚能选择的方向。"
];

const closings = [
  "现在，靠近些。夜色还长，我会继续讲下去。",
  "等风停一停，你也许会听见那故事仍在草叶下燃烧。",
  "若你愿意，我们就把下一段路也称作故事的一部分。",
  "在你再次站起来之前，让这点光替你守住片刻安宁。"
];

const localOpenings = [
  "你问起「{prompt}」。我听见了，那声音像火星落进旧雪。",
  "「{prompt}」吗。连赐福的光也会为这样的疑问停顿片刻。",
  "你的疑问绕过火光，落在我身边：「{prompt}」。",
  "若这就是你想知道的事，我会从最安静的地方说起：{prompt}。"
];

const localPaths = [
  "很久以前，王城的钟声还没有破裂，巡礼者会在夜里追随金色的细线，把名字交给没有回音的门。",
  "有一位失去故乡的守望者，把剑埋在树根下，只留下誓言继续行走；后来的人以为那是一座坟，其实那是道路的起点。",
  "荒野上的火并不总是为了取暖。有些火用来记住离别，有些火用来告诉迷路的人：你还没有被这片土地抛弃。",
  "我曾听见一段低语，说命运不是刻在石上的字，而是人在寒夜里仍然伸出去的手。"
];

const localTurns = [
  "所以，若你看见前方只有雾，不要急着相信那是尽头。",
  "那些沉默的遗迹并非只属于死者，它们也在等待后来者替它们说完最后一句话。",
  "你可以害怕。害怕并不羞耻；真正重要的是，火光熄灭之前，你是否仍愿意起身。",
  "请记住，赐福指引的从来不是胜利本身，而是你尚能选择的方向。"
];

const localClosings = [
  "现在，靠近些。夜色还长，我会继续讲下去。",
  "等风停一停，你也许会听见那故事仍在草叶下燃烧。",
  "若你愿意，我们就把下一段路也称作故事的一部分。",
  "在你再次站起之前，让这点光替你守住片刻安宁。"
];
const clamp01 = (value) => Math.min(1, Math.max(0, value));
const fract = (value) => value - Math.floor(value);
const smoothstep = (edge0, edge1, value) => {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

class VoiceParticleMeter {
  constructor(root, palette, seed) {
    this.root = root;
    this.canvas = root.querySelector(".meter-canvas");
    this.ctx = this.canvas?.getContext("2d") || null;
    this.palette = palette;
    this.seed = seed;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.energy = 0.16;
    this.targetEnergy = 0.16;
    this.active = false;
    this.mode = "idle";
    this.particles = [];

    this.resize = this.resize.bind(this);
    if (window.ResizeObserver) {
      this.resizeObserver = new ResizeObserver(this.resize);
      this.resizeObserver.observe(root);
    }

    this.resize();
  }

  random(index, salt = 0) {
    return fract(Math.sin((index + 1) * 12.9898 + this.seed * 78.233 + salt * 37.719) * 43758.5453);
  }

  resize() {
    if (!this.ctx || !this.canvas) {
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);

    if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
      this.width = width;
      this.height = height;
      this.dpr = dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.rebuildParticles();
    }
  }

  rebuildParticles() {
    const count = Math.max(280, Math.round(this.width * 2.35));
    const columns = Math.max(46, Math.round(this.width / 3.25));

    this.particles = Array.from({ length: count }, (_, index) => {
      const column = Math.floor(this.random(index, 1) * columns);
      const t = clamp01((column + (this.random(index, 2) - 0.5) * 0.42) / Math.max(1, columns - 1));
      const vertical = (this.random(index, 3) * 2 - 1) * Math.pow(this.random(index, 4), 0.72);

      return {
        t,
        vertical,
        phase: this.random(index, 5) * Math.PI * 2,
        speed: 0.55 + this.random(index, 6) * 1.65,
        size: 0.36 + this.random(index, 7) * 1.18,
        alpha: 0.34 + this.random(index, 8) * 0.74,
        depth: this.random(index, 9),
        highlight: this.random(index, 10) > 0.82
      };
    });
  }

  setActivity(active, mode = "idle") {
    this.active = active;
    this.mode = active ? mode : "idle";
    this.targetEnergy = active ? 1 : 0.16;
  }

  drawParticle(ctx, x, y, radius, rgb, alpha) {
    if (alpha <= 0.01) {
      return;
    }

    ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  modePulse(time) {
    if (this.mode === "thinking") {
      return 0.72 + Math.sin(time * 2.2 + this.seed) * 0.1;
    }

    if (this.mode === "typing") {
      return 0.86 + Math.sin(time * 8.2 + this.seed) * 0.16;
    }

    if (this.mode === "speaking") {
      return 1 + Math.sin(time * 5.6 + this.seed) * 0.18;
    }

    return 0.48 + Math.sin(time * 1.35 + this.seed) * 0.08;
  }

  render(time) {
    if (!this.ctx) {
      return;
    }

    this.resize();

    const ctx = this.ctx;
    const width = this.width;
    const height = this.height;
    const centerY = height * 0.52;
    const energyEase = this.active ? 0.095 : 0.055;
    this.energy += (this.targetEnergy - this.energy) * energyEase;
    const energy = this.energy;
    const pulse = this.modePulse(time);

    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.shadowColor = `rgba(${this.palette.glow}, ${0.38 + energy * 0.38})`;
    ctx.shadowBlur = 6 + energy * 12;

    const traceCount = 94;
    for (let index = 0; index < traceCount; index += 1) {
      const t = index / (traceCount - 1);
      const envelope = Math.pow(Math.sin(Math.PI * t), 0.42);
      const wave =
        Math.sin(t * Math.PI * 5.4 + time * (1.4 + energy * 3.2) + this.seed) * 0.72 +
        Math.sin(t * Math.PI * 13.5 - time * (1.1 + energy * 2.6) + this.seed * 0.4) * 0.28;
      const x = width * (0.045 + t * 0.91);
      const y = centerY + wave * height * (0.08 + energy * 0.17) * envelope * pulse;
      const radius = 0.45 + energy * 0.95;
      this.drawParticle(ctx, x, y, radius, this.palette.core, (0.18 + energy * 0.48) * envelope);
    }

    for (const particle of this.particles) {
      const t = particle.t;
      const envelope = Math.pow(Math.sin(Math.PI * t), 0.48);
      const voice =
        Math.sin(t * Math.PI * (4.9 + particle.depth * 1.9) + time * (1.7 + energy * 3.8) + particle.phase) * 0.68 +
        Math.sin(t * Math.PI * 15.5 - time * (0.8 + particle.speed + energy * 2.2) + particle.phase * 0.33) * 0.32;
      const shimmer = 0.62 + Math.sin(time * (2.8 + particle.speed * 2.5) + particle.phase) * 0.38;
      const amplitude = height * (0.11 + energy * 0.36) * envelope * (0.52 + Math.abs(voice) * 0.52) * pulse;
      const x = width * (0.045 + t * 0.91) + Math.sin(time * (0.26 + particle.speed) + particle.phase) * (0.35 + energy * 1.15);
      const y =
        centerY +
        particle.vertical * amplitude +
        voice * height * (0.018 + energy * 0.036) +
        Math.cos(time * particle.speed + particle.phase * 1.7) * (0.24 + energy * 1.05);

      if (y < -4 || y > height + 4) {
        continue;
      }

      const highlight = particle.highlight || Math.abs(particle.vertical) < 0.08;
      const rgb = highlight ? this.palette.core : this.palette.accent;
      const radius = particle.size * (0.48 + energy * 0.86) * (highlight ? 1.12 : 1);
      const alpha = (0.06 + energy * 0.42) * particle.alpha * (0.58 + shimmer * 0.42);
      this.drawParticle(ctx, x, y, radius, rgb, alpha);
    }

    ctx.shadowBlur = 18 + energy * 18;
    const halo = ctx.createRadialGradient(width * 0.5, centerY, 0, width * 0.5, centerY, width * 0.52);
    halo.addColorStop(0, `rgba(${this.palette.glow}, ${0.08 + energy * 0.11})`);
    halo.addColorStop(0.58, `rgba(${this.palette.glow}, ${0.035 + energy * 0.055})`);
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

function initVoiceParticleMeters() {
  voiceMeters.player = new VoiceParticleMeter(
    playerMeter,
    {
      accent: "117, 232, 198",
      core: "236, 255, 250",
      glow: "117, 232, 198"
    },
    2.3
  );
  voiceMeters.melina = new VoiceParticleMeter(
    melinaMeter,
    {
      accent: "255, 215, 120",
      core: "255, 250, 224",
      glow: "255, 215, 120"
    },
    7.1
  );
  animateVoiceParticleMeters();
}

function animateVoiceParticleMeters(time = 0) {
  const seconds = time * 0.001;
  voiceMeters.player?.render(seconds);
  voiceMeters.melina?.render(seconds);
  window.requestAnimationFrame(animateVoiceParticleMeters);
}

function initThreeScene() {
  sceneState.root = new THREE.Scene();
  sceneState.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  sceneState.camera.position.z = 10;

  sceneState.renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance"
  });
  sceneState.renderer.setClearColor(0x05070a, 1);
  sceneState.renderer.outputColorSpace = THREE.SRGBColorSpace;
  sceneState.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  initVoiceParticleMeters();
  bindScenePointer();
  resizeThreeScene();
  loadParticleSource(REFERENCE_IMAGE_SRC);
  animateThreeScene();
}

function loadParticleSource(src) {
  const loader = new THREE.TextureLoader();
  loader.load(src, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = Math.min(8, sceneState.renderer.capabilities.getMaxAnisotropy());
    createBackgroundPlane(texture);
  });

  const image = new Image();
  image.decoding = "async";
  image.onload = () => {
    sceneState.sourceImage = image;
    rebuildImageParticles();
  };
  image.src = src;
}

function resizeThreeScene() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspect = width / height;

  sceneState.worldHeight = FRUSTUM_HEIGHT;
  sceneState.worldWidth = FRUSTUM_HEIGHT * aspect;
  sceneState.camera.left = -sceneState.worldWidth / 2;
  sceneState.camera.right = sceneState.worldWidth / 2;
  sceneState.camera.top = sceneState.worldHeight / 2;
  sceneState.camera.bottom = -sceneState.worldHeight / 2;
  sceneState.camera.updateProjectionMatrix();
  sceneState.renderer.setSize(width, height, false);

  resizeBackgroundPlane();
  positionMemoryBloom();
  positionVoiceSwarms();

  if (sceneState.sourceImage) {
    rebuildImageParticles();
  }
}

function createBackgroundPlane(texture) {
  const geometry = new THREE.PlaneGeometry(1, 1);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMap: { value: texture },
      uTime: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;

      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uTime;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec4 source = texture2D(uMap, vUv);
        vec2 centered = vUv - vec2(0.5);
        float r = length(centered * vec2(1.0, 1.22));
        float wrinkle =
          sin(centered.x * 38.0 + uTime * 0.45) * 0.016 +
          sin(centered.y * 46.0 - uTime * 0.34) * 0.014 +
          sin((centered.x - centered.y) * 31.0 + uTime * 0.22) * 0.01;
        float aperture = 1.0 - smoothstep(0.34 + wrinkle, 0.55 + wrinkle, r);
        float edgeFog = smoothstep(0.34, 0.5, r) * (1.0 - smoothstep(0.52, 0.66, r));
        float luma = dot(source.rgb, vec3(0.2126, 0.7152, 0.0722));
        float scan = 0.82 + sin(gl_FragCoord.y * 1.72 + uTime * 2.2) * 0.032 + sin(gl_FragCoord.x * 0.36 - uTime * 0.9) * 0.016;
        float grain = hash(gl_FragCoord.xy + uTime * 21.0);
        float memoryPulse = 0.94 + sin(uTime * 0.36 + centered.x * 4.0 - centered.y * 2.4) * 0.06;
        vec3 color = mix(source.rgb, vec3(luma), 0.14);
        color = mix(color, vec3(0.34, 0.42, 0.5), edgeFog * 0.025);
        color *= vec3(0.78, 0.82, 0.9) * scan * memoryPulse;
        color += (grain - 0.5) * 0.028;
        gl_FragColor = vec4(color, (aperture * 0.84 + edgeFog * 0.01) * (0.96 + grain * 0.06));
      }
    `
  });

  sceneState.backgroundPlane = new THREE.Mesh(geometry, material);
  sceneState.backgroundPlane.position.z = -1.72;
  sceneState.root.add(sceneState.backgroundPlane);
  resizeBackgroundPlane();
}

function getMemoryFrameBounds() {
  const isMobile = window.innerWidth < 760;
  const maxWidth = sceneState.worldWidth * (isMobile ? 0.92 : 0.72);
  const maxHeight = sceneState.worldHeight * (isMobile ? 0.6 : 0.64);
  let width = maxWidth;
  let height = width / REFERENCE_IMAGE_ASPECT;

  if (height > maxHeight) {
    height = maxHeight;
    width = height * REFERENCE_IMAGE_ASPECT;
  }

  return {
    width,
    height,
    centerY: isMobile ? sceneState.worldHeight * 0.06 : sceneState.worldHeight * 0.035
  };
}

function resizeBackgroundPlane() {
  if (!sceneState.backgroundPlane) {
    return;
  }

  const frame = getMemoryFrameBounds();
  sceneState.backgroundPlane.scale.set(frame.width, frame.height, 1);
  sceneState.backgroundPlane.position.y = frame.centerY;
}

function rebuildImageParticles() {
  if (!sceneState.sourceImage || !sceneState.root) {
    return;
  }

  if (sceneState.imageParticles) {
    sceneState.root.remove(sceneState.imageParticles);
    sceneState.imageParticles.geometry.dispose();
    sceneState.imageParticles.material.dispose();
  }

  const sampleCanvas = document.createElement("canvas");
  const sampleWidth = 520;
  const sampleHeight = Math.round(sampleWidth / (sceneState.sourceImage.width / sceneState.sourceImage.height));
  sampleCanvas.width = sampleWidth;
  sampleCanvas.height = sampleHeight;

  const sampleContext = sampleCanvas.getContext("2d", { willReadFrequently: true });
  sampleContext.drawImage(sceneState.sourceImage, 0, 0, sampleWidth, sampleHeight);
  const pixels = sampleContext.getImageData(0, 0, sampleWidth, sampleHeight).data;
  const frame = getMemoryFrameBounds();
  const particleTarget = window.innerWidth < 760 ? 10000 : 26000;
  const maxAttempts = particleTarget * 12;
  const positions = [];
  const colors = [];
  const sizes = [];
  const seeds = [];
  const alphas = [];
  const uvs = [];
  const edges = [];

  for (let attempt = 0; attempt < maxAttempts && positions.length / 3 < particleTarget; attempt += 1) {
    const u = Math.random();
    const v = Math.random();
    const radius = Math.hypot((u - 0.5) * 1.02, (v - 0.5) * 1.2);
    const wrinkle = Math.sin(u * 36.0 + v * 17.0) * 0.016 + Math.sin(v * 48.0 - u * 12.0) * 0.012;
    const apertureFade = 1 - smoothstep(0.34 + wrinkle, 0.56 + wrinkle, radius);

    if (apertureFade < 0.012) {
      continue;
    }

    const sx = Math.floor(u * (sampleWidth - 1));
    const sy = Math.floor(v * (sampleHeight - 1));
    const index = (sy * sampleWidth + sx) * 4;
    const red = pixels[index] / 255;
    const green = pixels[index + 1] / 255;
    const blue = pixels[index + 2] / 255;
    const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722;
    const chroma = Math.max(red, green, blue) - Math.min(red, green, blue);
    const goldSignal = red * 0.45 + green * 0.4 - blue * 0.22;
    const blueSignal = blue * 0.62 + green * 0.18 - red * 0.22;
    const keepChance = THREE.MathUtils.clamp(0.08 + luminance * 0.72 + chroma * 0.34 + Math.max(goldSignal, blueSignal) * 0.18, 0.03, 0.88) * apertureFade;

    if (Math.random() > keepChance) {
      continue;
    }

    const localNoise = Math.sin(u * 78.0 + v * 41.0) * Math.sin(v * 96.0 - u * 22.0);
    const x = (u - 0.5) * frame.width + localNoise * 0.026;
    const y = frame.centerY + (0.5 - v) * frame.height + Math.sin(u * 30.0 + Math.random() * 2.0) * 0.024;
    const z = -0.18 + (luminance - 0.48) * 0.44 + (Math.random() - 0.5) * 0.16;
    const memoryTone = THREE.MathUtils.clamp(luminance * 0.92 + chroma * 0.28, 0, 1);
    const warmth = THREE.MathUtils.clamp(goldSignal, 0, 1) * 0.12;

    positions.push(x, y, z);
    colors.push(
      Math.min(1, red * 0.86 + memoryTone * 0.18 + warmth),
      Math.min(1, green * 0.82 + memoryTone * 0.2 + warmth * 0.68),
      Math.min(1, blue * 0.9 + memoryTone * 0.18 + Math.max(blueSignal, 0) * 0.12)
    );
    sizes.push(0.52 + Math.pow(luminance + chroma * 0.42, 1.18) * 2.8 + Math.random() * 0.78);
    seeds.push(Math.random() * 1000);
    alphas.push((0.12 + luminance * 0.42 + chroma * 0.16) * apertureFade);
    uvs.push(u, v);
    edges.push(apertureFade);
  }

  const edgeParticleTarget = window.innerWidth < 760 ? 5200 : 12000;
  for (let index = 0; index < edgeParticleTarget; index += 1) {
    const angle = Math.random() * Math.PI * 2;
    const band = index % 3;
    const bandOffset = band === 0 ? -0.018 : band === 1 ? 0.012 : 0.036;
    const lobe = Math.sin(angle * 3.0) * 0.024 + Math.sin(angle * 7.0 + index * 0.013) * 0.015;
    const edgeRadius = 0.47 + bandOffset + lobe + (Math.random() - 0.5) * 0.052;
    const u = THREE.MathUtils.clamp(0.5 + Math.cos(angle) * edgeRadius / 1.02, 0.015, 0.985);
    const v = THREE.MathUtils.clamp(0.5 + Math.sin(angle) * edgeRadius / 1.18, 0.025, 0.975);
    const sx = Math.floor(u * (sampleWidth - 1));
    const sy = Math.floor(v * (sampleHeight - 1));
    const pixelIndex = (sy * sampleWidth + sx) * 4;
    const red = pixels[pixelIndex] / 255;
    const green = pixels[pixelIndex + 1] / 255;
    const blue = pixels[pixelIndex + 2] / 255;
    const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722;
    const chroma = Math.max(red, green, blue) - Math.min(red, green, blue);
    const sideBreak = 0.58 + Math.abs(Math.sin(angle)) * 0.42;
    const edgeNoise = (0.7 + Math.random() * 0.36 + (band === 1 ? 0.14 : 0)) * sideBreak;
    const x = (u - 0.5) * frame.width + (Math.random() - 0.5) * 0.045;
    const y = frame.centerY + (0.5 - v) * frame.height + (Math.random() - 0.5) * 0.04;
    const z = -0.08 + (Math.random() - 0.5) * 0.22 + luminance * 0.16;

    positions.push(x, y, z);
    colors.push(
      Math.min(1, 0.46 + luminance * 0.34 + chroma * 0.12),
      Math.min(1, 0.52 + luminance * 0.3 + chroma * 0.1),
      Math.min(1, 0.6 + luminance * 0.26 + blue * 0.1)
    );
    sizes.push(0.28 + Math.random() * 0.58 + luminance * 0.52);
    seeds.push(Math.random() * 1000);
    alphas.push((0.22 + luminance * 0.2 + chroma * 0.1) * edgeNoise);
    uvs.push(u, v);
    edges.push(1.18);
  }

  const haloParticleTarget = window.innerWidth < 760 ? 4800 : 7000;
  for (let index = 0; index < haloParticleTarget; index += 1) {
    const angle = Math.random() * Math.PI * 2;
    const t = Math.pow(Math.random(), 0.64);
    const sideBreak = 0.54 + Math.abs(Math.sin(angle)) * 0.46;
    const edgeRadius = 0.5 + t * 0.22 + Math.sin(angle * 5.0) * 0.026 + Math.sin(angle * 9.0) * 0.015 + (Math.random() - 0.5) * 0.052;
    const rawU = 0.5 + Math.cos(angle) * edgeRadius / 1.02;
    const rawV = 0.5 + Math.sin(angle) * edgeRadius / 1.18;
    const sampleU = THREE.MathUtils.clamp(rawU, 0.004, 0.996);
    const sampleV = THREE.MathUtils.clamp(rawV, 0.006, 0.994);
    const sx = Math.floor(sampleU * (sampleWidth - 1));
    const sy = Math.floor(sampleV * (sampleHeight - 1));
    const pixelIndex = (sy * sampleWidth + sx) * 4;
    const red = pixels[pixelIndex] / 255;
    const green = pixels[pixelIndex + 1] / 255;
    const blue = pixels[pixelIndex + 2] / 255;
    const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722;
    const density = 1 - t * 0.62;
    const x = (rawU - 0.5) * frame.width + (Math.random() - 0.5) * (0.035 + t * 0.06);
    const y = frame.centerY + (0.5 - rawV) * frame.height + (Math.random() - 0.5) * (0.03 + t * 0.06);
    const z = -0.04 + (Math.random() - 0.5) * 0.28 + density * 0.08;

    positions.push(x, y, z);
    colors.push(
      Math.min(1, 0.45 + luminance * 0.24),
      Math.min(1, 0.52 + luminance * 0.2),
      Math.min(1, 0.62 + luminance * 0.16)
    );
    sizes.push(0.12 + Math.random() * 0.32 + density * 0.12);
    seeds.push(Math.random() * 1000);
    alphas.push((0.035 + density * 0.11 + luminance * 0.04) * (0.48 + Math.random() * 0.24) * sideBreak);
    uvs.push(rawU, rawV);
    edges.push(1.85);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
  geometry.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 1));
  geometry.setAttribute("aAlpha", new THREE.Float32BufferAttribute(alphas, 1));
  geometry.setAttribute("aUv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("aEdge", new THREE.Float32BufferAttribute(edges, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexColors: true,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uMouse: { value: sceneState.mouse },
      uMouseStrength: { value: 0 }
    },
    vertexShader: `
      attribute float aSize;
      attribute float aSeed;
      attribute float aAlpha;
      attribute vec2 aUv;
      attribute float aEdge;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vLift;
      varying float vEdge;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform vec2 uMouse;
      uniform float uMouseStrength;

      void main() {
        vColor = color;
        vec3 p = position;
        float slowSwell = sin(aUv.x * 14.0 + aUv.y * 5.5 + uTime * 0.58 + aSeed * 0.018);
        float crossSwell = sin((aUv.x - aUv.y) * 24.0 - uTime * 0.34 + aSeed * 0.027);
        float pulseBand = sin(distance(aUv, vec2(0.5)) * 26.0 - uTime * 1.25 + aSeed * 0.011);
        float halo = smoothstep(1.2, 1.85, aEdge);
        float drift = slowSwell * 0.2 + crossSwell * 0.1 + pulseBand * 0.09;
        drift += halo * sin(aUv.x * 52.0 + aUv.y * 18.0 + uTime * 0.8 + aSeed * 0.013) * 0.12;
        float distanceToMouse = distance(position.xy, uMouse);
        float push = (1.0 - smoothstep(0.0, 0.48, distanceToMouse)) * uMouseStrength;
        float wake = sin(distanceToMouse * 10.8 - uTime * 2.4 + aSeed * 0.02) * exp(-distanceToMouse * 4.2) * uMouseStrength;
        vec2 away = normalize(position.xy - uMouse + vec2(0.001, 0.001));
        p.xy += away * (push * (0.26 + halo * 0.12) + wake * 0.03);
        p.z += drift + push * 0.54 + wake * 0.16;
        vLift = clamp(p.z + 0.42, 0.0, 1.25);
        vEdge = aEdge;
        vAlpha = aAlpha * (0.42 + vLift * 0.4) * mix(0.64 + min(aEdge, 1.0) * 0.32, 1.18, halo);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uPixelRatio * (0.68 + vLift * 0.5 + push * 0.28 + halo * 0.24);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      varying float vLift;
      varying float vEdge;

      void main() {
        vec2 center = gl_PointCoord - vec2(0.5);
        float distanceFromCenter = length(center);
        float alpha = 1.0 - smoothstep(0.22, 0.5, distanceFromCenter);
        float halo = smoothstep(1.2, 1.85, vEdge);
        vec3 memoryAsh = vec3(0.82, 0.87, 0.9);
        vec3 memoryBlue = vec3(0.7, 0.86, 1.0);
        vec3 color = mix(vColor * 0.92, memoryAsh, halo * 0.34 + vLift * 0.03);
        color = mix(color, memoryBlue, halo * 0.05);
        color += vec3(0.1, 0.11, 0.12) * smoothstep(0.74, 1.12, vLift);
        float edgeAlpha = mix(clamp(vEdge, 0.08, 1.0), 0.56, halo);
        gl_FragColor = vec4(color, alpha * vAlpha * edgeAlpha);
      }
    `
  });

  sceneState.imageParticles = new THREE.Points(geometry, material);
  sceneState.imageParticles.position.z = -0.6;
  sceneState.root.add(sceneState.imageParticles);
}

function createMemoryBloom() {
  const count = window.innerWidth < 760 ? 1400 : 3200;
  const positions = new Float32Array(count * 3);
  const angles = new Float32Array(count);
  const radii = new Float32Array(count);
  const seeds = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let index = 0; index < count; index += 1) {
    angles[index] = Math.random() * Math.PI * 2;
    radii[index] = Math.random() < 0.72
      ? 0.74 + Math.pow(Math.random(), 0.58) * 0.56
      : Math.pow(Math.random(), 0.82) * 0.82;
    seeds[index] = Math.random() * 1000;
    sizes[index] = 0.46 + Math.random() * 2.15;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aAngle", new THREE.BufferAttribute(angles, 1));
  geometry.setAttribute("aRadius", new THREE.BufferAttribute(radii, 1));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uCenter: { value: new THREE.Vector3(0, -1.8, 0.08) },
      uScale: { value: new THREE.Vector2(2.85, 0.92) },
      uEnergy: { value: 0 }
    },
    vertexShader: `
      attribute float aAngle;
      attribute float aRadius;
      attribute float aSeed;
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform vec3 uCenter;
      uniform vec2 uScale;
      uniform float uEnergy;
      varying float vRadius;
      varying float vEdge;
      varying float vMist;

      void main() {
        float lobe = 1.0
          + sin(aAngle * 5.0 + uTime * 0.46) * 0.16
          + sin(aAngle * 11.0 - uTime * 0.34 + aSeed) * 0.09;
        float breathing = 1.0 + sin(uTime * 1.45 + aSeed * 0.02) * (0.035 + uEnergy * 0.055);
        float radius = aRadius * lobe * breathing;
        vec2 shell = vec2(cos(aAngle), sin(aAngle)) * radius * uScale;
        shell.y += sin(aAngle * 3.0 + uTime * 0.38 + aSeed) * 0.08;
        shell.x += sin(aSeed + uTime * 0.28) * 0.045;
        vec3 p = uCenter + vec3(shell, sin(aAngle * 2.0 + uTime + aSeed) * 0.12);
        vRadius = aRadius;
        vEdge = smoothstep(0.68, 1.25, aRadius);
        vMist = 0.46 + sin(aSeed + uTime * 0.78) * 0.17 + uEnergy * 0.24;
        gl_PointSize = aSize * uPixelRatio * (0.92 + vEdge * 0.86 + uEnergy * 0.38);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying float vRadius;
      varying float vEdge;
      varying float vMist;

      void main() {
        vec2 center = gl_PointCoord - vec2(0.5);
        float core = 1.0 - smoothstep(0.12, 0.5, length(center));
        vec3 inner = vec3(0.28, 0.36, 0.46);
        vec3 outer = vec3(0.62, 0.72, 0.82);
        vec3 color = mix(inner, outer, vEdge);
        float alpha = core * mix(0.003, 0.018, vEdge) * vMist;
        gl_FragColor = vec4(color, alpha);
      }
    `
  });

  sceneState.memoryBloom = new THREE.Points(geometry, material);
  sceneState.memoryBloom.position.z = -0.15;
  sceneState.root.add(sceneState.memoryBloom);
  positionMemoryBloom();
}

function createGraceParticles() {
  const count = 1200;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const radii = new Float32Array(count);
  const heights = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let index = 0; index < count; index += 1) {
    seeds[index] = Math.random();
    radii[index] = Math.pow(Math.random(), 1.8) * 1.55;
    heights[index] = 0.8 + Math.random() * 3.15;
    sizes[index] = 2.4 + Math.random() * 4.6;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute("aRadius", new THREE.BufferAttribute(radii, 1));
  geometry.setAttribute("aHeight", new THREE.BufferAttribute(heights, 1));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uCenter: { value: new THREE.Vector3(0, -3.42, 0.1) }
    },
    vertexShader: `
      attribute float aSeed;
      attribute float aRadius;
      attribute float aHeight;
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform vec3 uCenter;
      varying float vLife;

      void main() {
        float life = fract(aSeed + uTime * (0.055 + aSeed * 0.035));
        float angle = aSeed * 31.416 + life * 8.0 + sin(uTime * 0.65 + aSeed * 10.0) * 0.4;
        float radius = aRadius * (1.0 - life * 0.52) + sin(life * 18.0 + aSeed) * 0.03;
        vec3 p = uCenter;
        p.x += cos(angle) * radius;
        p.y += life * aHeight + sin(angle * 1.7 + uTime) * 0.05;
        p.z += sin(angle) * radius * 0.18;
        vLife = life;
        gl_PointSize = aSize * uPixelRatio * (1.15 - life * 0.48);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying float vLife;

      void main() {
        vec2 center = gl_PointCoord - vec2(0.5);
        float distanceFromCenter = length(center);
        float alpha = 1.0 - smoothstep(0.08, 0.5, distanceFromCenter);
        vec3 color = mix(vec3(1.0, 0.68, 0.2), vec3(1.0, 0.93, 0.58), 1.0 - vLife);
        gl_FragColor = vec4(color, alpha * (1.0 - smoothstep(0.72, 1.0, vLife)));
      }
    `
  });

  sceneState.graceParticles = new THREE.Points(geometry, material);
  sceneState.root.add(sceneState.graceParticles);
}

function createGraceRibbon() {
  const count = 420;
  const positions = new Float32Array(count * 3);
  const indexes = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let index = 0; index < count; index += 1) {
    indexes[index] = index / (count - 1);
    sizes[index] = 1.8 + Math.random() * 2.6;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aIndex", new THREE.BufferAttribute(indexes, 1));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uWorldWidth: { value: sceneState.worldWidth },
      uCenter: { value: new THREE.Vector3(0, -3.58, 0.18) }
    },
    vertexShader: `
      attribute float aIndex;
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uWorldWidth;
      uniform vec3 uCenter;
      varying float vIndex;

      void main() {
        vIndex = aIndex;
        float span = min(uWorldWidth * 0.42, 5.1);
        float x = mix(-span * 0.2, span, aIndex);
        float wave = sin(aIndex * 15.0 + uTime * 1.4) * 0.08 + sin(aIndex * 37.0 - uTime * 0.8) * 0.035;
        vec3 p = uCenter + vec3(x, wave + aIndex * 0.45, sin(aIndex * 12.0 + uTime) * 0.08);
        gl_PointSize = aSize * uPixelRatio * (0.75 + sin(aIndex * 40.0 + uTime * 3.0) * 0.25);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying float vIndex;

      void main() {
        vec2 center = gl_PointCoord - vec2(0.5);
        float alpha = 1.0 - smoothstep(0.18, 0.5, length(center));
        float fade = smoothstep(0.0, 0.14, vIndex) * (1.0 - smoothstep(0.86, 1.0, vIndex));
        gl_FragColor = vec4(1.0, 0.86, 0.42, alpha * fade * 0.78);
      }
    `
  });

  sceneState.graceRibbon = new THREE.Points(geometry, material);
  sceneState.root.add(sceneState.graceRibbon);
}

function createGraceCore() {
  const spriteTexture = createGlowTexture();
  const coreMaterial = new THREE.SpriteMaterial({
    map: spriteTexture,
    color: 0xffd878,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  sceneState.graceCore = new THREE.Sprite(coreMaterial);
  sceneState.root.add(sceneState.graceCore);

  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0xffd778,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  for (let index = 0; index < 3; index += 1) {
    const geometry = new THREE.RingGeometry(0.55 + index * 0.28, 0.57 + index * 0.28, 96);
    const ring = new THREE.Mesh(geometry, ringMaterial.clone());
    ring.rotation.x = Math.PI * 0.62;
    sceneState.graceRings.push(ring);
    sceneState.root.add(ring);
  }

  positionGraceEffects();
}

function createVoiceSwarm({ palette, side, seed }) {
  const count = window.innerWidth < 760 ? 360 : 680;
  const positions = new Float32Array(count * 3);
  const indexes = new Float32Array(count);
  const scatters = new Float32Array(count);
  const seeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const layers = new Float32Array(count);

  for (let index = 0; index < count; index += 1) {
    const column = Math.floor(Math.random() * 68);
    indexes[index] = THREE.MathUtils.clamp((column + (Math.random() - 0.5) * 1.15) / 67, 0, 1);
    scatters[index] = (Math.random() * 2 - 1) * Math.pow(Math.random(), 0.48);
    seeds[index] = seed + Math.random() * 1000;
    sizes[index] = 1.25 + Math.random() * 3.8;
    layers[index] = Math.random();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aIndex", new THREE.BufferAttribute(indexes, 1));
  geometry.setAttribute("aScatter", new THREE.BufferAttribute(scatters, 1));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aLayer", new THREE.BufferAttribute(layers, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uEnergy: { value: 0.045 },
      uMode: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uAnchor: { value: new THREE.Vector3(0, -2.8, 0.42) },
      uSide: { value: side },
      uColorA: { value: new THREE.Color(palette.inner) },
      uColorB: { value: new THREE.Color(palette.outer) }
    },
    vertexShader: `
      attribute float aIndex;
      attribute float aScatter;
      attribute float aSeed;
      attribute float aSize;
      attribute float aLayer;
      uniform float uTime;
      uniform float uEnergy;
      uniform float uMode;
      uniform float uPixelRatio;
      uniform vec3 uAnchor;
      uniform float uSide;
      varying float vAlpha;
      varying float vColorMix;

      void main() {
        float t = aIndex;
        float envelope = pow(max(sin(t * 3.1415926), 0.0), 0.52);
        float speaking = step(1.5, uMode);
        float thinking = step(0.5, uMode) * (1.0 - speaking);
        float modeTempo = mix(1.15, 3.05, thinking) + speaking * 5.4;
        float fine = sin(t * 72.0 - uTime * (1.5 + modeTempo) + aSeed * 0.37) * mix(0.15, 0.34, speaking);
        float broad = sin(t * 15.0 + uTime * (0.72 + modeTempo * 0.42) + aSeed) * mix(0.34, 0.72, uEnergy);
        float cross = sin((t + aScatter * 0.08) * 29.0 - uTime * (0.6 + modeTempo * 0.34) + aSeed * 0.19) * 0.2;
        float flicker = 0.54 + sin(uTime * (1.4 + aLayer * 5.2) + aSeed) * 0.46;
        float wave = broad + fine + cross;
        float width = mix(0.62, 1.62, uEnergy) * mix(0.78, 1.0, envelope);
        float amplitude = mix(0.045, 0.44, uEnergy) * envelope * (0.62 + abs(wave) * 0.48);
        float outer = smoothstep(0.54, 1.0, abs(aScatter));
        float sparkLayer = smoothstep(0.76, 1.0, aLayer);
        float spill = outer * mix(0.035, 0.24, uEnergy);
        float life = fract(aSeed * 0.021 + uTime * (0.055 + uEnergy * (0.16 + speaking * 0.26)));
        float burst = sin(life * 3.1415926);
        float orbitAngle = aSeed + uTime * (0.18 + modeTempo * 0.12) + t * 6.2831853 * uSide;
        vec2 orbit = vec2(cos(orbitAngle), sin(orbitAngle * 1.27)) * outer * (0.035 + uEnergy * 0.18) * (0.45 + sparkLayer);
        vec3 p = uAnchor;
        p.x += (t - 0.5) * width * uSide;
        p.x += (orbit.x + (life - 0.5) * sparkLayer * uEnergy * 0.28) * uSide;
        p.y += (wave * amplitude + aScatter * (amplitude + spill)) * (0.72 + flicker * 0.28);
        p.y += orbit.y + burst * sparkLayer * uEnergy * 0.18;
        p.z += sin(t * 8.0 + uTime * 0.54 + aSeed) * mix(0.018, 0.16, uEnergy) + aLayer * 0.14 + burst * sparkLayer * 0.12;

        float stream = fract(aSeed * 0.013 + uTime * (0.055 + uEnergy * 0.15));
        p.x += (stream - 0.5) * uSide * uEnergy * 0.18 * (0.25 + aLayer);
        p.y += stream * uEnergy * 0.11;

        vColorMix = outer * 0.58 + aLayer * 0.28 + burst * sparkLayer * 0.14;
        vAlpha = (0.025 + uEnergy * 0.5) * (0.38 + flicker * 0.62) * (0.36 + envelope * 0.86) * mix(1.0, 0.62, sparkLayer);
        gl_PointSize = aSize * uPixelRatio * (0.62 + uEnergy * 0.92 + envelope * 0.32 + sparkLayer * burst * 0.72);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying float vAlpha;
      varying float vColorMix;

      void main() {
        vec2 center = gl_PointCoord - vec2(0.5);
        float distanceFromCenter = length(center);
        float core = 1.0 - smoothstep(0.12, 0.5, distanceFromCenter);
        float spark = 1.0 - smoothstep(0.0, 0.22, distanceFromCenter);
        vec3 color = mix(uColorA, uColorB, vColorMix);
        gl_FragColor = vec4(color + spark * 0.18, core * vAlpha);
      }
    `
  });

  const points = new THREE.Points(geometry, material);
  const swarm = {
    points,
    side,
    energy: 0.045,
    targetEnergy: 0.045,
    mode: "idle",
    setActivity(active, mode = "idle") {
      this.targetEnergy = active ? 1 : 0.045;
      this.mode = active ? mode : "idle";
      material.uniforms.uMode.value = mode === "speaking" ? 2 : mode === "thinking" ? 1 : 0;
    },
    update(time) {
      const ease = this.targetEnergy > this.energy ? 0.1 : 0.055;
      this.energy += (this.targetEnergy - this.energy) * ease;
      material.uniforms.uTime.value = time;
      material.uniforms.uEnergy.value = this.energy;
    },
    setAnchor(x, y, z = 0.48) {
      material.uniforms.uAnchor.value.set(x, y, z);
    },
    setPixelRatio() {
      material.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
    }
  };

  return swarm;
}

function createSceneVoiceSwarms() {
  sceneState.voiceSwarmGroup = new THREE.Group();
  sceneState.voiceSwarmGroup.position.z = 0.12;
  sceneState.root.add(sceneState.voiceSwarmGroup);

  voiceMeters.player = createVoiceSwarm({
    side: 1,
    seed: 11.3,
    palette: {
      inner: 0xeaffff,
      outer: 0x66ebd3
    }
  });
  voiceMeters.melina = createVoiceSwarm({
    side: -1,
    seed: 37.9,
    palette: {
      inner: 0xfff8dd,
      outer: 0xffd16a
    }
  });

  sceneState.voiceSwarmGroup.add(voiceMeters.player.points);
  sceneState.voiceSwarmGroup.add(voiceMeters.melina.points);
  positionVoiceSwarms();
}

function positionVoiceSwarms() {
  if (!sceneState.voiceSwarmGroup || !voiceMeters.player?.setAnchor || !voiceMeters.melina?.setAnchor) {
    return;
  }

  const isMobile = window.innerWidth < 760;
  const sideOffset = isMobile ? sceneState.worldWidth * 0.31 : sceneState.worldWidth * 0.39;
  const verticalBand = isMobile ? -sceneState.worldHeight * 0.09 : -sceneState.worldHeight * 0.15;
  const playerX = -Math.min(Math.max(sideOffset, 2.6), sceneState.worldWidth * 0.45);
  const melinaX = Math.min(Math.max(sideOffset, 2.6), sceneState.worldWidth * 0.45);
  const playerY = verticalBand - (isMobile ? 0.08 : 0.12);
  const melinaY = verticalBand + (isMobile ? 0.08 : 0.1);
  voiceMeters.player.setAnchor(playerX, playerY, 0.36);
  voiceMeters.melina.setAnchor(melinaX, melinaY, 0.36);
  voiceMeters.player.setPixelRatio();
  voiceMeters.melina.setPixelRatio();
}

function createGlowTexture() {
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const glowContext = glowCanvas.getContext("2d");
  const gradient = glowContext.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255, 245, 190, 1)");
  gradient.addColorStop(0.18, "rgba(255, 215, 116, 0.88)");
  gradient.addColorStop(0.5, "rgba(232, 180, 78, 0.24)");
  gradient.addColorStop(1, "rgba(232, 180, 78, 0)");
  glowContext.fillStyle = gradient;
  glowContext.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(glowCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function positionGraceEffects() {
  const centerY = -sceneState.worldHeight * 0.36;
  const center = new THREE.Vector3(0, centerY, 0.32);

  if (sceneState.graceParticles) {
    sceneState.graceParticles.material.uniforms.uCenter.value.copy(center);
  }

  if (sceneState.graceRibbon) {
    sceneState.graceRibbon.material.uniforms.uCenter.value.set(center.x - 0.05, center.y - 0.1, center.z);
    sceneState.graceRibbon.material.uniforms.uWorldWidth.value = sceneState.worldWidth;
  }

  if (sceneState.graceCore) {
    sceneState.graceCore.position.copy(center);
    sceneState.graceCore.scale.set(1.18, 1.9, 1);
  }

  sceneState.graceRings.forEach((ring, index) => {
    ring.position.set(center.x, center.y - 0.12, center.z - 0.08 + index * 0.02);
    ring.scale.setScalar(0.72 + index * 0.24);
  });
}

function positionMemoryBloom() {
  if (!sceneState.memoryBloom) {
    return;
  }

  const frame = getMemoryFrameBounds();
  const scaleX = frame.width * (window.innerWidth < 760 ? 0.48 : 0.5);
  const scaleY = frame.height * (window.innerWidth < 760 ? 0.5 : 0.52);
  sceneState.memoryBloom.material.uniforms.uCenter.value.set(0, frame.centerY, 0.04);
  sceneState.memoryBloom.material.uniforms.uScale.value.set(scaleX, scaleY);
}

function bindScenePointer() {
  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * sceneState.worldWidth;
    const y = (0.5 - (event.clientY - rect.top) / rect.height) * sceneState.worldHeight;
    sceneState.mouseTarget.set(x, y);
    sceneState.pointerInside = true;
  });

  canvas.addEventListener("pointerleave", () => {
    sceneState.pointerInside = false;
  });
}

function animateThreeScene() {
  const elapsed = sceneState.clock.getElapsedTime();
  sceneState.mouse.lerp(sceneState.mouseTarget, 0.055);
  sceneState.mouseStrength = THREE.MathUtils.lerp(sceneState.mouseStrength, sceneState.pointerInside ? 1 : 0, 0.045);
  sceneState.voiceEnergy = THREE.MathUtils.lerp(sceneState.voiceEnergy, sceneState.voiceTargetEnergy, 0.08);

  if (sceneState.imageParticles) {
    sceneState.imageParticles.material.uniforms.uTime.value = elapsed;
    sceneState.imageParticles.material.uniforms.uMouse.value.copy(sceneState.mouse);
    sceneState.imageParticles.material.uniforms.uMouseStrength.value = sceneState.mouseStrength;
  }

  if (sceneState.backgroundPlane?.material?.uniforms?.uTime) {
    sceneState.backgroundPlane.material.uniforms.uTime.value = elapsed;
  }

  if (sceneState.memoryBloom) {
    sceneState.memoryBloom.material.uniforms.uTime.value = elapsed;
    sceneState.memoryBloom.material.uniforms.uEnergy.value = sceneState.voiceEnergy;
    sceneState.memoryBloom.rotation.z = Math.sin(elapsed * 0.18) * 0.035;
  }

  if (sceneState.graceParticles) {
    sceneState.graceParticles.material.uniforms.uTime.value = elapsed;
  }

  if (sceneState.graceRibbon) {
    sceneState.graceRibbon.material.uniforms.uTime.value = elapsed;
  }

  voiceMeters.player?.update?.(elapsed);
  voiceMeters.melina?.update?.(elapsed);

  if (sceneState.graceCore) {
    const pulse = 1 + Math.sin(elapsed * 2.4) * 0.08;
    sceneState.graceCore.scale.set(1.18 * pulse, 1.9 * pulse, 1);
    sceneState.graceCore.material.opacity = 0.8 + Math.sin(elapsed * 3.1) * 0.12;
  }

  sceneState.graceRings.forEach((ring, index) => {
    ring.rotation.z = elapsed * (0.08 + index * 0.035);
    ring.material.opacity = 0.18 + Math.sin(elapsed * 1.3 + index) * 0.06;
  });

  sceneState.renderer.render(sceneState.root, sceneState.camera);
  requestAnimationFrame(animateThreeScene);
}

function populateVoices() {
  voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  const previousValue = voiceSelect.value || LOCAL_MELINA_VOICE;
  voiceSelect.innerHTML = "";

  const localOption = document.createElement("option");
  localOption.value = LOCAL_MELINA_VOICE;
  localOption.textContent = "Melina 本地声线";
  voiceSelect.appendChild(localOption);

  const fallback = document.createElement("option");
  fallback.value = "";
  fallback.textContent = voices.length ? "系统默认声线" : "字幕模式";
  voiceSelect.appendChild(fallback);

  voices
    .filter((voice) => /zh|ja|en/i.test(`${voice.lang} ${voice.name}`))
    .forEach((voice, index) => {
      const option = document.createElement("option");
      option.value = `${voice.name}::${voice.lang}::${index}`;
      option.textContent = `${voice.name} (${voice.lang})`;
      voiceSelect.appendChild(option);
    });

  voiceSelect.value = [...voiceSelect.options].some((option) => option.value === previousValue)
    ? previousValue
    : LOCAL_MELINA_VOICE;
}

function pick(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function sanitizePrompt(value) {
  return value
    .replace(/\s+/g, " ")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, 72);
}

function composeReply(rawPrompt) {
  const prompt = sanitizePrompt(rawPrompt) || "沉默";
  const spokenPrompt = prompt.replace(/[。！？?.,，、；;:：]+$/u, "");
  const opening = pick(localOpenings).replace("{prompt}", spokenPrompt);
  const body = pick(localPaths);
  const turn = pick(localTurns);
  const closing = pick(localClosings);

  if (/火|燃|烧|光|赐福/.test(prompt)) {
    return `${opening} 火会吞噬，也会照亮。许多人只记得它夺走了什么，却忘了在最冷的时候，正是它让人看清彼此的脸。${turn} ${closing}`;
  }

  if (/树|黄金|赐福|指引|王/.test(prompt)) {
    return `${opening} 黄金的影子曾铺满大地，可越明亮的冠冕，越容易让人看不见脚边的裂缝。${turn} ${closing}`;
  }

  if (/我|玩家|褪色|命运|选择/.test(prompt)) {
    return `${opening} 命运会给人许多名字，但名字并不会替你走路。你真正拥有的，是下一次抬头时仍愿意看向哪里。${turn} ${closing}`;
  }

  return `${opening} ${body} ${turn} ${closing}`;
}

function appendLine(role, text) {
  const article = document.createElement("article");
  article.className = `line ${role === "user" ? "line-user" : "line-melina"}`;

  const label = document.createElement("span");
  label.textContent = role === "user" ? "你" : "Melina";

  const paragraph = document.createElement("p");
  paragraph.textContent = text;

  article.append(label, paragraph);
  transcript.appendChild(article);
  transcript.scrollTop = transcript.scrollHeight;
}

function updateVoiceMeters() {
  const playerActive = meterState.playerTyping || meterState.playerSpeaking;
  const melinaActive = meterState.melinaThinking || meterState.melinaSubtitle || meterState.melinaSpeaking;
  const playerMode = meterState.playerSpeaking ? "speaking" : "typing";
  const melinaMode = meterState.melinaSpeaking ? "speaking" : meterState.melinaThinking ? "thinking" : "typing";
  playerMeter.classList.toggle("active", playerActive);
  melinaMeter.classList.toggle("active", melinaActive);
  voiceMeters.player?.setActivity(playerActive, playerMode);
  voiceMeters.melina?.setActivity(melinaActive, melinaMode);
  sceneState.voiceTargetEnergy = playerActive || melinaActive ? 1 : 0;
}

function setMeterState(key, value) {
  if (meterState[key] === value) {
    return;
  }

  meterState[key] = value;
  updateVoiceMeters();
}

function pulsePlayerMeter(duration = 900) {
  window.clearTimeout(playerTypingTimer);
  setMeterState("playerTyping", true);
  playerTypingTimer = window.setTimeout(() => {
    if (!promptInput.value.trim()) {
      setMeterState("playerTyping", false);
    }
  }, duration);
}

function setReplying(nextValue) {
  isReplying = nextValue;
  promptInput.disabled = nextValue;
  sendButton.disabled = nextValue;
  sendButton.setAttribute("aria-busy", String(nextValue));
  setMeterState("melinaThinking", nextValue);
}

function autoSizeInput() {
  promptInput.style.height = "auto";
  promptInput.style.height = `${Math.min(promptInput.scrollHeight, 128)}px`;
}

function splitLongSubtitlePart(part, maxCharacters) {
  const pieces = [];
  let remaining = part.trim();

  while (remaining.length > maxCharacters) {
    let cut = Math.max(
      remaining.lastIndexOf("，", maxCharacters),
      remaining.lastIndexOf("、", maxCharacters),
      remaining.lastIndexOf("；", maxCharacters),
      remaining.lastIndexOf(" ", maxCharacters)
    );

    if (cut < Math.floor(maxCharacters * 0.45)) {
      cut = maxCharacters;
    } else {
      cut += 1;
    }

    pieces.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }

  if (remaining) {
    pieces.push(remaining);
  }

  return pieces;
}

function splitSubtitleText(text) {
  const maxCharacters = window.matchMedia("(max-width: 760px)").matches ? 28 : 38;
  const sentences = text.match(/[^。！？!?；;]+[。！？!?；;]?/g) || [text];
  const parts = sentences.flatMap((sentence) => splitLongSubtitlePart(sentence, maxCharacters));
  const segments = [];
  let current = "";

  for (const part of parts) {
    if (!current) {
      current = part;
      continue;
    }

    if ((current + part).length <= maxCharacters) {
      current += part;
    } else {
      segments.push(current);
      current = part;
    }
  }

  if (current) {
    segments.push(current);
  }

  return segments.length ? segments : [text];
}

function splitSpeechText(text, desiredCount) {
  const cleaned = String(text || "").replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return [];
  }

  const sentences = cleaned.match(/[^.!?]+[.!?]?/g)?.map((item) => item.trim()).filter(Boolean) || [cleaned];
  if (desiredCount <= 1 || sentences.length <= 1) {
    return [cleaned];
  }

  if (sentences.length <= desiredCount) {
    return [...sentences, ...Array(desiredCount - sentences.length).fill("")];
  }

  const result = [];
  for (let index = 0; index < desiredCount; index += 1) {
    const start = Math.floor((index * sentences.length) / desiredCount);
    const end = Math.floor(((index + 1) * sentences.length) / desiredCount);
    const piece = sentences.slice(start, Math.max(start + 1, end)).join(" ").trim();
    result.push(piece);
  }

  return result;
}

function clearSubtitlePlayback({ cancelSpeech = true } = {}) {
  window.clearInterval(subtitleTimer);
  window.clearTimeout(autoAdvanceTimer);
  subtitle.classList.remove("awaiting");
  awaitingSubtitleAdvance = false;
  typingSubtitle = false;
  activeSubtitleSegment = "";
  subtitleSpeechSegments = [];
  setMeterState("melinaSubtitle", false);

  if (cancelSpeech && window.speechSynthesis) {
    localTtsRunId += 1;
    stopMelinaAudio();
    window.speechSynthesis.cancel();
    setMeterState("melinaSpeaking", false);
  }
}

function typeSubtitleSegment(text, onComplete) {
  window.clearInterval(subtitleTimer);
  subtitleText.textContent = "";
  let index = 0;
  const chunk = Math.max(1, Math.round(text.length / 44));
  typingSubtitle = true;
  activeSubtitleSegment = text;
  setMeterState("melinaSubtitle", true);

  subtitleTimer = window.setInterval(() => {
    index += chunk;
    subtitleText.textContent = text.slice(0, index);
    if (index >= text.length) {
      window.clearInterval(subtitleTimer);
      subtitleText.textContent = text;
      typingSubtitle = false;
      setMeterState("melinaSubtitle", false);
      onComplete();
    }
  }, 34);
}

function completeCurrentSubtitle() {
  if (!typingSubtitle) {
    return false;
  }

  window.clearInterval(subtitleTimer);
  subtitleText.textContent = activeSubtitleSegment;
  typingSubtitle = false;
  setMeterState("melinaSubtitle", false);
  markSubtitleAwaiting();
  return true;
}

function markSubtitleAwaiting() {
  awaitingSubtitleAdvance = true;
  subtitle.classList.add("awaiting");
}

function maybeAutoAdvance(runId, speechDone, typeDone) {
  if (!autoplayEnabled || !speechDone.done || !typeDone.done || runId !== subtitleRunId) {
    return;
  }

  window.clearTimeout(autoAdvanceTimer);
  autoAdvanceTimer = window.setTimeout(() => advanceSubtitleSegment(), 420);
}

function startSubtitleSequence(text, speechText = text) {
  subtitleRunId += 1;
  const runId = subtitleRunId;
  clearSubtitlePlayback();
  subtitleSegments = splitSubtitleText(text);
  subtitleSpeechSegments = splitSpeechText(speechText, subtitleSegments.length);
  subtitleSegmentIndex = 0;
  playSubtitleSegment(runId);
}

function playSubtitleSegment(runId = subtitleRunId) {
  if (runId !== subtitleRunId) {
    return;
  }

  clearSubtitlePlayback();

  if (subtitleSegmentIndex >= subtitleSegments.length) {
    return;
  }

  const segment = subtitleSegments[subtitleSegmentIndex];
  const speechSegment = subtitleSpeechSegments[subtitleSegmentIndex] ?? segment;
  const speechDone = { done: false };
  const typeDone = { done: false };

  typeSubtitleSegment(segment, () => {
    typeDone.done = true;
    markSubtitleAwaiting();
    maybeAutoAdvance(runId, speechDone, typeDone);
  });

  if (speechSegment) {
    speak(speechSegment, () => {
      speechDone.done = true;
      maybeAutoAdvance(runId, speechDone, typeDone);
    });
  } else {
    speechDone.done = true;
  }
}

function advanceSubtitleSegment() {
  if (completeCurrentSubtitle()) {
    return;
  }

  if (!awaitingSubtitleAdvance) {
    return;
  }

  window.clearTimeout(autoAdvanceTimer);
  subtitleSegmentIndex += 1;

  if (subtitleSegmentIndex >= subtitleSegments.length) {
    awaitingSubtitleAdvance = false;
    subtitle.classList.remove("awaiting");
    return;
  }

  playSubtitleSegment();
}

function streamSubtitle(text, speechText = text) {
  startSubtitleSequence(text, speechText);
}

function setSubtitleMoment(text) {
  clearSubtitlePlayback();
  subtitleText.textContent = text;
}

function stopMelinaAudio() {
  if (!currentAudio) {
    return;
  }

  currentAudio.pause();
  currentAudio.removeAttribute("src");
  currentAudio.load();
  currentAudio = null;
}

async function speakWithLocalMelina(text, onEnd) {
  const runId = (localTtsRunId += 1);
  stopMelinaAudio();
  window.speechSynthesis?.cancel();
  setMeterState("playerSpeaking", false);
  setMeterState("melinaSpeaking", true);

  try {
    const response = await fetch("/api/tts/melina", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ text })
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.audioUrl) {
      throw new Error(data.message || "Melina local TTS is not ready.");
    }

    if (runId !== localTtsRunId) {
      return;
    }

    const audio = new Audio(data.audioUrl);
    currentAudio = audio;
    audio.onended = () => {
      if (runId !== localTtsRunId) {
        return;
      }
      currentAudio = null;
      setMeterState("melinaSpeaking", false);
      onEnd();
    };
    audio.onerror = () => {
      if (runId !== localTtsRunId) {
        return;
      }
      currentAudio = null;
      setMeterState("melinaSpeaking", false);
      onEnd();
    };
    await audio.play();
  } catch (error) {
    if (runId !== localTtsRunId) {
      return;
    }
    console.warn("Falling back to system TTS:", error.message);
    setMeterState("melinaSpeaking", false);
    speakWithSystemVoice(text, onEnd);
  }
}

function speakWithSystemVoice(text, onEnd = () => {}) {
  if (!speechEnabled || !window.speechSynthesis) {
    const readingDelay = Math.min(2600, Math.max(850, text.length * 78));
    window.setTimeout(onEnd, readingDelay);
    return;
  }

  localTtsRunId += 1;
  stopMelinaAudio();
  window.speechSynthesis.cancel();
  setMeterState("playerSpeaking", false);
  currentUtterance = new SpeechSynthesisUtterance(text);
  currentUtterance.lang = "zh-CN";
  currentUtterance.rate = 0.82;
  currentUtterance.pitch = 0.72;
  currentUtterance.volume = 0.92;
  setMeterState("melinaSpeaking", true);
  currentUtterance.onend = () => {
    setMeterState("melinaSpeaking", false);
    onEnd();
  };
  currentUtterance.onerror = () => {
    setMeterState("melinaSpeaking", false);
    onEnd();
  };

  const selected = voiceSelect.value;
  if (selected && selected !== LOCAL_MELINA_VOICE) {
    const [name, lang] = selected.split("::");
    const match = voices.find((voice) => voice.name === name && voice.lang === lang);
    if (match) {
      currentUtterance.voice = match;
      currentUtterance.lang = match.lang;
    }
  }

  window.speechSynthesis.speak(currentUtterance);
}

function speak(text, onEnd = () => {}) {
  if (!speechEnabled) {
    const readingDelay = Math.min(2600, Math.max(850, text.length * 78));
    window.setTimeout(onEnd, readingDelay);
    return;
  }

  if (voiceSelect.value === LOCAL_MELINA_VOICE && window.Audio && window.fetch) {
    speakWithLocalMelina(text, onEnd);
    return;
  }

  speakWithSystemVoice(text, onEnd);
}

function speakPlayer(text) {
  if (!playerSpeechEnabled || !window.speechSynthesis) {
    pulsePlayerMeter(650);
    return;
  }

  playerUtterance = new SpeechSynthesisUtterance(text);
  playerUtterance.lang = "zh-CN";
  playerUtterance.rate = 0.95;
  playerUtterance.pitch = 0.95;
  playerUtterance.volume = 0.78;
  setMeterState("playerSpeaking", true);
  playerUtterance.onend = () => setMeterState("playerSpeaking", false);
  playerUtterance.onerror = () => setMeterState("playerSpeaking", false);
  window.speechSynthesis.speak(playerUtterance);
}

async function requestMelinaReply(userText) {
  const response = await fetch("/api/melina", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: userText,
      history: conversationHistory.slice(-8)
    })
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Kimi API request failed.");
  }

  if (!data.reply) {
    throw new Error("Kimi returned an empty reply.");
  }

  return {
    reply: data.reply,
    voiceText: data.voiceText || data.voice_text || ""
  };
}

async function replyToPrompt(value) {
  if (isReplying) {
    return;
  }

  const userText = sanitizePrompt(value);
  if (!userText) {
    promptInput.focus();
    return;
  }

  appendLine("user", userText);
  conversationHistory.push({ role: "user", content: userText });
  setMeterState("playerTyping", false);
  setReplying(true);
  setSubtitleMoment("...");
  speakPlayer(userText);

  let reply = "";
  let voiceText = "";
  try {
    const melinaResponse = await requestMelinaReply(userText);
    reply = melinaResponse.reply;
    voiceText = melinaResponse.voiceText;
  } catch (error) {
    console.warn("Falling back to local Melina reply:", error.message);
    reply = composeReply(userText);
    voiceText = "";
  } finally {
    setReplying(false);
    promptInput.focus();
  }

  conversationHistory.push({ role: "assistant", content: reply });
  if (conversationHistory.length > 10) {
    conversationHistory.splice(0, conversationHistory.length - 10);
  }

  appendLine("melina", reply);
  streamSubtitle(reply, voiceText || reply);
}

composer.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = promptInput.value;
  promptInput.value = "";
  autoSizeInput();
  replyToPrompt(value);
});

promptInput.addEventListener("input", () => {
  autoSizeInput();
  pulsePlayerMeter(900);
});

promptInput.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.shiftKey) {
    pulsePlayerMeter(760);
  }

  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    composer.requestSubmit();
  }
});

promptInput.addEventListener("focus", () => {
  if (promptInput.value.trim()) {
    pulsePlayerMeter(900);
  }
});

promptInput.addEventListener("blur", () => {
  if (!promptInput.value.trim() && !meterState.playerSpeaking) {
    setMeterState("playerTyping", false);
  }
});

voiceToggle.addEventListener("click", () => {
  speechEnabled = !speechEnabled;
  voiceToggle.setAttribute("aria-pressed", String(speechEnabled));
  if (!speechEnabled) {
    localTtsRunId += 1;
    stopMelinaAudio();
  }
  if (!speechEnabled && window.speechSynthesis) {
    window.speechSynthesis.cancel();
    setMeterState("melinaSpeaking", false);
  }
});

playerTtsToggle.addEventListener("click", () => {
  playerSpeechEnabled = !playerSpeechEnabled;
  playerTtsToggle.setAttribute("aria-pressed", String(playerSpeechEnabled));
  if (!playerSpeechEnabled && window.speechSynthesis) {
    window.speechSynthesis.cancel();
    setMeterState("playerSpeaking", false);
  }
});

subtitleToggle.addEventListener("click", () => {
  subtitlesEnabled = !subtitlesEnabled;
  subtitleToggle.setAttribute("aria-pressed", String(subtitlesEnabled));
  subtitle.hidden = !subtitlesEnabled;
});

autoplayToggle.addEventListener("click", () => {
  autoplayEnabled = !autoplayEnabled;
  autoplayToggle.setAttribute("aria-pressed", String(autoplayEnabled));
  if (autoplayEnabled && awaitingSubtitleAdvance) {
    advanceSubtitleSegment();
  }
});

document.addEventListener("click", (event) => {
  if (autoplayEnabled) {
    return;
  }

  if (event.target.closest("button, textarea, select, a, .dialogue-shell")) {
    return;
  }

  advanceSubtitleSegment();
});

document.addEventListener("keydown", (event) => {
  if (autoplayEnabled || event.target.closest("textarea, select, input, button")) {
    return;
  }

  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    advanceSubtitleSegment();
  }
});

voiceSelect.addEventListener("change", () => {
  localTtsRunId += 1;
  stopMelinaAudio();
  if (currentUtterance && window.speechSynthesis?.speaking) {
    window.speechSynthesis.cancel();
  }
});

window.addEventListener("resize", () => {
  resizeThreeScene();
});

if (window.speechSynthesis) {
  populateVoices();
  window.speechSynthesis.addEventListener("voiceschanged", populateVoices);
} else {
  populateVoices();
}

initThreeScene();
streamSubtitle("在火光变得安静之前，先说出你的疑问。");
promptInput.focus();
