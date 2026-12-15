import { previewMap } from "./tracker";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export function mount(motion: MediaQueryList) {
  const stage = document.querySelector<HTMLElement>("#stage")!;
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  const canvas = renderer.domElement;
  const scene = new T.Scene(),
    desk = new T.Group();
  scene.add(desk);
  const camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 80);
  camera.position.set(6.6, 6.7, 12);
  camera.lookAt(0, 1.83, 0);
  const sun = new T.DirectionalLight(0xfff4df, 2.15);
  sun.position.set(-5, 9, 5);
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xc2ac9a, 1.65));
  const rim = new T.DirectionalLight(0xfff3d7, 1.25);
  rim.position.set(3, 5, -6);
  scene.add(rim);
  const cream = 0xe2dac7,
    light = 0xf6f0dc,
    trim = 0xb4a995,
    dark = 0x312e29,
    orange = 0xff5616;
  const materials = new Map<number, T.MeshStandardMaterial>();
  function mat(color: number) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: 0.72 }),
      );
    return materials.get(color)!;
  }
  function box(
    parent: T.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    c: number,
    r = 0.03,
  ) {
    const mesh = new T.Mesh(
      r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d),
      mat(c),
    );
    parent.add(mesh);
    mesh.position.set(x, y, z);
    return mesh;
  }
  function wire(points: number[][], radius = 0.026, color = 0x817868) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
    );
    desk.add(
      new T.Mesh(
        new T.TubeGeometry(curve, points.length * 4, radius, 8, false),
        mat(color),
      ),
    );
  }
  // Layered soft contact shadows stay attached when the workspace rotates.
  const shade = document.createElement("canvas");
  shade.width = shade.height = 256;
  const ctx = shade.getContext("2d")!;
  ctx.filter = "blur(19px)";
  ctx.fillRect(42, 42, 172, 172);
  const mask = new T.CanvasTexture(shade);
  function shadow(w: number, d: number, x: number, z: number, opacity: number) {
    const plane = new T.Mesh(
      new T.PlaneGeometry(w * 1.49, d * 1.49),
      new T.MeshBasicMaterial({
        map: mask,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, 0.002, z);
    desk.add(plane);
  }
  shadow(3.9, 3.1, 0.35, -0.86, 0.24);
  shadow(3.15, 2.55, 0, -0.7, 0.6);
  shadow(3.8, 1.25, -0.18, 1.84, 0.29);
  shadow(0.78, 1, 2.35, 1.63, 0.36);
  const pc = new T.Group();
  desk.add(pc);
  pc.position.z = -0.65;
  box(pc, 3.02, 0.29, 2.48, 0, 0.18, 0, trim, 0.085);
  box(pc, 3.13, 0.15, 2.57, 0, 0.34, 0, dark, 0.04);
  box(pc, 3.37, 3.61, 2.47, 0, 2.15, -0.13, cream, 0.18);
  box(pc, 3.33, 3.5, 0.12, 0, 2.15, 1.08, 0x706657);
  box(pc, 3.43, 3.68, 0.53, 0, 2.15, 1.38, cream, 0.145);
  // Recessed CRT and layered mouldings
  box(pc, 2.99, 2.45, 0.18, 0, 2.48, 1.635, trim, 0.09);
  box(pc, 2.85, 2.32, 0.18, 0, 2.48, 1.68, 0x60584b, 0.09);
  box(pc, 2.78, 2.26, 0.2, 0, 2.48, 1.71, dark, 0.1);
  const surface = document.createElement("canvas");
  surface.width = 640;
  surface.height = 500;
  const g = surface.getContext("2d")!;
  const texture = new T.CanvasTexture(surface);
  texture.colorSpace = T.SRGBColorSpace;
  const preview = new T.TextureLoader().load(previewMap(), () => render());
  preview.colorSpace = T.SRGBColorSpace;
  const screen = new T.Mesh(
    new T.PlaneGeometry(2.59, 2.045),
    new T.ShaderMaterial({
      uniforms: {
        cityMap: { value: preview },
        reveal: { value: 0 },
        fade: { value: 0 },
        displayMap: { value: texture },
      },
      transparent: true,
      vertexShader:
        "varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform sampler2D cityMap;uniform float reveal;uniform float fade; uniform sampler2D displayMap;varying vec2 v;
 void main(){
 vec2 p=v*2.-1.;
 vec2 b=abs(p)-vec2(.86,.82);
 float edge=length(max(b,0.))-.16;
 if(edge>0.)discard;
 vec2 uv=.5+p*(.47+.018*dot(p,p));
 vec3 c=texture2D(displayMap,uv).rgb;
 c=mix(c,texture2D(cityMap,uv).rgb,smoothstep(0.,.12,reveal-abs(p.y)));
 c*=1.-.21*pow(dot(p,p)*.65,2.);
 c*=.96+.04*sin(v.y*690.);
 c+=.125*exp(-8.*distance(p,vec2(-.71,.76)));
 gl_FragColor=vec4(mix(c,vec3(.006995,.009134,.008568),fade),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  pc.add(screen);
  screen.position.set(0, 2.48, 1.819);
  let mode = 0;
  function paint(blink = false) {
    g.fillStyle = mode === 1 ? "#242923" : "#ff641e";
    g.fillRect(0, 0, 640, 500);
    g.fillStyle = "#281e16";
    if (mode === 0) {
      for (const x of [216, 386]) g.fillRect(x, 143, 38, blink ? 12 : 88);
      for (let i = 0; i < 11; i++)
        g.fillRect(
          188 + i * 24,
          276 + [0, 1, 2, 2, 2, 2, 2, 2, 2, 1, 0][i] * 24,
          25,
          25,
        );
    } else if (mode === 1) {
      g.font = "bold 32px monospace";
      [
        "$ whoami",
        "margulan baizhakyp",
        "",
        "$ ./portfolio",
        "→ systems  /  data  /  web",
        "▊",
      ].forEach((line, i) => {
        g.fillStyle = i === 1 || i === 4 ? "#fff4dc" : "#ff793b";
        g.fillText(line, 55, 105 + i * 57);
      });
    } else {
      g.fillStyle = "#ffedab";
      g.beginPath();
      g.arc(360, 210, 109, 0, Math.PI * 2);
      g.fill();
      for (let i = 0; i < 64; i++) {
        g.fillStyle = "#aa3922";
        g.fillRect(
          i * 10,
          Math.round(23 + 5 * Math.sin(i * 0.18)) * 10,
          11,
          400,
        );
        g.fillStyle = "#322620";
        g.fillRect(
          i * 10,
          Math.round(31 + 4 * Math.sin(i * 0.23) + 5 * Math.sin(i * 0.05)) * 10,
          11,
          400,
        );
      }
    }
    texture.needsUpdate = true;
  }
  paint();
  box(pc, 1.44, 0.135, 0.055, 0.65, 0.925, 1.65, trim);
  box(pc, 1.34, 0.069, 0.06, 0.65, 0.935, 1.659, dark);
  box(pc, 0.28, 0.11, 0.09, 1.2, 0.72, 1.66, light);
  box(pc, 0.35, 0.35, 0.063, -1.24, 0.88, 1.645, trim);
  box(pc, 0.29, 0.29, 0.071, -1.24, 0.88, 1.656, orange);
  for (let i = 0; i < 5; i++)
    box(pc, 0.032, 0.16, 0.02, -1.33 + i * 0.044, 0.88, 1.696, dark, 0);
  for (let i = 0; i < 14; i++) {
    box(
      pc,
      0.013,
      0.77,
      0.055,
      1.685,
      1.06,
      -1.05 + i * 0.112,
      0x50493d,
      0.006,
    );
    box(
      pc,
      0.013,
      0.27,
      0.047,
      1.685,
      3.53,
      -1.05 + i * 0.112,
      0x756b59,
      0.005,
    );
    box(
      pc,
      0.84,
      0.013,
      0.047,
      0.85,
      3.955,
      -1.05 + i * 0.112,
      0x988c78,
      0.005,
    );
  }
  const keyboard = new T.Group();
  desk.add(keyboard);
  keyboard.position.set(-0.26, 0.16, 1.93);
  keyboard.rotation.x = 0.083;
  box(keyboard, 3.8, 0.215, 1.21, 0, 0, 0, cream, 0.066);
  box(keyboard, 3.62, 0.06, 1.045, 0, 0.104, 0, dark);
  // Reuse key geometry to keep the scene compact.
  const keys = new T.InstancedMesh(
    new RoundedBoxGeometry(0.209, 0.135, 0.212, 2, 0.028),
    mat(0xffffff),
    60,
  );
  keyboard.add(keys);
  let n = 0;
  for (let row = 0; row < 4; row++) {
    const widths = [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
      [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
      [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
      [1.5, 1, 1, 7, 1, 1, 1, 1.5],
    ][row];
    let x = -1.755;
    widths.forEach((w, j) => {
      const transform = new T.Matrix4().makeScale(
        (w * 0.234 - 0.025) / 0.209,
        1,
        1,
      );
      transform.setPosition(x + w * 0.117, 0.183, row * 0.248 - 0.372);
      x += w * 0.234;
      keys.setMatrixAt(n, transform);
      keys.setColorAt(
        n++,
        new T.Color(
          (row === 0 && j === 0) || (row === 2 && j === 12)
            ? orange
            : (w > 1 && w < 7) || (row === 3 && w === 1)
              ? trim
              : light,
        ),
      );
    });
  }
  keys.count = n;
  const mouse = new T.Group();
  desk.add(mouse);
  mouse.position.set(2.35, 0, 1.64);
  mouse.rotation.y = -0.16;
  box(mouse, 0.66, 0.31, 0.96, 0, 0.17, 0, cream, 0.13);
  box(mouse, 0.57, 0.055, 0.35, 0, 0.318, -0.218, trim);
  box(mouse, 0.535, 0.06, 0.314, 0, 0.332, -0.218, light);
  wire(
    [
      [1.63, 0.19, -0.7],
      [2.38, 0.06, -1.08],
      [2.99, 0.055, -0.69],
      [2.56, 0.055, 0.04],
      [2.42, 0.12, 1.22],
    ],
    0.032,
  );
  wire(
    [
      [-1.55, 0.14, -0.4],
      [-2.12, 0.06, -0.16],
      [-2.4, 0.052, 0.75],
      [-1.54, 0.13, 1.36],
    ],
    0.035,
  );
  let active = true,
    angle = -0.05,
    frame = 0;
  const landing = stage.closest<HTMLElement>(".landing")!;
  let progress = 0;
  const home = new T.Vector3(6.6, 6.7, 12);
  const target = new T.Vector3();
  const straight = new T.Vector3(0, 2.48, 13.169);
  const smooth = (v: number) => T.MathUtils.smoothstep(v, 0, 1);
  function render() {
    const align = smooth(progress / 0.67);
    const zoom = smooth((progress - 0.22) / 0.78);
    const yaw = Math.atan2(Math.sin(angle), Math.cos(angle));
    desk.rotation.y = yaw * (1 - align);
    desk.scale.setScalar(
      1 -
        (1 - align) *
          0.12 *
          Math.min(1, Math.abs(Math.sin((angle + 0.05) / 2)) * 3),
    );
    camera.position.lerpVectors(home, straight, align);
    target.set(0, 1.83 + 0.65 * align, 1.169 * align);
    camera.lookAt(target);
    screen.material.uniforms.reveal.value = preview.image
      ? 1.13 * smooth((progress - 0.42) / 0.26)
      : 0;
    screen.material.uniforms.fade.value = smooth((progress - 0.74) / 0.18);
    const w = progress ? innerWidth : stage.clientWidth,
      h = progress ? innerHeight : stage.clientHeight;
    const start = stage.clientHeight / 5.72;
    const end = Math.max(w / 2.59, h / 2.045) * 1.18;
    const scale = start * Math.pow(end / start, zoom);
    const x = progress
      ? (parseFloat(canvas.style.left) + w / 2 - stage.clientWidth / 2) *
        (1 - align)
      : 0;
    const y = progress
      ? (parseFloat(canvas.style.top) + h / 2 - stage.clientHeight / 2) *
        (1 - align)
      : 0;
    camera.left = (x - w / 2) / scale;
    camera.right = (x + w / 2) / scale;
    camera.top = (-y + h / 2) / scale;
    camera.bottom = (-y - h / 2) / scale;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  function resize() {
    const flying = progress > 0;
    canvas.classList.toggle("flying", flying);
    if (flying) {
      const rect = stage.getBoundingClientRect();
      canvas.style.left = -rect.left + "px";
      canvas.style.top =
        landing.getBoundingClientRect().bottom - innerHeight - rect.top + "px";
      canvas.style.width = innerWidth + "px";
      canvas.style.height = innerHeight + "px";
    } else canvas.removeAttribute("style");
    renderer.setPixelRatio(Math.min(devicePixelRatio, flying ? 1.35 : 2));
    renderer.setSize(
      flying ? innerWidth : stage.clientWidth,
      flying ? innerHeight : stage.clientHeight,
      false,
    );
    render();
  }
  window.addEventListener("resize", resize);
  resize();
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "Retro desktop computer. Use left and right arrows to rotate, Enter to switch screens.",
  );
  canvas.onkeydown = (e) => {
    if (e.key === "Enter") change();
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      cancelAnimationFrame(frame);
      angle += e.key === "ArrowLeft" ? -0.2 : 0.2;
      render();
    }
  };
  stage.append(canvas);
  const poster = stage.querySelector("img")!;
  poster.hidden = true;
  const controls = document.querySelector<HTMLElement>(".controls")!;
  controls.hidden = false;
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(
    ([entry]) => (active = entry.isIntersecting),
  ).observe(stage);
  canvas.addEventListener("webglcontextlost", () => {
    active = false;
    poster.hidden = false;
    canvas.hidden = true;
    controls.hidden = true;
  });
  let start = 0,
    base = 0,
    dragging = false;
  canvas.onpointerdown = (e) => {
    cancelAnimationFrame(frame);
    canvas.setPointerCapture(e.pointerId);
    start = e.clientX;
    base = angle;
    dragging = false;
  };
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    if (Math.abs(e.clientX - start) > 4) dragging = true;
    if (dragging) {
      angle = base + (e.clientX - start) * 0.012;
      render();
    }
  };
  function change() {
    mode = (mode + 1) % 3;
    paint();
    render();
  }
  canvas.onpointerup = (e) => {
    if (canvas.hasPointerCapture(e.pointerId) && !dragging) change();
  };
  document.querySelector<HTMLButtonElement>("#display")!.onclick = change;
  document.querySelector<HTMLButtonElement>("#reset")!.onclick = () => {
    cancelAnimationFrame(frame);
    angle = Math.atan2(Math.sin(angle + 0.05), Math.cos(angle + 0.05)) - 0.05;
    function ease() {
      angle += (-0.05 - angle) * 0.18;
      if (motion.matches || Math.abs(angle + 0.05) < 0.001) angle = -0.05;
      else frame = requestAnimationFrame(ease);
      render();
    }
    ease();
  };
  setInterval(() => {
    if (progress || !active || document.hidden || motion.matches || mode !== 0)
      return;
    paint(true);
    render();
    setTimeout(() => {
      paint();
      render();
    }, 130);
  }, 4300);
  return (p: number) => {
    const switchSize = !!p !== !!progress;
    progress = p;
    if (switchSize) resize();
    else render();
  };
}
