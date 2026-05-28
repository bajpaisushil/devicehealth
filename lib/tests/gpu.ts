import type { TestResult } from "../types";

// WebGL stress: render a procedurally textured fullscreen quad with a heavy
// fragment shader for ~2.5s and measure sustained FPS.
export async function runGpuTest(canvas: HTMLCanvasElement): Promise<TestResult> {
  const start = performance.now();
  const gl = canvas.getContext("webgl", { antialias: false, preserveDrawingBuffer: false });

  if (!gl) {
    return {
      id: "gpu",
      label: "GPU rendering",
      status: "fail",
      score: 0,
      durationMs: Math.round(performance.now() - start),
      metrics: { webgl: false },
      notes: "WebGL is unavailable on this device",
    };
  }

  const w = (canvas.width = 512);
  const h = (canvas.height = 512);

  const vs = `attribute vec2 p; varying vec2 v; void main(){v=p*0.5+0.5; gl_Position=vec4(p,0.0,1.0);}`;
  const fs = `precision highp float; varying vec2 v; uniform float t;
    void main(){
      vec2 u = v*2.0-1.0;
      float a = 0.0;
      for (int i = 0; i < 64; i++) {
        float fi = float(i);
        a += sin(u.x*fi + t)*cos(u.y*fi - t)/(fi+1.0);
      }
      vec3 c = 0.5 + 0.5*vec3(sin(a*3.0+t), sin(a*5.0-t*0.7), sin(a*7.0+t*1.3));
      gl_FragColor = vec4(c, 1.0);
    }`;

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(s) || "shader");
    return s;
  };

  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(prog) || "link");
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tLoc = gl.getUniformLocation(prog, "t");
  gl.viewport(0, 0, w, h);

  // Renderer string for diagnostics (may be redacted by browser).
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = dbg ? (gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) as string) : "redacted";
  const vendor = dbg ? (gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) as string) : "redacted";

  const budget = 2500;
  const t0 = performance.now();
  let frames = 0;
  while (performance.now() - t0 < budget) {
    gl.uniform1f(tLoc, (performance.now() - t0) / 1000);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.finish();
    frames++;
  }
  const elapsed = performance.now() - start;
  const fps = frames / (budget / 1000);
  // 60+ fps on the heavy shader at 512x512 is a healthy mid-range GPU.
  const score = Math.min(100, Math.round((fps / 60) * 100));
  const status = score >= 50 ? "pass" : score >= 25 ? "warn" : "fail";

  return {
    id: "gpu",
    label: "GPU rendering",
    status,
    score,
    durationMs: Math.round(elapsed),
    metrics: {
      fps: Number(fps.toFixed(1)),
      frames,
      renderer,
      vendor,
      resolution: `${w}x${h}`,
    },
  };
}
