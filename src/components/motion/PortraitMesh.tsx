import { useEffect, useRef, useState, type RefObject } from 'react';
import { buildPortraitGeometry, portraitVertexSize } from './portraitGeometry';
import { portraitFragment, portraitVertex } from './portraitShaders';
import { greetingDuration, greetingPose, portraitTurn } from './portraitWave';

function makeProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  const fragment = portraitFragment(Boolean(gl.getExtension('OES_standard_derivatives')));
  for (const [type, source] of [[gl.VERTEX_SHADER, portraitVertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      gl.deleteProgram(program);
      return null;
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

export default function PortraitMesh({ photo }: { photo: RefObject<HTMLImageElement> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const canvasNode = canvasRef.current;
    const portraitImage = photo.current;
    const stage = canvasNode?.closest<HTMLElement>('.studio-portrait-stage');
    const identityRoom = stage?.closest<HTMLElement>('#studio-identity');
    if (!canvasNode || !portraitImage || !stage || !identityRoom) return;
    const room = identityRoom;
    const canvas = canvasNode;
    const image = portraitImage;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const context = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true });
    if (!context) return;
    const gl = context;
    const program = makeProgram(gl);
    const vertexBuffer = gl.createBuffer();
    const indexBuffer = gl.createBuffer();
    const texture = gl.createTexture();
    if (!program || !vertexBuffer || !indexBuffer || !texture) {
      gl.deleteProgram(program);
      gl.deleteBuffer(vertexBuffer);
      gl.deleteBuffer(indexBuffer);
      gl.deleteTexture(texture);
      return;
    }

    let indexCount = 0;
    let photographRatio = portraitImage.width / portraitImage.height;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);

    const stride = portraitVertexSize * Float32Array.BYTES_PER_ELEMENT;
    for (const [name, size, offset] of [['aPosition', 3, 0], ['aUV', 2, 3], ['aWeights', 3, 5], ['aSide', 1, 8]] as const) {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset * Float32Array.BYTES_PER_ELEMENT);
    }
    const armPose = gl.getUniformLocation(program, 'uArmPose');
    const turn = gl.getUniformLocation(program, 'uTurn');
    const fit = gl.getUniformLocation(program, 'uFit');
    gl.uniform1i(gl.getUniformLocation(program, 'uPortrait'), 0);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.clearColor(0, 0, 0, 0);

    const startDelay = 210;
    let textured = false;
    let inView = false;
    let greeted = false;
    let startedAt: number | null = null;
    let raf = 0;

    function schedule() {
      if (!raf && textured && inView && !document.hidden && !gl.isContextLost()) raf = requestAnimationFrame(render);
    }

    function render(time: number) {
      raf = 0;
      if (!inView || document.hidden || gl.isContextLost()) return;

      if (!greeted && !room.inert && !reducedMotion.matches) {
        startedAt ??= time;
      }
      const elapsed = startedAt === null ? 0 : time - startedAt - startDelay;
      const turning = startedAt !== null && elapsed < greetingDuration;
      const [elbow, wrist, roll, bend] = greetingPose(elapsed);
      const [yaw, pitch, headYaw, headPitch] = portraitTurn(greeted ? greetingDuration : elapsed, reducedMotion.matches);
      if (startedAt !== null && !turning) {
        greeted = true;
        startedAt = null;
      }

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(armPose, elbow, wrist, roll, bend);
      gl.uniform4f(turn, yaw, pitch, headYaw, headPitch);
      gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);
      if (!canvas.hasAttribute('data-rendering')) canvas.setAttribute('data-rendering', '');
      if (turning) schedule();
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const aspect = width / height;
      const scale = Math.min(1, aspect / photographRatio);
      gl.uniform2f(fit, 2 * scale / aspect, 2 * scale);
      schedule();
    }

    function upload() {
      if (!image.naturalWidth || gl.isContextLost()) return;
      const geometry = buildPortraitGeometry(image);
      if (!geometry) return;
      indexCount = geometry.indices.length;
      photographRatio = geometry.photographRatio;
      gl.bufferData(gl.ARRAY_BUFFER, geometry.vertices, gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometry.indices, gl.STATIC_DRAW);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      textured = indexCount > 0 && gl.getError() === gl.NO_ERROR;
      resize();
    }

    function refreshMotion() {
      if (room.inert || reducedMotion.matches || document.hidden) {
        if (startedAt !== null) greeted = true;
        startedAt = null;
        cancelAnimationFrame(raf);
        raf = 0;
      }
      schedule();
    }
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .45;
      if (!inView) {
        if (startedAt !== null) greeted = true;
        startedAt = null;
        cancelAnimationFrame(raf);
        raf = 0;
        canvas.removeAttribute('data-rendering');
      }
      refreshMotion();
    }, { threshold: .45 });
    const roomState = new MutationObserver(refreshMotion);
    const size = new ResizeObserver(resize);
    const lost = (event: Event) => {
      event.preventDefault();
      canvas.removeAttribute('data-rendering');
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const restored = () => setRevision(value => value + 1);

    visibility.observe(stage);
    roomState.observe(room, { attributes: true, attributeFilter: ['inert'] });
    size.observe(canvas);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    document.addEventListener('visibilitychange', refreshMotion);
    reducedMotion.addEventListener('change', refreshMotion);
    image.addEventListener('load', upload);
    resize();
    if (image.complete) upload();

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeAttribute('data-rendering');
      visibility.disconnect();
      roomState.disconnect();
      size.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      document.removeEventListener('visibilitychange', refreshMotion);
      reducedMotion.removeEventListener('change', refreshMotion);
      image.removeEventListener('load', upload);
      gl.deleteTexture(texture);
      gl.deleteBuffer(indexBuffer);
      gl.deleteBuffer(vertexBuffer);
      gl.deleteProgram(program);
    };
  }, [photo, revision]);

  return <canvas ref={canvasRef} className="studio-portrait-mesh" aria-hidden="true"/>;
}
